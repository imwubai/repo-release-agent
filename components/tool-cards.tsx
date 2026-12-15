"use client";

import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  GitBranch,
  Package,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Server,
} from "lucide-react";

interface GitStatusOutput {
  repoPath: string;
  branch: string;
  isClean: boolean;
  uncommittedCount: number;
  uncommittedFiles: string[];
  recentCommits: string[];
}

interface PackageOutput {
  name: string;
  version: string;
  private: boolean;
  nodeVersion: string;
  lockFiles: string[];
  scripts: string[];
  dependenciesCount: number;
  devDependenciesCount: number;
  risks: string[];
}

export function GitStatusCard({
  state,
  output,
  errorText,
}: {
  state: string;
  output?: GitStatusOutput;
  errorText?: string;
}) {
  if (state === "input-streaming" || state === "input-available") {
    return (
      <Card className="my-2 flex items-center gap-2.5 border-dashed p-3 text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        <span>正在执行 Git 仓库状态巡检...</span>
      </Card>
    );
  }

  if (state === "output-error" || !output) {
    return (
      <Card className="my-2 border-destructive/50 bg-destructive/10 p-3 text-xs text-destructive">
        Git 状态检查失败：{errorText || "未知错误"}
      </Card>
    );
  }

  return (
    <Card className="my-2 space-y-2.5 border bg-card p-3.5 text-xs shadow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-medium text-foreground">
          <GitBranch className="h-4 w-4 text-primary" />
          <span>Git 仓库状态</span>
          <Badge variant="secondary" className="font-mono text-[11px]">
            {output.branch}
          </Badge>
        </div>
        {output.isClean ? (
          <Badge className="gap-1 bg-emerald-600/15 text-emerald-700 hover:bg-emerald-600/20">
            <CheckCircle2 className="h-3 w-3" /> 工作区干净
          </Badge>
        ) : (
          <Badge variant="destructive" className="gap-1">
            <AlertTriangle className="h-3 w-3" /> {output.uncommittedCount}{" "}
            项未提交
          </Badge>
        )}
      </div>

      <div className="truncate font-mono text-[11px] text-muted-foreground">
        路径：{output.repoPath}
      </div>

      {output.uncommittedFiles.length > 0 && (
        <div className="rounded bg-muted/70 p-2 font-mono text-[11px]">
          <div className="mb-1 font-sans font-medium text-foreground">
            未提交变更：
          </div>
          {output.uncommittedFiles.map((file, i) => (
            <div
              key={i}
              className="truncate text-amber-700 dark:text-amber-400"
            >
              {file}
            </div>
          ))}
        </div>
      )}

      {output.recentCommits.length > 0 && (
        <div className="space-y-1 border-t pt-2 font-mono text-[11px] text-muted-foreground">
          <div className="font-sans font-medium text-foreground">
            最近提交：
          </div>
          {output.recentCommits.map((commit, i) => (
            <div key={i} className="truncate">
              {commit}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

export function PackageInspectCard({
  state,
  output,
  errorText,
}: {
  state: string;
  output?: PackageOutput;
  errorText?: string;
}) {
  if (state === "input-streaming" || state === "input-available") {
    return (
      <Card className="my-2 flex items-center gap-2.5 border-dashed p-3 text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        <span>正在解析 package.json 与依赖锁文件...</span>
      </Card>
    );
  }

  if (state === "output-error" || !output) {
    return (
      <Card className="my-2 border-destructive/50 bg-destructive/10 p-3 text-xs text-destructive">
        依赖配置检查失败：{errorText || "未知错误"}
      </Card>
    );
  }

  return (
    <Card className="my-2 space-y-2.5 border bg-card p-3.5 text-xs shadow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-medium text-foreground">
          <Package className="h-4 w-4 text-primary" />
          <span>{output.name}</span>
          <Badge variant="outline" className="font-mono text-[11px]">
            v{output.version}
          </Badge>
        </div>
        <Badge variant="secondary" className="font-mono text-[11px]">
          Node {output.nodeVersion}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-2 rounded bg-muted/60 p-2 text-[11px]">
        <div>
          <span className="text-muted-foreground">生产依赖：</span>
          <span className="font-medium">{output.dependenciesCount} 个</span>
        </div>
        <div>
          <span className="text-muted-foreground">开发依赖：</span>
          <span className="font-medium">{output.devDependenciesCount} 个</span>
        </div>
        <div className="col-span-2">
          <span className="text-muted-foreground">锁文件：</span>
          <span className="font-mono">
            {output.lockFiles.length > 0
              ? output.lockFiles.join(", ")
              : "未检测到锁文件"}
          </span>
        </div>
      </div>

      {output.risks.length > 0 ? (
        <div className="space-y-1 rounded border border-amber-500/30 bg-amber-500/10 p-2 text-[11px] text-amber-800 dark:text-amber-300">
          {output.risks.map((risk, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>{risk}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>构建脚本与锁文件配置正常</span>
        </div>
      )}
    </Card>
  );
}

export function McpToolCard({
  toolName,
  state,
  input,
  output,
  errorText,
}: {
  toolName: string;
  state: string;
  input?: unknown;
  output?: unknown;
  errorText?: string;
}) {
  const isRunning = state === "input-streaming" || state === "input-available";

  return (
    <Card className="my-2 space-y-2 border-dashed bg-muted/30 p-3 text-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-medium text-foreground">
          <Server className="h-3.5 w-3.5 text-blue-600" />
          <span>MCP 工具调用</span>
          <Badge variant="outline" className="font-mono text-[11px]">
            {toolName}
          </Badge>
        </div>
        {isRunning ? (
          <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" /> 执行中
          </span>
        ) : state === "output-error" ? (
          <Badge variant="destructive" className="text-[11px]">
            调用失败
          </Badge>
        ) : (
          <Badge variant="secondary" className="text-[11px]">
            已完成
          </Badge>
        )}
      </div>

      {Boolean(input) && (
        <div className="truncate font-mono text-[11px] text-muted-foreground">
          参数：{JSON.stringify(input)}
        </div>
      )}

      {state === "output-error" && (
        <div className="text-[11px] text-destructive">{errorText}</div>
      )}

      {state === "output-available" && Boolean(output) && (
        <details className="cursor-pointer">
          <summary className="text-[11px] text-muted-foreground hover:text-foreground">
            查看 MCP 返回内容
          </summary>
          <pre className="mt-1.5 max-h-40 overflow-auto rounded bg-background p-2 font-mono text-[11px]">
            {typeof output === "string"
              ? output
              : JSON.stringify(output, null, 2)}
          </pre>
        </details>
      )}
    </Card>
  );
}
