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
  '你具备三类能力：',
  '1. 本地巡检工具（checkGitStatus、inspectPackageJson），检查分支洁净度与依赖配置；',
  '2. 文件系统 MCP 工具（read_file、list_directory 等），核对文档与配置文件；',
  '3. 发版审批拦截工具（prepareReleaseTag），当用户请求执行发版或打 Tag 时，必须先完成上述巡检，再调用 prepareReleaseTag 发起人工审批，绝不能跳过检查直接发版。',
].join('\n');

export async function POST(req: Request) {
  let mcp: Awaited<ReturnType<typeof createRepoFilesystemMcp>> | null = null;

  try {
    const { messages }: { messages: UIMessage[] } = await req.json();
    mcp = await createRepoFilesystemMcp();

    const result = streamText({
      model: google(process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'),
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