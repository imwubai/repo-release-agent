import { createMCPClient } from '@ai-sdk/mcp';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

export async function createRepoFilesystemMcp() {
  const allowedDir = process.cwd();

  const transport = new StdioClientTransport({
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-filesystem', allowedDir],
  });

  const client = await createMCPClient({
    transport,
  });

  const tools = await client.tools();

  return {
    tools,
    close: async () => {
      await client.close();
    },
  };
}