"use client";

import { useState } from "react";
import { useChat } from "@ai-sdk/react";
import { lastAssistantMessageIsCompleteWithToolCalls } from "ai";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Send, Terminal } from "lucide-react";
import {
  GitStatusCard,
  PackageInspectCard,
  McpToolCard,
} from "@/components/tool-cards";
import { ReleaseApprovalCard } from "@/components/release-approval-card";

export default function RepoAgentPage() {
  const [input, setInput] = useState("");
  const { messages, sendMessage, addToolOutput, status, error } = useChat({
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
  });

  const isLoading = status === "submitted" || status === "streaming";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || isLoading) return;
    setInput("");
    await sendMessage({ text });
  };

  return (
    <main className="mx-auto flex h-screen max-w-4xl flex-col p-4 md:p-6">
      <header className="mb-4 flex items-center justify-between border-b pb-3">
        <div className="flex items-center gap-2">
          <Terminal className="h-5 w-5" />
          <h1 className="text-base font-semibold">本地仓库巡检与发布助手</h1>
        </div>
        <Badge variant="outline">Day 4 · MCP + HITL Ready</Badge>
      </header>

      <Card className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            试试输入：「帮我巡检当前仓库状态与配置，如果没有问题请准备打一个
            v0.1.0 的发布审批单」
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col gap-1.5 ${
                m.role === "user" ? "items-end" : "items-start"
              }`}
            >
              <span className="text-xs text-muted-foreground">
                {m.role === "user" ? "开发者" : "巡检助手"}
              </span>
              <div className="w-full max-w-[85%] space-y-2">
                {m.parts.map((part, idx) => {
                  if (part.type === "text") {
                    return (
                      <div
                        key={idx}
                        className={`rounded-lg px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                          m.role === "user"
                            ? "ml-auto w-fit bg-primary text-primary-foreground"
                            : "bg-muted text-foreground"
                        }`}
                      >
                        {part.text}
                      </div>
                    );
                  }

                  if (part.type === "tool-checkGitStatus") {
                    return (
                      <GitStatusCard
                        key={part.toolCallId || idx}
                        state={part.state}
                        output={part.output as never}
                        errorText={part.errorText}
                      />
                    );
                  }

                  if (part.type === "tool-inspectPackageJson") {
                    return (
                      <PackageInspectCard
                        key={part.toolCallId || idx}
                        state={part.state}
                        output={part.output as never}
                        errorText={part.errorText}
                      />
                    );
                  }

                  if (part.type === "tool-prepareReleaseTag") {
                    return (
                      <ReleaseApprovalCard
                        key={part.toolCallId || idx}
                        state={part.state}
                        input={part.input as never}
                        output={part.output as never}
                        onApprove={async (result) => {
                          await addToolOutput({
                            tool: "prepareReleaseTag",
                            toolCallId: part.toolCallId,
                            output: result,
                          });
                        }}
                        onReject={async (result) => {
                          await addToolOutput({
                            tool: "prepareReleaseTag",
                            toolCallId: part.toolCallId,
                            output: result,
                          });
                        }}
                      />
                    );
                  }

                  if (part.type === "dynamic-tool") {
                    return (
                      <McpToolCard
                        key={part.toolCallId || idx}
                        toolName={part.toolName}
                        state={part.state}
                        input={part.input}
                        output={part.output}
                        errorText={part.errorText}
                      />
                    );
                  }

                  return null;
                })}
              </div>
            </div>
          ))
        )}

        {error && (
          <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-xs text-destructive">
            请求失败：{error.message}
          </div>
        )}
      </Card>

      <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="例如：先巡检当前仓库，确认无误后发起 v0.1.0 发版审批"
          disabled={isLoading}
        />
        <Button type="submit" disabled={isLoading || !input.trim()}>
          <Send className="mr-1.5 h-4 w-4" />
          发送
        </Button>
      </form>
    </main>
  );
}
