# Repo Release Agent（本地仓库巡检与发布助手）

基于 **Next.js App Router + TypeScript + Vercel AI SDK + MCP** 构建的工程化 AI Agent 演示项目。通过组合本地专用巡检工具、标准 MCP Server 文件读取能力以及 Human-in-the-Loop 人工审批中断机制，实现安全可控的代码仓库发版前评估与发布闭环。

## 核心架构特性

1. **多步工具编排与流式 UI（Streaming + Generative UI）**
   - 使用 `streamText` + `useChat` 实现多阶段 Part 级流式渲染，实时展示文本流与工具调用生命周期。
   - 内置 `checkGitStatus`（分支、未提交变更、提交历史）与 `inspectPackageJson`（版本、构建脚本、多锁文件冲突检测）专用巡检工具及对应状态卡片。
2. **标准 MCP 协议接入（Model Context Protocol）**
   - 通过 `@ai-sdk/mcp` 与 `StdioClientTransport` 挂载 `@modelcontextprotocol/server-filesystem`（权限收敛至当前仓库目录），动态发现并调用跨文件检索与阅读工具。
3. **Human-in-the-Loop（人工确认中断风控）**
   - 对敏感的发版打 Tag 动作设计无服务端 `execute` 的拦截工具 `prepareReleaseTag`，触发后自动挂起推理流并在前端渲染可编辑审批单，经开发者确认或驳回后通过 `addToolOutput` 回传决策并续接对话。

## 本地运行

```bash
# 1. 安装依赖
pnpm install

# 2. 配置环境变量
cp .env.example .env.local
# 填入你的 GOOGLE_GENERATIVE_AI_API_KEY

# 3. 启动开发服务器
pnpm dev
```
