<div align="center">

# touched-node

**Self-hosted Personal Media Library, blog, and open-protocol node for [touched.page](https://touched.page).**

[![CI](https://github.com/touched-page/touched-node/actions/workflows/ci.yml/badge.svg)](https://github.com/touched-page/touched-node/actions/workflows/ci.yml) [![Docker Image](https://img.shields.io/badge/ghcr.io-touched--node-2563EB?logo=docker&logoColor=white)](https://github.com/touched-page/touched-node/actions/workflows/release-image.yml) [![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-3B82F6)](./LICENSE) [![Docs](https://img.shields.io/badge/docs-touched--page.github.io-0F172A)](https://touched-page.github.io/guide/self-hosting)

English | [简体中文](./README.zh-CN.md) | [Self-Hosting Guide](https://touched-page.github.io/guide/self-hosting) | [MCP Guide](https://touched-page.github.io/guide/mcp) | [Architecture & Open-Core](https://touched-page.github.io/guide/architecture) | [Protocol Playground](https://touched-page.github.io/guide/protocol#interactive-protocol-playground)

</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://touched-page.github.io/screenshots/en/library-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://touched-page.github.io/screenshots/en/library-light.png" />
  <img alt="touched-node Personal Media Library workbench" src="https://touched-page.github.io/screenshots/en/library-light.png" />
</picture>

---

## Why `touched-node` Exists

You should not have to trust a central server to keep decades of reviews, rankings, and posts. `touched-node` is the AGPL-3.0 single-user runtime behind `touched.page`—giving you a fast cross-medium media library that works offline forever and plugs directly into `touched.json v1` and MCP whenever you choose. See our transparent [Open-Core boundary table](https://touched-page.github.io/guide/architecture#_3-transparent-open-core-boundaries).

- **Personal tool first (`N = 1`)**: Playnite-inspired library tree + Emby theater stage, subjective 5-tier TierMaker (`96px` uniform pill lane + `#tp-tier-hover-card` floating glass hover card; 3-col gallery on mobile), Poster Studio, strictly 2 content concepts (**Reviews** + **Posts**, excluding unrated/`ready` works from public reviews), Tab 3 personal metadata overlays (`custom_title`, `custom_category`, `custom_subtype`, `custom_creator`, `custom_release_year`, `custom_cover_url`, `custom_backdrop_url`, `custom_nsfw` + `48×72px` multi-source cover picker + library duplicate merge/undo/split), decoupled personal `#tag` labels, live-hydrated inline `<touched-work-card>` inside native posts, and shareable `/t/:topicId` topics (compact `88×132px` read-only tier wall, `public` / `unlisted` / `private`)—zero OAuth required.
- **Optional standalone [`touched-page/catalog-edge`](https://github.com/touched-page/catalog-edge) & zero-extension capture**: Pair this node with your own Cloudflare Worker deployed in 1 click from [`touched-page/catalog-edge`](https://github.com/touched-page/catalog-edge) ([Deploy to Cloudflare Workers](https://deploy.workers.cloudflare.com/?url=https://github.com/touched-page/catalog-edge)). Set `CATALOG_EDGE_URL` and the matching `CATALOG_EDGE_HMAC_SECRET` on both the Worker and node so only the unlocked node owner receives short-lived `tpc1.*` Bearer tokens for URL-paste extraction (`/v1/extract` across `84` verified sources covering full NeoDB parity + CN/JP/KR books, web novels & light novel bunkos) and **15 keyless & CJK federated search providers** inside `/works/search` and Mobile PWA `/share` (unauthenticated visitors never receive tokens). The core server makes **0 outbound external catalog HTTP requests**; when `CATALOG_EDGE_URL` is unset on offline nodes, browser-direct open CORS APIs (Bangumi, VNDB, iTunes, Google Books, AniList + BYOK TMDB/OMDb) still work while edge providers are gracefully skipped.
- **Pure Carbon Gallery Dark (`#09090B`) & Porcelain Light (`#F4F5F8`)**: Neutral carbon canvas with `1px` specular highlights so 2:3 artwork leads, `tp_theme` SSR cookie + `color-scheme: only light`, pure-text Liquid-Glass pills (`240ms` Soft-Nav FLIP morph), content-hashed immutable static assets (`/assets/app.<hash>.{css,js}`), and iOS-style drill-down `/settings`.
- **Single container, embedded PGlite**: Stores data in `./data/pglite` by default. To use PostgreSQL, set `DATABASE_URL` to a running database.
- **Built-in `/mcp` & Optional Cloud Bridge**: Connect Claude Desktop, Cursor, or OpenCode directly to `/mcp` with your `OWNER_KEY`; optionally sync with a free `touched.page` account at `/cloud` and publish your `/touched.json` URL for zero-SSRF browser Direct Node Pull.
- **NSFW text/media separation**: Adult covers load browser-direct (`data-no-proxy="1"`) without server image proxy caching or `og:image` leaks.

## Architecture

```mermaid
flowchart LR
  Browser["Browser / Extension / Android"] --> Node["touched-node :4411"]
  Browser -- "Zero-Extension URL Paste & Search" --> Edge["touched-page/catalog-edge (Optional CATALOG_EDGE_URL)"]
  AI["Claude / Cursor / OpenCode"] -- "Streamable HTTP /mcp" --> Node
  Node --> DB["Embedded PGlite or PostgreSQL"]
  Node --> Public["/touched.json (CORS *), /t/:id & /rss.xml"]
  Node -. "Optional /cloud Sync" .-> Cloud["touched.page Cloud Hub"]
  PeerBrowser["Follower Browser"] -. "Direct CORS Pull" .-> Public
```

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://touched-page.github.io/screenshots/en/tiermaker-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://touched-page.github.io/screenshots/en/tiermaker-light.png" />
  <img alt="touched-node 96px pill-lane TierMaker with floating glass hover card" src="https://touched-page.github.io/screenshots/en/tiermaker-light.png" />
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://touched-page.github.io/screenshots/en/url-extract-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://touched-page.github.io/screenshots/en/url-extract-light.png" />
  <img alt="touched-node zero-extension URL-paste extraction inside Add Work Studio" src="https://touched-page.github.io/screenshots/en/url-extract-light.png" />
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://touched-page.github.io/screenshots/en/catalog-search-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://touched-page.github.io/screenshots/en/catalog-search-light.png" />
  <img alt="touched-node federated catalog search across 10 keyless providers and open CORS APIs" src="https://touched-page.github.io/screenshots/en/catalog-search-light.png" />
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://touched-page.github.io/screenshots/en/node-cloud-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://touched-page.github.io/screenshots/en/node-cloud-light.png" />
  <img alt="touched-node Cloud Bridge and Direct Node Pull status" src="https://touched-page.github.io/screenshots/en/node-cloud-light.png" />
</picture>

## 30-Second Quick Start (Docker + Embedded PGlite)

Prebuilt multi-arch image `ghcr.io/touched-page/touched-node:latest` supports `linux/amd64` and `linux/arm64`:

```bash
git clone https://github.com/touched-page/touched-node.git
cd touched-node
mkdir -p data && chmod 700 data && sudo chown 1000:1000 data
cp .env.example .env
printf 'OWNER_KEY=tp_live_%s\n' "$(openssl rand -hex 32)" >> .env
docker compose up -d
```

Verify health and test your live `/touched.json` immediately in the browser **[Interactive Protocol Playground](https://touched-page.github.io/guide/protocol#interactive-protocol-playground)**:

```bash
curl -s http://127.0.0.1:4411/healthz
# {"ok":true,"mode":"personal-node","storage":"pglite","cloudLinked":false}

curl -sI http://127.0.0.1:4411/touched.json | grep -iE 'HTTP/|access-control-allow-origin'
```

Open `http://127.0.0.1:4411/unlock` with your `OWNER_KEY` to edit. For Caddy HTTPS reverse proxy, external PostgreSQL, Cloud Bridge, and Direct Node Pull, see [docs/SELF-HOSTING.md](./docs/SELF-HOSTING.md) or the [Online Self-Hosting Guide](https://touched-page.github.io/guide/self-hosting).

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
| `CATALOG_EDGE_URL` | Optional HTTPS origin of your standalone [`touched-page/catalog-edge`](https://github.com/touched-page/catalog-edge) Worker ([1-click Deploy](https://deploy.workers.cloudflare.com/?url=https://github.com/touched-page/catalog-edge); unset skips edge routes cleanly) | empty |
| `CATALOG_EDGE_HMAC_SECRET` | Shared HMAC secret with your Catalog Edge Worker for minting short-lived `tpc1.*` owner tokens (never exposed to visitors) | empty |
| `BIND_IP` / `HOST_PORT` | Host interface & port mapped by Compose | `127.0.0.1` / `4411` |
| `CLOUD_API_URL` / `CLOUD_API_KEY` | Optional preconfigured Cloud Bridge settings | `https://touched.page` / empty |

### Key Endpoints

| Endpoint | Description |
| --- | --- |
| `GET /healthz` | Runtime mode, storage backend (`pglite` / `postgres`), and cloud link status |
| `GET /works/search` / `GET /share` | Add Work Studio & Mobile PWA share page (URL-paste `/v1/extract` + 10 keyless search providers + browser CORS APIs) |
| `GET /touched.json` | Public `touched.page/v1` payload (`Access-Control-Allow-Origin: *`) |
| `GET /t/:topicId` | Playlist-style shareable topic page (2×2 safe mosaic, `List \| Tier` switch with `88×132px` posters, 3-state visibility) |
| `GET /rss.xml?scope=all\|posts\|reviews` | Standard RSS feed for reviews and posts |
| `GET /api/export.json` / `POST /api/import` | Authenticated full backup & idempotent restore (`touched.page/backup/v1`) |
| `GET /mcp` / `POST /mcp` | Built-in stateless Streamable HTTP MCP server (`Authorization: Bearer <OWNER_KEY>`) |
| `GET /extension.zip` | Optional MV3 browser extension package for Cloudflare/login-walled sites & 1-click browsing capture |

## Local Development (Node 24 + pnpm 10)

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
pnpm exec vitest run --maxWorkers=2
pnpm start
```

## Ecosystem

| Repository | License | Role | Docs & Tools |
| --- | --- | --- | --- |
| [`touched-page/touched-node`](https://github.com/touched-page/touched-node) | `AGPL-3.0` | Single-user self-hosted Personal Media Library & blog (Reviews + Posts) with `/t/:id` topics, `/mcp`, embedded PGlite / PostgreSQL, and optional [`catalog-edge`](https://github.com/touched-page/catalog-edge) integration | [Self-Hosting](https://touched-page.github.io/guide/self-hosting) · [Architecture](https://touched-page.github.io/guide/architecture) |
| [`touched-page/catalog-edge`](https://github.com/touched-page/catalog-edge) | `AGPL-3.0` | Standalone Cloudflare Worker for 84-site SSRF-hardened URL metadata extraction (`/v1/extract`), keyless & CJK book federated search, and optional HMAC `catalogSig` signing (zero runtime deps) | [1-Click Deploy](https://deploy.workers.cloudflare.com/?url=https://github.com/touched-page/catalog-edge) · [Architecture](https://touched-page.github.io/guide/architecture) |
| [`touched-page/extension`](https://github.com/touched-page/extension) | `AGPL-3.0` | Optional Chrome / Edge (MV3) companion for Cloudflare/login-walled sites & 1-click capture while browsing (`84` verified sources + `v1.2.0` 12-site / 14-rule starter pack with safe circular badges) | [Extension Guide](https://touched-page.github.io/guide/extension) · [Rule Validator](https://touched-page.github.io/guide/extension#interactive-rule-pack-validator) |
| [`touched-page/touched-android`](https://github.com/touched-page/touched-android) | `AGPL-3.0` | Lightweight Android thin-shell (`touched`) complementing Mobile PWA `/share` & [`catalog-edge`](https://github.com/touched-page/catalog-edge) with `ACTION_SEND`, zero-CORS on-device bridge & native Soft-Nav shell | [Android Shell](https://touched-page.github.io/guide/android) · [Preview APK](https://github.com/touched-page/touched-android/releases/download/v0.1.0-preview.1/touched-android-v0.1.0-preview.1.apk) |
| [`touched-page/touched-frontend`](https://github.com/touched-page/touched-frontend) | `Apache-2.0` | Zero-DB Vercel personal blog (`Me · Posts · Library`) & `<touched-work-card>` Web Component | [Frontend Guide](https://touched-page.github.io/guide/frontend) |
| [`touched-page/extension-store`](https://github.com/touched-page/extension-store) | `Apache-2.0` | Community declarative site-rules registry (`registry.json` + automated ReDoS/badge/schema validator) | [Submit Rule PR](https://touched-page.github.io/guide/extension#submit-a-site-rule-pr) |
| [`touched-page/mcp`](https://github.com/touched-page/mcp) | `Apache-2.0` | Official Model Context Protocol (MCP) server (Remote Streamable HTTP `/mcp` + local `stdio` CLI) with 12 safe tools | [MCP Guide](https://touched-page.github.io/guide/mcp) |
| [`touched-page/touched-page.github.io`](https://github.com/touched-page/touched-page.github.io) | `Apache-2.0` | Official site, manifesto, Open-Core architecture, `touched.json v1` playground & badge/rule validator | [Live Docs](https://touched-page.github.io/) · [Playground](https://touched-page.github.io/guide/protocol#interactive-protocol-playground) |
| [`touched-page/.github`](https://github.com/touched-page/.github) | `Apache-2.0` | Organization profile, 9-repo ecosystem index & community standards | [EN Profile](https://github.com/touched-page) · [简体中文](https://github.com/touched-page/.github/blob/main/profile/README.zh-CN.md) |

## Contributing & License

Read [CONTRIBUTING.md](./CONTRIBUTING.md) to get started. Released under the [GNU Affero General Public License v3.0 (AGPL-3.0-only)](./LICENSE) with Section 7(b) attribution preservation in [NOTICE](./NOTICE).
