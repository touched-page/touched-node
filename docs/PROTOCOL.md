# touched.page Open Protocol & Data Portability Specification

This document specifies the public read protocol, subscription portability endpoints, and full personal backup/restore format for `touched.page`.

---

## 1. Public Space Protocol (`touched.page/v1`)

### Endpoint
`GET /@:handle/touched.json`

### Discovery
Every public personal space (`/@:handle`) advertises both RSS and `touched.json` in `<head>`:

```html
<link rel="alternate" type="application/rss+xml" title="RSS" href="/@handle/rss.xml" />
<link rel="alternate" type="application/json" title="touched.json" href="/@handle/touched.json" />
```

### Response Headers
- `Content-Type: application/json; charset=utf-8`
- `Access-Control-Allow-Origin: *`
- `Cache-Control: public, max-age=60`

### Privacy Guarantees
`touched.json` strictly exposes only public, user-consented content:
- **Never exposed**: email addresses, password hashes, session tokens, API keys, private reviews (`visibility = "private"`), archived works (`systemList = "archive"`), unrated or `ready` works (`rating IS NULL` or `systemList = "ready"`, even when draft `summaryNote` text exists — public reviews strictly require `rating BETWEEN 1 AND 5`), private posts, unconsented OAuth bindings (`oauth_accounts.is_public = false`), or unconsented personal blog URLs (`blog_url_public = false`).
- Opted-in `blogUrl` is included only when `blog_url_public = true`.
- Opted-in `publicBindings` is included only when at least one binding has `is_public = true` and contains strictly `{ provider, username, profileUrl }`.

### Schema (`touched.page/v1`)

```json
{
  "protocol": "touched.page/v1",
  "generatedAt": "2026-11-30T12:00:00.000Z",
  "profile": {
    "handle": "alice",
    "displayName": "Alice",
    "bio": "Playing RPGs and reading sci-fi.",
    "avatarUrl": "https://example.com/avatar.png",
    "spaceUrl": "https://touched.page/@alice",
    "rssUrl": "https://touched.page/@alice/rss.xml",
    "touchedJsonUrl": "https://touched.page/@alice/touched.json",
    "blogUrl": "https://alice.example.com",
    "tierLabels": {
      "5": "夯",
      "4": "顶级",
      "3": "人上人",
      "2": "NPC",
      "1": "拉完了"
    }
  },
  "reviews": [
    {
      "id": "uuid",
      "rating": 5,
      "tierLabel": "夯",
      "statusText": "二周目通关",
      "note": "开局摘领带就死了两次，分支对话写得非常扎实，推荐高精神属性开局。",
      "updatedAt": "2026-11-29T10:30:00.000Z",
      "work": {
        "publicId": "k7m4p9x2",
        "title": "极乐迪斯科",
        "titlesI18n": {
          "zh-CN": ["极乐迪斯科"],
          "en": ["Disco Elysium"]
        },
        "category": "game",
        "subtype": "rpg",
        "creator": "ZA/UM",
        "releaseYear": 2019,
        "coverUrl": "https://example.com/cover.jpg",
        "workUrl": "https://touched.page/works/k7m4p9x2",
        "sources": [
          {
            "namespace": "steam",
            "externalId": "632470",
            "canonicalUrl": "https://store.steampowered.com/app/632470/",
            "label": "steam"
          }
        ]
      }
    }
  ],
  "posts": [
    {
      "id": "uuid",
      "slug": "disco-elysium-second-run",
      "title": "极乐迪斯科二周目对话树笔记",
      "summary": "对比高智力与高精神两套开局的支线差异。",
      "url": "https://touched.page/articles/disco-elysium-second-run",
      "publishedAt": "2026-11-28T08:00:00.000Z",
      "updatedAt": "2026-11-28T08:00:00.000Z",
      "workPublicIds": ["k7m4p9x2"],
      "workSources": [
        {
          "workPublicId": "k7m4p9x2",
          "namespace": "steam",
          "externalId": "632470",
          "canonicalUrl": "https://store.steampowered.com/app/632470/",
          "label": "steam"
        }
      ]
    }
  ]
}
```

---

## 2. Subscription Portability (`following.json` & OPML 2.0)

Both endpoints require authentication via either a session cookie or a scoped API key (`Authorization: Bearer tp_live_...` with `space:read`, `read:self`, or `read:shelf`). Unauthenticated requests receive `401`. All responses return `Cache-Control: no-store`.

### 2.1 `GET /api/me/following.json`
- `Content-Type: application/json; charset=utf-8`
- `Cache-Control: no-store`

```json
{
  "protocol": "touched.page/following/v1",
  "generatedAt": "2026-11-30T12:00:00.000Z",
  "ownerHandle": "alice",
  "following": [
    {
      "handle": "bob",
      "displayName": "Bob",
      "spaceUrl": "https://touched.page/@bob",
      "touchedJsonUrl": "https://touched.page/@bob/touched.json",
      "rssUrl": "https://touched.page/@bob/rss.xml",
      "followedAt": "2026-11-20T09:15:00.000Z"
    }
  ]
}
```

### 2.2 `GET /api/me/following.opml`
- `Content-Type: text/x-opml; charset=utf-8`
- `Content-Disposition: attachment; filename="touched-following.opml"`
- `Cache-Control: no-store`

Valid OPML 2.0 XML compatible with Folo, NetNewsWire, Reeder, Miniflux, and other standard RSS readers:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<opml version="2.0">
  <head>
    <title>touched.page Following (@alice)</title>
    <dateCreated>Mon, 30 Nov 2026 12:00:00 GMT</dateCreated>
  </head>
  <body>
    <outline text="Bob (@bob)" title="Bob (@bob)" type="rss" xmlUrl="https://touched.page/@bob/rss.xml" htmlUrl="https://touched.page/@bob" />
  </body>
</opml>
```

---

## 3. Full Personal Backup & Idempotent Import (`touched.page/backup/v1`)

### 3.1 Export: `GET /api/me/export.json`
- **Auth**: Session cookie or API key with `space:read` / `read:self` / `read:shelf`.
- **Headers**:
  - `Content-Type: application/json; charset=utf-8`
  - `Content-Disposition: attachment; filename="touched-backup-<handle>.json"`
  - `Cache-Control: no-store`
- **Included data**:
  - `format`: `"touched.page/backup/v1"`
  - `exportedAt`: ISO-8601 timestamp
  - `profile`: `{ handle, displayName, bio, avatarUrl, blogUrl, blogUrlPublic, tierLabels, personalizationEnabled, nsfwMode }` (never includes email, password hashes, OAuth tokens, sessions, or API keys)
  - `works`: all canonical works referenced by the user's states, custom theme lists, or posts, with `titlesI18n`, `isNsfw`, and full `sourceRefs`
  - `states`: all personal work records (including `ready`, `5`–`1`, `archive`, and `private` records, notes, tags, `sortTitle`, and Tab 3 personal overlays: `customTitle`, `customCategory`, `customSubtype`, `customCreator`, `customReleaseYear`, `customNsfw`, `customCoverUrl`, and `customBackdropUrl`)
  - `topics`: all custom theme lists (public and private) with ordered items (`workPublicId`, `sources`, `contextNote`, `topicScore`, `position`)
  - `tags`: tag index `{ name, workPublicIds }`
  - `articles`: all owner posts (public and private), full Markdown, metadata (`isNsfw`), and linked work references
  - `following`: portable reference array `{ handle, spaceUrl, rssUrl }`
  - `mutes`: strictly private mute list `{ targetType, workPublicId?, handle?, sourceKeys, label, createdAt }` (exported only inside authenticated backups; never exposed publicly)

### 3.2 Idempotent Import: `POST /api/me/import`
- **Auth**: Session cookie (same-origin CSRF-checked) or write API key (`mark:write`, `write:marks`, `write:log`, or `space:write`).
- **Limits**: Explicit `2 MB` (`2,097,152` bytes) body limit; rate-limited under the API Write bucket (`30 req/min`).
- **Input**: JSON body (or multipart/form-data `file`/`payload`) matching `format: "touched.page/backup/v1"`. Malformed or mismatched payloads return `400` with issue details.
- **Idempotent Upsert Rules** (strictly scoped to the authenticated user — never mutates other users' rows):
  1. **Works & Sources**: Matched by existing `sourceRefs` (`namespace + externalId`) or `publicId`; merges `titlesI18n` and attaches missing `sourceRefs` without overwriting existing refs on other works.
  2. **Work States & Tags**: Upserted per `(userId, workId)`, merging tags from both `states[].tags` and `tags[]` (max 50 tags per work), then recalculating work rating aggregates.
  3. **Custom Theme Lists (`topics`)**: Matched per `(creatorUserId, slug | title)` with collision-safe deterministic slugs when migrating across accounts; items upserted per `(topicId, workId)`.
  4. **Posts (`articles`)**: Deduplicated per `(userId, slug)` or `(userId, title, publishedAt)` with collision-safe deterministic slugs when migrating across accounts; work links upserted without duplicates.
  5. **Tier Labels**: Populated from `profile.tierLabels` only if the destination account has not yet customized its tier labels.
  6. **Following**: Follows matching local handles (skipping self and unknown external handles gracefully).

### Import Response

```json
{
  "ok": true,
  "imported": {
    "works": 12,
    "states": 12,
    "topics": 2,
    "tags": 8,
    "articles": 3,
    "following": 4
  }
}
```

---

## 4. Client-Side Zero-SSRF Cross-Node Following

Users can subscribe to any public `touched.page/v1` space hosted on another node (e.g. a friend's self-hosted instance) directly from Home `/` (`关注` / `Following` tab) without routing requests through the server:

- **Zero Server Egress & Private Local Storage**: The server never fetches user-supplied external node URLs (zero SSRF) and never stores external follow graphs. Subscriptions live strictly in browser `localStorage` (`tp-external-nodes-v1`, up to 50 nodes) with a 5-minute response cache (`tp-external-nodes-cache-v1`) and 6-second per-node `AbortController` timeout.
- **Direct CORS Fetch & Strict XSS Sanitization**: The browser fetches `GET /@:handle/touched.json` directly with `mode: "cors"`, `credentials: "omit"`, validates `protocol === "touched.page/v1"`, strips unsafe schemes (allowing only `https://` / `http://` URLs and rejecting `javascript:`, `data:`, `vbscript:`), renders all external cards via safe DOM APIs (`createElement` + `textContent`) with `rel="noopener noreferrer"` and `referrerpolicy="no-referrer"`, and interleaves reviews and posts chronologically with native hub follows (compatible with `全部 · 评价 · 随笔` filtering and search).
- **Client-Side Merged Export**: In `/settings`, clicking **导出关注 JSON** or **导出关注 OPML** when local external nodes exist fetches `/api/me/following.{json,opml}` from the server and merges local external subscriptions in-browser before triggering the file download, so private external follows are preserved in exports without ever uploading them to the server.
- **Opt-In Direct Self-Hosted Node Pull (`users.node_url` & `users.node_url_public`)**: Users running their own Personal Node can opt in (`node_url_public = true`, strictly `false` by default) to advertise their `touched.json` URL via `/settings`, `POST /api/me/sync/push`, or Personal Node `/cloud` (`POST /api/cloud/node-url`), and round-trip it in `/api/me/export.json` & `POST /api/me/import`. Opted-in `nodeUrl` values appear in authenticated `GET /api/me/following.json` & `GET /api/me/following.opml` and are embedded in `#tp-followed-nodes-data` on Discover `/?tab=following` (and synced into Personal Node `node_config.followed_nodes_json` so offline/disconnected Personal Nodes continue pulling peers directly peer-to-peer on `/discover`). The viewer's browser fetches each peer's `touched.json` directly over CORS (`5s` timeout, `5-min` cache, zero server SSRF), deduplicates matching same-author reviews (by `namespace:externalId` or normalized title) and posts (by `slug` or normalized title) so fresher direct-node cards replace stale hub cards with a `直连节点 · <host>` badge, honors private mutes and `nsfwMode` (zero `/api/proxy/image`), and falls back seamlessly to hub-cached cards whenever a peer node is offline.

---

## 5. Forward-Compatibility & Private Governance Portability

To support future strong-distribution / weak-center evolution (including optional Nostr `secp256k1` cryptography and Relay/Hub separation) without breaking `touched.page/v1` clients:

- **Optional Cryptographic Identity & Proof Fields**: Future protocol revisions may attach optional `identity` (`{ pubkey, npub, relays }`) on `profile` and optional `proof` (`{ eventId, sig }`) on individual `reviews` and `posts`. Consumers MUST ignore unrecognized fields and treat `1 user × 1 work = 1 review` (`namespace:externalId` work source keys) and stable post `slug` values as canonical deduplication keys across hubs and relays.
- **NIP-36 Compatible Content Warnings (`contentWarning: "nsfw"`)**: Inside `GET /@:handle/touched.json`, reviews of NSFW works and NSFW posts (or posts linked to NSFW works) emit `"contentWarning": "nsfw"`, while safe items omit the field completely. Cross-node readers MUST respect `contentWarning === "nsfw"` (and adult source namespaces `erogamescape`/`fanza`/`getchu`/`dlsite`) according to the viewer's `nsfwMode` (`hide` | `blur` | `show`) and MUST NEVER route NSFW cover media through a hub's server-side image proxy cache (text/media separation).
- **Private Mute & Preference Portability**: Private content-governance records (`user_mutes` — storing both local target IDs and portable `sourceKeys` like `steam:632470` or `@handle`) and feed preferences (`personalizationEnabled`, `nsfwMode`) are NEVER emitted in public `/@:handle/touched.json` or `/@:handle/rss.xml` payloads. They are included exclusively in authenticated personal backups (`GET /api/me/export.json`) and restored idempotently via `POST /api/me/import`, allowing users to carry their mute and NSFW display preferences across self-hosted nodes and future relay clients.

---

## 6. Catalog Edge Authentication (`GET /api/catalog/token` & `touched-page/catalog-edge`)

All `/v1/*` endpoints on a [`touched-page/catalog-edge`](https://github.com/touched-page/catalog-edge) deployment (such as `https://catalog.touched.page`) are **fail-closed** and require authentication via `Authorization: Bearer <credential>` or `X-API-Key: <credential>` before any edge cache lookup or upstream fetch (`GET /healthz` remains unauthenticated and returns `{"ok":true,"authRequired":true}`):

1. **Short-Lived HMAC Session Token (`tpc1.<payloadB64Url>.<sigB64Url>`)**:
   - Minted by an authenticated hub (`GET /api/catalog/token` or session endpoint `GET /works/catalog-token`, `Cache-Control: private, no-store`) or unlocked `touched-node` owner using the shared `CATALOG_EDGE_HMAC_SECRET`.
   - Payload JSON: `{ "v": 1, "sub": "<subject>", "iat": <unixSec>, "exp": <unixSec> }` (`exp - iat <= 3600`, default `900s`), signed with domain-separated HMAC-SHA256 over `"touched-catalog-auth-v1|" + payloadB64Url` (strictly distinct from `catalogSig`). Verified locally at the edge with zero origin roundtrip.
2. **Direct User API Key (`Authorization: Bearer tp_live_...`)**:
   - Non-browser API clients (scripts, CLI, MCP integrations) may either exchange a valid read/write `tp_live_...` key at `GET /api/catalog/token` for a short-lived `tpc1.*` token or send `Authorization: Bearer tp_live_...` directly to the Worker when `TOUCHED_AUTH_VERIFY_URL` is configured (verified against `GET /api/catalog/token` with a 60-second hashed positive cache and fail-closed `503` on verification outage).
3. **Static Worker API Keys (`CATALOG_EDGE_API_KEYS`)**:
   - Self-hosted Worker operators may configure comma-separated static keys in `CATALOG_EDGE_API_KEYS` (constant-time SHA-256 comparison) for private automation or single-user nodes.



