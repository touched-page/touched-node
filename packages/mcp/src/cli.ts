#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createTouchedMcpServer, TOUCHED_MCP_NAME, TOUCHED_MCP_VERSION } from './server.js';

function printHelp(): void {
  process.stderr.write(
    [
      `${TOUCHED_MCP_NAME} MCP Server v${TOUCHED_MCP_VERSION}`,
      '',
      'Usage:',
      '  touched-mcp [--base-url <url>]',
      '',
      'Environment variables:',
      '  TOUCHED_BASE_URL   Base URL of your touched.page or touched-node instance (default: https://touched.page)',
      '  TOUCHED_API_KEY    Bearer API key (tp_live_... on touched.page, or OWNER_KEY on touched-node)',
      '',
      'Options:',
      '  --base-url <url>   Override TOUCHED_BASE_URL',
      '  -v, --version      Print version and exit',
      '  -h, --help         Show this help and exit',
      '',
    ].join('\n'),
  );
}

function parseArgs(argv: string[]): { baseUrl?: string; help: boolean; version: boolean } {
  let baseUrl: string | undefined;
  let help = false;
  let version = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      help = true;
    } else if (arg === '-v' || arg === '--version') {
      version = true;
    } else if (arg === '--base-url') {
      baseUrl = argv[++i];
    } else if (arg.startsWith('--base-url=')) {
      baseUrl = arg.slice('--base-url='.length);
    }
  }
  return { baseUrl, help, version };
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }
  if (args.version) {
    process.stdout.write(`${TOUCHED_MCP_VERSION}\n`);
    return;
  }

  const baseUrl = (args.baseUrl || process.env.TOUCHED_BASE_URL || 'https://touched.page').trim();
  const apiKey = process.env.TOUCHED_API_KEY?.trim() || undefined;

  const server = createTouchedMcpServer({ baseUrl, apiKey });
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write(`[touched-mcp] Connected on stdio (target=${baseUrl}, auth=${apiKey ? 'bearer' : 'public-only'})\n`);
}

main().catch(error => {
  process.stderr.write(`[touched-mcp] Fatal error: ${error instanceof Error ? error.stack || error.message : String(error)}\n`);
  process.exit(1);
});
