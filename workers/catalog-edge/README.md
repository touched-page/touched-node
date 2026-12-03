# touched.page catalog edge

[简体中文](README.zh-CN.md)

A standalone, MIT-licensed Cloudflare Worker for external catalog search and SSRF-hardened URL metadata extraction. It has no package dependencies and never proxies or caches raw HTML or cover image bytes—it returns only normalized structured work candidate JSON and optional HMAC `catalogSig` signatures.

## Routes

| Route | Upstream | Optional Worker secrets |
| --- | --- | --- |
| `GET /v1/steam/search` | Steam Store Search | — |
| `GET /v1/tmdb/search` | TMDB multi search | `TMDB_API_TOKEN` enables the provider |
| `GET /v1/igdb/search` | Twitch OAuth and IGDB Games | `IGDB_CLIENT_ID` and `IGDB_CLIENT_SECRET` enable the provider |
| `GET /v1/fallback/search` | Bangumi, VNDB, iTunes, Google Books | `GOOGLE_BOOKS_API_KEY` for Google Books quota |
| `GET /v1/keyless/search` (plus `/v1/<provider>/search`) | RanobeDB, Syosetsu, OpenLibrary, MangaUpdates, AniList, IMDb, MAL (Jikan), GOG, Apple Podcasts, MusicBrainz | — |
| `GET` / `POST /v1/extract` | 3-tier authoritative extractor (Tier 1 official APIs, Tier 2 CN/JP/KR books, light novel bunkos, Galgame & NeoDB sites, Tier 3 Podcast RSS XML & schema.org/OG) | `TMDB_API_TOKEN`, `GOOGLE_BOOKS_API_KEY` (optional) |

Search routes take `q` (1–120 characters), optional `media` (`all`, `game`, `film`, `book`, `audio`), optional `locale` (`zh-CN`, `zh-TW`, `ja`, `ko`, `en`), and optional `limit` (1–24, default 16). Each provider returns at most eight candidates. The fallback route accepts a comma-separated `providers` list from `bangumi,vndb,itunes,googlebooks`, and `/v1/keyless/search` accepts a subset of the 10 keyless providers. A provider outage is reported in `degradedProviders` without losing results from healthy providers.

`/v1/extract` accepts `GET ?url=...&locale=...` or `POST` JSON `{ url, locale? }`, enforces strict SSRF defenses (HTTP(S) only, blocks loopback/RFC1918/link-local/IPv6/local/internal hosts on initial URL and every redirect hop, max 4 redirects, 1.5 MB body cap with 256 KB streaming prefix for RSS/XML feeds, 7.5s timeout), detects Cloudflare/WAF/CAPTCHA/login walls cleanly (`status: "challenge_blocked"`), caches `ok` results for 3 hours (`challenge_blocked`/errors for 5 minutes), and returns fresh 10-minute `catalogSig` values on every signed response.

Search routes accept only `GET` and valid `OPTIONS` preflights (`Accept`); `/v1/extract` accepts `GET`, `POST`, and `OPTIONS` (`Accept`, `Content-Type`). Requests require an exact `Origin` header: `https://touched.page` or a comma-separated origin in `ALLOWED_ORIGINS`, such as `https://node.example` or `http://localhost:4411`. Do not use wildcards or paths. Use an edge origin different from the app origin so browsers include `Origin`. CORS restricts browser access; non-browser callers can forge `Origin`. Configure Worker rate limits and monitor upstream credential quotas and usage. CORS is not a substitute for either.

## Setup

1. Configure `ALLOWED_ORIGINS` in [`wrangler.toml`](wrangler.toml). Keep provider credentials in Worker secrets, not in `[vars]` or source control. Use a separate Worker or custom domain you control.
2. When the Worker is ready, set `CATALOG_EDGE_URL` in the app to its origin (not a path), e.g. `https://catalog.touched.page`. With the variable unset (e.g. offline self-hosted nodes), direct browser free/BYOK providers continue to work while non-CORS edge providers (Steam, site TMDB/IGDB, fallback) are gracefully skipped. The core server makes zero outbound external catalog HTTP requests and only supplies DB-only overlay and materialization.
3. Optionally configure the same dedicated `CATALOG_EDGE_HMAC_SECRET` as a Worker secret and a server environment variable. Do not reuse your session or provider secrets. The platform verifies edge signatures on `/api/catalog/materialize` when `CATALOG_EDGE_URL` is enabled; unsigned results follow existing untrusted-candidate checks. `touched-node` materializes locally and does not use signatures to grant extra authority.

Successful normalized provider results are stored without credentials, user data, CORS headers or signatures in the [Cloudflare Cache API](https://developers.cloudflare.com/workers/runtime-apis/cache/) (`public, max-age=86400`, per data center). Each response receives the current origin header and, when signing is enabled, fresh 10-minute `catalogSig` values. The response to the browser is `no-store` so caches cannot replay stale signatures or old CORS headers. Failed upstream calls are not cached.

## Local development

Run `npm test` from this directory with Node 24. Tests use only Node built-ins and mocked upstream responses; no install, network access, or app checkout is needed. If you have TypeScript 5.8 or later installed, `tsc -p tsconfig.json --outDir dist` compiles the Worker without deploying. Use `wrangler dev` for local Worker development, and an untracked `.dev.vars` file for any test secrets.

Example request to a local Worker:

```sh
curl -H 'Origin: https://touched.page' \
  'http://localhost:8787/v1/steam/search?q=Disco+Elysium&locale=en&media=game'
```
