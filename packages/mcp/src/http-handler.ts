import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { createTouchedMcpServer } from './server.js';
import type { TouchedClientConfig } from './types.js';

export const MCP_CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id, X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset, Retry-After',
};

export function applyMcpCorsHeaders(res: Response): Response {
  const headers = new Headers(res.headers);
  for (const [key, value] of Object.entries(MCP_CORS_HEADERS)) {
    headers.set(key, value);
  }
  headers.set('Cache-Control', 'no-store');
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

export function buildMcpUnauthorizedResponse(
  message = 'Bearer API key required',
  realm = 'touched.page',
): Response {
  return new Response(
    JSON.stringify({
      jsonrpc: '2.0',
      error: {
        code: -32001,
        message,
      },
      id: null,
    }),
    {
      status: 401,
      headers: {
        ...MCP_CORS_HEADERS,
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'WWW-Authenticate': `Bearer realm="${realm}"`,
      },
    },
  );
}

function ensureJsonRpcAcceptHeader(request: Request): Request {
  const accept = (request.headers.get('accept') || '').toLowerCase();
  if (accept.includes('application/json') && accept.includes('text/event-stream')) {
    return request;
  }
  if (!accept || accept.includes('*/*') || accept.includes('application/json')) {
    const headers = new Headers(request.headers);
    headers.set('accept', 'application/json, text/event-stream');
    return new Request(request, { headers });
  }
  return request;
}

export interface HandleMcpHttpOptions {
  request: Request;
  clientConfig: TouchedClientConfig;
  parsedBody?: unknown;
}

export async function handleMcpHttpRequest(options: HandleMcpHttpOptions): Promise<Response> {
  const server = createTouchedMcpServer(options.clientConfig);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
    maxRequestBodySize: 256 * 1024,
  });
  try {
    await server.connect(transport);
    const normalizedReq = ensureJsonRpcAcceptHeader(options.request);
    const response = await transport.handleRequest(
      normalizedReq,
      options.parsedBody !== undefined ? { parsedBody: options.parsedBody } : undefined,
    );
    return applyMcpCorsHeaders(response);
  } finally {
    await transport.close().catch(error => {
      console.warn('[touched-mcp] Transport close warning:', error);
    });
    await server.close().catch(error => {
      console.warn('[touched-mcp] Server close warning:', error);
    });
  }
}
