<div align="center">

# touched-node

**Self-hosted Personal Media Library, blog, and open-protocol node for [touched.page](https://touched.page).**

[![CI](https://github.com/touched-page/touched-node/actions/workflows/ci.yml/badge.svg)](https://github.com/touched-page/touched-node/actions/workflows/ci.yml) [![Docker Image](https://img.shields.io/badge/ghcr.io-touched--node-2563EB?logo=docker&logoColor=white)](https://github.com/touched-page/touched-node/actions/workflows/release-image.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-3B82F6)](./LICENSE) [![Docs](https://img.shields.io/badge/docs-touched--page.github.io-0F172A)](https://touched-page.github.io/guide/self-hosting)

English | [简体中文](./README.zh-CN.md) | [Full Documentation](https://touched-page.github.io/guide/self-hosting)

</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://touched-page.github.io/screenshots/library-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://touched-page.github.io/screenshots/library-light.png" />
  <img alt="touched-node Personal Media Library workbench" src="https://touched-page.github.io/screenshots/library-light.png" />
</picture>

---

## Why `touched-node` Exists

Modern review platforms trap your games, books, anime, and music inside vertical silos and collapse personal taste into meaningless average scores. `touched.page` flips the model around **People <-> Works** cross-medium taste exchange—and **`touched-node`** guarantees you never have to trust a central server to own your library.

- **Personal tool first**: Full Playnite/Emby-style cross-medium workbench (`Me · Posts · Library`), subjective 5-tier TierMaker, Poster Studio, custom Theme Lists, and Markdown blog—usable offline forever with zero OAuth.
- **Single container, zero external DB**: Ships with embedded **PGlite** on disk (`./data/pglite`), or switches automatically to external PostgreSQL / Neon / Supabase whenever `DATABASE_URL` is set.
- **Strong distribution, weak center**: Serves CORS-enabled `/touched.json` (`touched.page/v1`) and `/rss.xml`, supports idempotent `touched.page/backup/v1` migration, optional Cloud Account Bridge at `/cloud`, and opt-in **Direct Node Pull** so followers fetch your latest updates straight from your server.
- **NSFW text/media separation**: Adult work covers render directly in the browser without server proxy caching or `og:image` leaks.

## Architecture

```mermaid
flowchart LR
  Browser["Browser / Extension / Android"] --> Node["touched-node :4411"]
  Node --> DB["Embedded PGlite or PostgreSQL"]
  Node --> Public["/touched.json (CORS *) & /rss.xml"]
  Node -. "Optional /cloud Sync" .-> Cloud["touched.page Cloud Hub"]
  PeerBrowser["Follower Browser"] -. "Direct CORS Pull" .-> Public
```

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://touched-page.github.io/screenshots/node-cloud-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://touched-page.github.io/screenshots/node-cloud-light.png" />
  <img alt="touched-node Cloud Bridge and Direct Node Pull status" src="https://touched-page.github.io/screenshots/node-cloud-light.png" />
</picture>

## 30-Second Quick Start (Docker + Embedded PGlite)

Prebuilt multi-arch image `ghcr.io/touched-page/touched-node:latest` supports both `linux/amd64` and `linux/arm64`:

```bash
git clone https://github.com/touched-page/touched-node.git
cd touched-node
mkdir -p data && chmod 700 data && sudo chown 1000:1000 data
cp .env.example .env
printf 'OWNER_KEY=tp_live_%s\n' "$(openssl rand -hex 32)" >> .env
docker compose up -d
```

Verify health and open protocol headers:

```bash
curl -s http://127.0.0.1:4411/healthz
# {"ok":true,"mode":"personal-node","storage":"pglite","cloudLinked":false}

curl -sI http://127.0.0.1:4411/touched.json | grep -iE 'HTTP/|access-control-allow-origin'
```

Visit `http://127.0.0.1:4411/unlock` with your `OWNER_KEY` to edit. See [docs/SELF-HOSTING.md](./docs/SELF-HOSTING.md) or the [Online Self-Hosting Guide](https://touched-page.github.io/guide/self-hosting) for Caddy HTTPS reverse proxy, external PostgreSQL, Cloud Bridge, and Direct Node Pull.

## Configuration Reference

| Variable | Purpose | Default |
| --- | --- | --- |
| `OWNER_HANDLE` | Public space handle (without `@`) | `owner` |
| `OWNER_DISPLAY_NAME` | Site display name | `owner` |
| `SITE_TITLE` | Custom top-bar title | empty |
| `OWNER_KEY` | Owner `/unlock` & extension Bearer key (`tp_live_...` prefix recommended) | empty |
| `PGLITE_DATA_DIR` | Embedded PGlite storage path (used when `DATABASE_URL` is unset) | `/data/pglite` |
| `DATABASE_URL` | External PostgreSQL connection string (overrides PGlite) | empty |
| `TOUCHED_PUBLIC_ORIGIN` | Public HTTPS origin for RSS, `touched.json`, and canonical links | auto |
| `BIND_IP` / `HOST_PORT` | Host interface & port mapped by Compose | `127.0.0.1` / `4411` |
| `CLOUD_API_URL` / `CLOUD_API_KEY` | Optional preconfigured Cloud Bridge settings | `https://touched.page` / empty |

### Key Public Endpoints

| Endpoint | Description |
| --- | --- |
| `GET /healthz` | Runtime mode, storage backend (`pglite` / `postgres`), and cloud link status |
| `GET /touched.json` | Public `touched.page/v1` payload (`Access-Control-Allow-Origin: *`) |
| `GET /rss.xml?scope=all\|posts\|reviews` | Standard RSS feed for reviews and essays |
| `GET /api/export.json` / `POST /api/import` | Authenticated full backup & idempotent restore (`touched.page/backup/v1`) |
| `GET /extension.zip` | Downloadable MV3 browser extension package |

## Local Development (Node 24 + pnpm 10)

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
pnpm exec vitest run --maxWorkers=2
pnpm start
```

## Ecosystem

| Repository | Role | Docs |
| --- | --- | --- |
| [`touched-page/touched-node`](https://github.com/touched-page/touched-node) | Single-user self-hosted Personal Media Library, blog & open-protocol node (Docker + embedded PGlite / PostgreSQL) | [Self-Hosting](https://touched-page.github.io/guide/self-hosting) |
| [`touched-page/touched-frontend`](https://github.com/touched-page/touched-frontend) | Zero-DB Vercel personal blog & library template + `<touched-work-card>` Web Component | [Frontend & Embeds](https://touched-page.github.io/guide/frontend) |
| [`touched-page/extension`](https://github.com/touched-page/extension) | Chrome / Edge Manifest V3 1-click capture extension & 12-site starter rule pack | [Extension Guide](https://touched-page.github.io/guide/extension) |
| [`touched-page/extension-store`](https://github.com/touched-page/extension-store) | Community declarative site-rules registry (`registry.json` + automated security validator) | [Submit Rule PR](https://touched-page.github.io/guide/extension#submit-a-site-rule-pr) |
| [`touched-page/touched-android`](https://github.com/touched-page/touched-android) | Lightweight Android WebView thin-shell with `ACTION_SEND` share capture & zero-CORS native bridge | [Android Shell](https://touched-page.github.io/guide/android) |
| [`touched-page/touched-page.github.io`](https://github.com/touched-page/touched-page.github.io) | Official website, manifesto, `touched.json v1` open protocol & bilingual developer docs | [Live Docs](https://touched-page.github.io/) |

## Contributing & License

Read [CONTRIBUTING.md](./CONTRIBUTING.md) to get started. Released under the [MIT License](./LICENSE).
