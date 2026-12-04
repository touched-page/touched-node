# @touched/mcp

Official MCP server to connect your [touched.page](https://touched.page) or [`touched-node`](https://github.com/touched-page/touched-node) media library and taste profile to Claude Desktop, Cursor, OpenCode, and other MCP clients.

## What You Can Do

- **Read your taste profile and library**: Let AI assistants see your 5-tier ratings, favorite works, topic lists, and blog posts.
- **Search and organize**: Look up works, browse reviews and following feeds, save ratings, and manage topic lists.
- **Draft posts privately**: Create blog post drafts linked to works in your library—drafts are always saved privately for your review first.
- **Connect remotely or locally**: Use the built-in `/mcp` endpoint on `https://touched.page/mcp` (or your `touched-node`), or run locally via `npx -y github:touched-page/mcp`.

## Quick Start (3 Steps)

1. Generate a scoped API key (`tp_live_...`) in `https://touched.page/settings` (or use `OWNER_KEY` on your `touched-node`).
2. Point your MCP client at `https://touched.page/mcp` with `Authorization: Bearer tp_live_your_api_key`, or run locally with `TOUCHED_BASE_URL` and `TOUCHED_API_KEY`.
3. Build and test in this workspace:

```bash
pnpm --filter @touched/mcp typecheck
pnpm --filter @touched/mcp build
pnpm --filter @touched/mcp test
```

## Links & License

- Main site: [https://touched.page](https://touched.page) · [MCP Guide](https://touched-page.github.io/guide/mcp)
- License: [Apache-2.0](./LICENSE) with [NOTICE](./NOTICE)
