<div align="center">

# touched-node

Self-hosted personal media library and blog for games, films, books, and music, built for [touched.page](https://touched.page).

[![CI](https://github.com/touched-page/touched-node/actions/workflows/ci.yml/badge.svg)](https://github.com/touched-page/touched-node/actions/workflows/ci.yml) [![Docker Image](https://img.shields.io/badge/ghcr.io-touched--node-2563EB?logo=docker&logoColor=white)](https://github.com/touched-page/touched-node/actions/workflows/release-image.yml) [![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-3B82F6)](./LICENSE) [![Docs](https://img.shields.io/badge/docs-touched--page.github.io-0F172A)](https://touched-page.github.io/guide/self-hosting)

English | [简体中文](./README.zh-CN.md) | [Self-Hosting Guide](https://touched-page.github.io/guide/self-hosting) | [MCP Guide](https://touched-page.github.io/guide/mcp) | [Open Protocol](https://touched-page.github.io/guide/protocol)

</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://touched-page.github.io/screenshots/en/library-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://touched-page.github.io/screenshots/en/library-light.png" />
  <img alt="touched-node personal media library" src="https://touched-page.github.io/screenshots/en/library-light.png" />
</picture>

---

## What You Can Do

- **Keep every medium in one library**: Track games, films, anime, books, and music with your own 5-tier rankings, custom topic lists, Poster Studio exports, personal notes, and full blog posts.
- **Run offline with a single container**: Uses a built-in local database by default—no external database setup and no third-party login required. Switch to PostgreSQL anytime by setting `DATABASE_URL`.
- **Share on your own terms**: Publish public reviews, posts, shareable topic pages (`/t/:id`), standard RSS (`/rss.xml`), and `/touched.json`, while private and archived entries stay hidden.
- **Add works your way**: Search open catalogs right in the browser, pick favorites from public Bangumi or AniList shelves, optionally connect your own [`catalog-edge`](https://github.com/touched-page/catalog-edge) Worker for link-paste extraction, or pair with the browser extension and the cross-platform [`touched` app](https://github.com/touched-page/touched-app).
- **Sync or connect AI optionally**: Link a free `touched.page` account at `/cloud` for discovery and backups, or connect Claude, Cursor, and OpenCode directly to `/mcp`.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://touched-page.github.io/screenshots/en/tiermaker-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://touched-page.github.io/screenshots/en/tiermaker-light.png" />
  <img alt="touched-node 5-tier ranking board" src="https://touched-page.github.io/screenshots/en/tiermaker-light.png" />
</picture>

## Quick Start (Docker)

1. Clone the repository and prepare the data folder:

```bash
git clone https://github.com/touched-page/touched-node.git
cd touched-node
mkdir -p data && chmod 700 data && sudo chown 1000:1000 data
```

2. Create `.env` and generate your owner key:

```bash
cp .env.example .env
printf 'OWNER_KEY=tp_live_%s\n' "$(openssl rand -hex 32)" >> .env
```

3. Start the container and unlock editing:

```bash
docker compose up -d
curl -s http://127.0.0.1:4411/healthz
```

Open `http://127.0.0.1:4411/unlock` and enter the `OWNER_KEY` from `.env` to start editing.

## Key Environment Variables

| Variable | Purpose | Default |
| --- | --- | --- |
| `OWNER_HANDLE` | Your public handle (without `@`) | `owner` |
| `OWNER_DISPLAY_NAME` | Site display name | `owner` |
| `OWNER_KEY` | Key for `/unlock`, `/mcp`, and the browser extension (`tp_live_...`) | empty |
| `TOUCHED_PUBLIC_ORIGIN` | Public HTTPS URL used in RSS and `touched.json` | auto |
| `DATABASE_URL` | Optional PostgreSQL connection string (uses local storage when empty) | empty |
| `CATALOG_EDGE_URL` | Optional [`catalog-edge`](https://github.com/touched-page/catalog-edge) Worker URL ([1-click deploy](https://deploy.workers.cloudflare.com/?url=https://github.com/touched-page/catalog-edge)) | empty |

## Documentation & Local Development

- Main site: [https://touched.page](https://touched.page)
- Full setup guide (Caddy HTTPS, PostgreSQL, backups, Cloud sync): [docs/SELF-HOSTING.md](./docs/SELF-HOSTING.md) · [Online Guide](https://touched-page.github.io/guide/self-hosting)
- Open protocol & backup format: [docs/PROTOCOL.md](./docs/PROTOCOL.md) · [Online Docs](https://touched-page.github.io/guide/protocol)

```bash
pnpm install --frozen-lockfile && pnpm typecheck && pnpm build && pnpm start
```

## Ecosystem

| Repository | License | What it does | Docs |
| --- | --- | --- | --- |
| [`touched-page/touched-app`](https://github.com/touched-page/touched-app) | `AGPL-3.0` | Cross-platform `touched` app for Windows, macOS, Linux, Android, and iOS with offline reading, local game scanning, share-to-add, local poster export, and node switching | [App Guide](https://touched-page.github.io/guide/app) · [Releases](https://github.com/touched-page/touched-app/releases) |
| [`touched-page/touched-node`](https://github.com/touched-page/touched-node) | `AGPL-3.0` | Self-hosted personal media library and blog with Docker, RSS, `touched.json`, and built-in MCP | [Self-Hosting](https://touched-page.github.io/guide/self-hosting) |
| [`touched-page/catalog-edge`](https://github.com/touched-page/catalog-edge) | `AGPL-3.0` | Cloudflare Worker for searching public catalogs and reading work details from pasted links | [1-Click Deploy](https://deploy.workers.cloudflare.com/?url=https://github.com/touched-page/catalog-edge) |
| [`touched-page/extension`](https://github.com/touched-page/extension) | `AGPL-3.0` | Optional Chrome and Edge extension for one-click saving and rating while browsing | [Extension Guide](https://touched-page.github.io/guide/extension) |
| [`touched-page/touched-frontend`](https://github.com/touched-page/touched-frontend) | `Apache-2.0` | Customizable Vercel personal blog template and embeddable `<touched-work-card>` widget | [Frontend Guide](https://touched-page.github.io/guide/frontend) |
| [`touched-page/extension-store`](https://github.com/touched-page/extension-store) | `Apache-2.0` | Community directory of plain-JSON site capture rules for the browser extension | [Submit a Rule](https://touched-page.github.io/guide/extension#submit-a-site-rule-pr) |
| [`touched-page/mcp`](https://github.com/touched-page/mcp) | `Apache-2.0` | Official MCP server connecting your library and taste profile to Claude, Cursor, and OpenCode | [MCP Guide](https://touched-page.github.io/guide/mcp) |
| [`touched-page/feedback`](https://github.com/touched-page/feedback) | — | Public bug reports, product feedback, and feature requests for `touched.page` | [Open Issue](https://github.com/touched-page/feedback/issues) |
| [`touched-page/touched-page.github.io`](https://github.com/touched-page/touched-page.github.io) | `Apache-2.0` | Official website, guides, open protocol docs, and browser tools | [Docs](https://touched-page.github.io/) · [Playground](https://touched-page.github.io/guide/protocol#interactive-protocol-playground) |
| [`touched-page/.github`](https://github.com/touched-page/.github) | `Apache-2.0` | Organization profile and repository directory | [Profile](https://github.com/touched-page) |

## License

Released under [AGPL-3.0-only](./LICENSE) with attribution terms in [NOTICE](./NOTICE). See [CONTRIBUTING.md](./CONTRIBUTING.md) to contribute.
