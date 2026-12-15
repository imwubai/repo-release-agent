"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ShieldAlert, CheckCircle2, XCircle, Loader2, Tag } from "lucide-react";

export interface ReleaseApprovalInput {
  version: string;
  targetBranch: string;
  releaseNotes: string;
  riskLevel: "low" | "medium" | "high";
}

export interface ReleaseApprovalOutput {
  approved: boolean;
  finalVersion?: string;
  targetBranch?: string;
  releaseNotes?: string;
  commands?: string[];
  reason?: string;
}

export function ReleaseApprovalCard({
  state,
  input,
  output,
  onApprove,
  onReject,
}: {
  state: string;
  input?: Partial<ReleaseApprovalInput>;
  output?: ReleaseApprovalOutput;
  onApprove: (result: ReleaseApprovalOutput) => Promise<void>;
  onReject: (result: ReleaseApprovalOutput) => Promise<void>;
}) {
  const [version, setVersion] = useState(input?.version || "v0.1.0");
  const [notes, setNotes] = useState(input?.releaseNotes || "");
  const [rejectReason, setRejectReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // 1. 模型正在流式生成工具参数
  if (state === "input-streaming") {
    return (
      <Card className="my-2 flex items-center gap-2.5 border-amber-500/40 bg-amber-500/5 p-3.5 text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-amber-600" />
        <span>正在生成发版审批单与变更摘要...</span>
      </Card>
    );
  }

  // 2. 人工已完成审批，锁定为不可变的审计记录状态
  if (state === "output-available" && output) {
    return (
      <Card
        className={`my-2 space-y-2 border p-3.5 text-xs ${
          output.approved
            ? "border-emerald-500/40 bg-emerald-500/5"
            : "border-destructive/40 bg-destructive/5"
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 font-medium">
            {output.approved ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>发版审批已通过</span>
              </>
            ) : (
              <>
                <XCircle className="h-4 w-4 text-destructive" />
                <span>发版申请已驳回</span>
              </>
            )}
          </div>
          <Badge variant="outline" className="font-mono text-[11px]">
            {output.finalVersion || input?.version}
          </Badge>
        </div>

        {output.approved && output.commands ? (
          <pre className="overflow-x-auto rounded bg-background p-2.5 font-mono text-[11px] text-foreground">
            {output.commands.join("\n")}
          </pre>
        ) : (
          <div className="text-muted-foreground">
            驳回原因：{output.reason || "开发者手动取消"}
          </div>
        )}
      </Card>
    );
  }

  // 3. 挂起等待人工决策（input-available）
  const riskBadgeMap = {
    low: { label: "低风险", className: "bg-emerald-600/15 text-emerald-700" },
    medium: { label: "中风险", className: "bg-amber-500/20 text-amber-800" },
    high: { label: "高风险", className: "bg-destructive/15 text-destructive" },
  };
  const risk = riskBadgeMap[input?.riskLevel || "medium"];

  const handleConfirm = async () => {
    setSubmitting(true);
    const branch = input?.targetBranch || "main";
    const cleanVersion = version.trim() || "v0.1.0";
    const cleanNotes = notes.trim() || input?.releaseNotes || "常规版本发布";

    await onApprove({
      approved: true,
      finalVersion: cleanVersion,
      targetBranch: branch,
      releaseNotes: cleanNotes,
      commands: [
        `git checkout ${branch}`,
        `git tag -a ${cleanVersion} -m "${cleanNotes.replace(/"/g, '\\"')}"`,
        `git push origin ${branch} --tags`,
      ],
    });
    setSubmitting(false);
  };

  const handleCancel = async () => {
    setSubmitting(true);
    await onReject({
      approved: false,
      finalVersion: version,
      reason: rejectReason.trim() || "存在未解决的发版风险，暂缓发布",
    });
    setSubmitting(false);
  };

  return (
    <Card className="my-2 space-y-3 border-2 border-amber-500/50 bg-card p-4 text-xs shadow-sm">
      <div className="flex items-center justify-between border-b pb-2.5">
        <div className="flex items-center gap-1.5 font-semibold text-foreground">
          <ShieldAlert className="h-4 w-4 text-amber-600" />
          <span>人工确认拦截 · 生产发布审批单</span>
        </div>
        <Badge className={risk.className}>{risk.label}</Badge>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-[11px] font-medium text-muted-foreground">
            发布版本号（可手动修正）
          </label>
          <div className="relative">
            <Tag className="absolute top-2 left-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              className="h-8 pl-8 font-mono text-xs"
              disabled={submitting}
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-medium text-muted-foreground">
            目标分支
          </label>
          <Input
            value={input?.targetBranch || "main"}
            readOnly
            className="h-8 bg-muted/50 font-mono text-xs"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-[11px] font-medium text-muted-foreground">
          Release Notes 摘要（可编辑）
        </label>
        <textarea
          rows={2}
          value={notes || input?.releaseNotes || ""}
          onChange={(e) => setNotes(e.target.value)}
          disabled={submitting}
          className="w-full rounded-md border bg-background px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-ring focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-2 border-t pt-2.5 sm:flex-row sm:items-center sm:justify-between">
        <Input
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="可选：填写驳回原因..."
          className="h-8 text-xs sm:max-w-[220px]"
          disabled={submitting}
        />
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCancel}
            disabled={submitting}
            className="h-8 text-xs"
          >
            驳回发布
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleConfirm}
            disabled={submitting}
            className="h-8 bg-emerald-600 text-xs text-white hover:bg-emerald-700"
          >
            批准并生成 Tag 指令
          </Button>
        </div>
      </div>
    </Card>
  );
}
