import { google } from '@ai-sdk/google';
import {
  streamText,
  convertToModelMessages,
  stepCountIs,
  type UIMessage,
} from 'ai';
import { repoTools } from '@/lib/tools/repo-tools';
import { createRepoFilesystemMcp } from '@/lib/mcp/filesystem-client';

export const maxDuration = 30;

const SYSTEM_PROMPT = [
  '你是一个严谨的前端与全栈工程发布巡检助手。',
  '你同时具备两类工具能力：',
  '1. 本地专用巡检工具（checkGitStatus、inspectPackageJson），用于检查 Git 分支状态与依赖脚本风险；',
  '2. 文件系统 MCP 工具（如 read_file、list_directory、search_files 等），用于查阅仓库内的 README、变更日志、配置文件或源码细节。',
  '在评估发版前，主动组合调用这些工具收集证据，最后给出结构化、可执行的风险评估结论。',
].join('\n');

export async function POST(req: Request) {
  let mcp: Awaited<ReturnType<typeof createRepoFilesystemMcp>> | null = null;

  try {
    const { messages }: { messages: UIMessage[] } = await req.json();
    mcp = await createRepoFilesystemMcp();

    const result = streamText({
      model: google(process.env.GEMINI_MODEL || 'gemini-4-hydrogen'),
      system: SYSTEM_PROMPT,
      messages: await convertToModelMessages(messages),
      tools: {
        ...repoTools,
        ...mcp.tools,
      },
      stopWhen: stepCountIs(6),
      onFinish: async () => {
        await mcp?.close();
      },
    });

    return result.toUIMessageStreamResponse({
      getErrorMessage: (error) => {
        console.error('[Chat API Error]:', error);
        return error instanceof Error ? error.message : String(error);
      },
    });
  } catch (error) {
    await mcp?.close();
    console.error('[Route Handler Error]:', error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : String(error),
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}