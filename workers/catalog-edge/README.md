# touched.page catalog edge

[简体中文](README.zh-CN.md)

A standalone, MIT-licensed Cloudflare Worker for external catalog search and SSRF-hardened URL metadata extraction. It has no package dependencies and never proxies or caches raw HTML or cover image bytes—it returns only normalized structured work candidate JSON and optional HMAC `catalogSig` signatures.

## Routes

| Route | Upstream | Optional Worker secrets |
| --- | --- | --- |
| `GET /healthz` | Unauthenticated health check (`{"ok":true,"authRequired":true}`) | — |
| `GET /v1/steam/search` | Steam Store Search | — |
| `GET /v1/tmdb/search` | TMDB multi search | `TMDB_API_TOKEN` enables the provider |
| `GET /v1/igdb/search` | Twitch OAuth and IGDB Games | `IGDB_CLIENT_ID` and `IGDB_CLIENT_SECRET` enable the provider |
| `GET /v1/fallback/search` | Bangumi, VNDB, iTunes, Google Books | `GOOGLE_BOOKS_API_KEY` for Google Books quota |
| `GET /v1/keyless/search` (plus `/v1/<provider>/search`) | RanobeDB, Syosetsu, OpenLibrary, MangaUpdates, AniList, IMDb, MAL (Jikan), GOG, Apple Podcasts, MusicBrainz | — |
| `GET` / `POST /v1/extract` | 3-tier authoritative extractor (Tier 1 official APIs, Tier 2 CN/JP/KR books, light novel bunkos, Galgame & NeoDB sites, Tier 3 Podcast RSS XML & schema.org/OG) | `TMDB_API_TOKEN`, `GOOGLE_BOOKS_API_KEY` (optional) |

`GET /healthz` requires no credentials or `Origin` header, reads zero secrets, makes zero upstream calls, and returns `200 {"ok":true,"authRequired":true}` with `Cache-Control: no-store` (non-`GET` returns `405` with `Allow: GET`).

Search routes take `q` (1–120 characters), optional `media` (`all`, `game`, `film`, `book`, `audio`), optional `locale` (`zh-CN`, `zh-TW`, `ja`, `ko`, `en`), and optional `limit` (1–24, default 16). Each provider returns at most eight candidates. The fallback route accepts a comma-separated `providers` list from `bangumi,vndb,itunes,googlebooks`, and `/v1/keyless/search` accepts a subset of the 10 keyless providers. A provider outage is reported in `degradedProviders` without losing results from healthy providers.

`/v1/extract` accepts `GET ?url=...&locale=...` or `POST` JSON `{ url, locale? }`, enforces strict SSRF defenses (HTTP(S) only, blocks loopback/RFC1918/link-local/IPv6/local/internal hosts on initial URL and every redirect hop, max 4 redirects, 1.5 MB body cap with 256 KB streaming prefix for RSS/XML feeds, 7.5s timeout), detects Cloudflare/WAF/CAPTCHA/login walls cleanly (`status: "challenge_blocked"`), caches `ok` results for 3 hours (`challenge_blocked`/errors for 5 minutes), and returns fresh 10-minute `catalogSig` values on every signed response.

Search routes accept only `GET` and valid `OPTIONS` preflights; `/v1/extract` accepts `GET`, `POST`, and `OPTIONS`. When an `Origin` header is present, it must exactly match `https://touched.page` or a comma-separated origin in `ALLOWED_ORIGINS` (such as `https://node.example` or `http://localhost:4411`, without wildcards or paths), otherwise `403 origin_not_allowed` is returned with no `Access-Control-Allow-Origin`. `OPTIONS` preflights require an allowed `Origin` and allow `Accept`, `Content-Type`, `Authorization`, and `X-API-Key` (`Access-Control-Max-Age: 86400`; unknown headers or disallowed methods return `403 preflight_not_allowed`). Requests without an `Origin` header are rejected on `OPTIONS` (`403`) and allowed on `GET`/`POST` only when authenticated (with no `Access-Control-Allow-Origin`).

## Authentication

All `/v1/*` routes enforce a fail-closed authentication gate right after `OPTIONS` preflight handling—strictly before `caches.default` lookups, method validation, query/body parsing, or upstream requests. Responses under `/v1/*` include `Vary: Origin, Authorization`, `Cache-Control: private, no-store`, and `X-Content-Type-Options: nosniff`. If none of `CATALOG_EDGE_HMAC_SECRET`, `CATALOG_EDGE_API_KEYS`, or a valid `TOUCHED_AUTH_VERIFY_URL` (`https:` or loopback `http://`) is configured, the Worker fails closed with `503 catalog_auth_not_configured`.

Credentials are extracted from `Authorization: Bearer <token>` first, or `X-API-Key: <token>` when `Authorization` is absent. Missing or malformed credentials return `401` with `WWW-Authenticate: Bearer realm="touched-catalog"`. Three verification paths are supported:

1. **Short-lived HMAC session token (`tpc1.<payloadB64Url>.<sigB64Url>`)**: Verified locally with `CATALOG_EDGE_HMAC_SECRET` (`HMAC-SHA256` over `touched-catalog-auth-v1|<payloadB64Url>`, JSON payload `{ v: 1, sub, iat, exp }`, TTL `<= 3600s`, clock skew `<= 60s`), requiring zero origin roundtrips.
2. **Static Worker API Keys (`CATALOG_EDGE_API_KEYS`)**: Comma-separated static keys verified in constant time via SHA-256 digest comparison. Evaluated before `TOUCHED_AUTH_VERIFY_URL`, so self-hosted nodes or CLI callers using static keys (including `tp_live_...` keys listed here) work locally without external verification calls.
3. **Direct `touched.page` User API Key (`tp_live_...` via `TOUCHED_AUTH_VERIFY_URL`)**: Validated (`/^tp_live_[A-Za-z0-9_-]{1,256}$/`) and verified with `GET` + `Authorization: Bearer <key>` against `TOUCHED_AUTH_VERIFY_URL` (defaults to `https://touched.page/api/catalog/token` in `wrangler.toml`, 4s timeout, `redirect: 'manual'`). `200` results are cached in `caches.default` for 60s under an HMAC/SHA-256 hex fingerprint (`touched-catalog-key-fp-v1|<key>`) so raw keys never appear in cache keys or logs; `401`/`403` returns `401 invalid_api_key`; upstream errors or timeouts fail closed with `503 auth_verification_unavailable`.

## Setup

1. Configure `ALLOWED_ORIGINS` and `TOUCHED_AUTH_VERIFY_URL` in [`wrangler.toml`](wrangler.toml). Keep `CATALOG_EDGE_HMAC_SECRET`, `CATALOG_EDGE_API_KEYS`, and provider credentials in Worker secrets (or untracked `.dev.vars` locally), not in `[vars]` or source control. Use a separate Worker or custom domain you control.
2. When the Worker is ready, set `CATALOG_EDGE_URL` in the app to its origin (not a path), e.g. `https://catalog.touched.page`. With the variable unset (e.g. offline self-hosted nodes), direct browser free/BYOK providers continue to work while non-CORS edge providers (Steam, site TMDB/IGDB, fallback) are gracefully skipped. The core server makes zero outbound external catalog HTTP requests and only supplies DB-only overlay and materialization.
3. Configure `CATALOG_EDGE_HMAC_SECRET` (same dedicated secret on Worker and server for `tpc1.*` session tokens and `catalogSig` candidate signing) and/or `CATALOG_EDGE_API_KEYS`. Do not reuse your session or provider secrets. The platform verifies edge signatures on `/api/catalog/materialize` when `CATALOG_EDGE_URL` is enabled; unsigned results follow existing untrusted-candidate checks. `touched-node` materializes locally and does not use signatures to grant extra authority.

Successful normalized provider results are stored without credentials, user data, CORS headers or signatures in the [Cloudflare Cache API](https://developers.cloudflare.com/workers/runtime-apis/cache/) (`public, max-age=86400`, per data center). Each response receives the current origin header and, when signing is enabled, fresh 10-minute `catalogSig` values. The response to the caller is `private, no-store` so caches cannot replay stale signatures, authenticated responses, or old CORS headers. Failed upstream calls are not cached.

## Local development

Run `npm test` from this directory with Node 24. Tests use only Node built-ins and mocked upstream responses; no install, network access, or app checkout is needed. If you have TypeScript 5.8 or later installed, `tsc -p tsconfig.json --outDir dist` compiles the Worker without deploying. Use `wrangler dev` for local Worker development, and an untracked `.dev.vars` file for any test secrets.

Example requests to a local Worker:

```sh
# Health check (unauthenticated)
curl 'http://localhost:8787/healthz'

# Authenticated search with Origin (browser-style)
curl -H 'Origin: https://touched.page' \
  -H 'Authorization: Bearer <tpc1-token-or-api-key>' \
  'http://localhost:8787/v1/steam/search?q=Disco+Elysium&locale=en&media=game'

# Non-browser API client using X-API-Key (no Origin)
curl -H 'X-API-Key: tp_live_...' \
  'http://localhost:8787/v1/steam/search?q=Disco+Elysium&locale=en&media=game'
```
