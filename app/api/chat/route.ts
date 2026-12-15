import { google } from '@ai-sdk/google';
import { streamText, convertToModelMessages, type UIMessage } from 'ai';

export const maxDuration = 30;

const SYSTEM_PROMPT = [
  '你是一个严谨的前端与全栈工程发布巡检助手。',
  '你的职责是协助开发者检查本地仓库状态（Git 分支、未提交变更、依赖版本、构建配置），并在执行发布操作前给出风险评估。',
  '回答保持简洁、工程化，优先给出可执行的排查结论。',
].join('\n');

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    model: google(process.env.GEMINI_MODEL || 'gemini-4-hydrogen'),
    system: SYSTEM_PROMPT,
    messages: await convertToModelMessages(messages),
  });

  return result.toUIMessageStreamResponse();
}