"use client";

import { useState } from "react";
import { useChat } from "@ai-sdk/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Send, Terminal } from "lucide-react";

export default function RepoAgentPage() {
  const [input, setInput] = useState("");
  const { messages, sendMessage, status, error } = useChat();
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
        <Badge variant="outline">Day 1 · Streaming Ready</Badge>
      </header>
      {error ? (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-xs text-destructive">
          请求失败：{error.message}
        </div>
      ) : null}
      <Card className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            输入指令测试流式交互，例如：「帮我梳理一次生产发版前需要检查哪些 Git
            风险项」
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col gap-1 ${
                m.role === "user" ? "items-end" : "items-start"
              }`}
            >
              <span className="text-xs text-muted-foreground">
                {m.role === "user" ? "开发者" : "巡检助手"}
              </span>
              <div
                className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-foreground"
                }`}
              >
                {m.parts.map((part, idx) =>
                  part.type === "text" ? (
                    <span key={idx}>{part.text}</span>
                  ) : null,
                )}
              </div>
            </div>
          ))
        )}
      </Card>

      <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="输入巡检问题或测试指令..."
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
