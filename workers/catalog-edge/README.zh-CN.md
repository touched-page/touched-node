# touched.page 边缘目录

[English](README.md)

独立运行的 Cloudflare Worker，采用 MIT 许可证，无外部包依赖。提供外部目录搜索与 SSRF 防护的 3 层 URL 元数据解析接口，仅返回结构化作品候选 JSON 与可选 HMAC `catalogSig` 签名，绝不代理或缓存原始 HTML 与封面图片字节。

## 接口

| 接口 | 上游 | 可选 Worker 密钥 |
| --- | --- | --- |
| `GET /healthz` | 免鉴权健康检查（`{"ok":true,"authRequired":true}`） | — |
| `GET /v1/steam/search` | Steam 商店搜索 | — |
| `GET /v1/tmdb/search` | TMDB 综合搜索 | 设置 `TMDB_API_TOKEN` 后启用 |
| `GET /v1/igdb/search` | Twitch OAuth、IGDB 游戏目录 | 设置 `IGDB_CLIENT_ID` 和 `IGDB_CLIENT_SECRET` 后启用 |
| `GET /v1/fallback/search` | Bangumi、VNDB、iTunes、Google Books | `GOOGLE_BOOKS_API_KEY` 可用于 Google Books 配额 |
| `GET /v1/keyless/search`（及 `/v1/<provider>/search`） | RanobeDB、小説家になろう、OpenLibrary、MangaUpdates、AniList、IMDb、MAL (Jikan)、GOG、Apple Podcasts、MusicBrainz | — |
| `GET` / `POST /v1/extract` | 3 层权威作品链接解析（Tier 1 官方 API、Tier 2 中日韩网文/轻小说文库/Galgame/NeoDB 站点、Tier 3 播客 RSS XML 与通用 JSON-LD/OG） | `TMDB_API_TOKEN`、`GOOGLE_BOOKS_API_KEY`（可选） |

`GET /healthz` 无需鉴权或 `Origin` 头，不读取密钥也不发起上游请求，返回 `200 {"ok":true,"authRequired":true}` 与 `Cache-Control: no-store`（非 `GET` 返回 `405` 及 `Allow: GET`）。

搜索接口接受 `q`（1–120 字符），以及可选的 `media`（`all`、`game`、`film`、`book`、`audio`）、`locale`（`zh-CN`、`zh-TW`、`ja`、`ko`、`en`）和 `limit`（1–24，默认 16）。每个来源最多返回 8 条。回退接口可通过逗号分隔的 `providers` 指定 `bangumi,vndb,itunes,googlebooks` 的子集，`/v1/keyless/search` 可指定 10 个免密钥来源的子集；单个来源失败时仅记录在 `degradedProviders`，不影响健康来源返回。

`/v1/extract` 支持 `GET ?url=...&locale=...` 与 `POST` JSON `{ url, locale? }`，内置严格 SSRF 防护（仅允许 HTTP(S)、初始及每次重定向均拦截内网/回环/链路本地/IPv6/本地域名、最多 4 次重定向、1.5 MB 体积上限并对播客 RSS/XML 采用 256 KB 流式前缀读取、7.5s 超时）与 Cloudflare/WAF/人机验证识别（如实返回 `status: "challenge_blocked"`，绝不返回拦截页标题）；成功结果在边缘缓存 3 小时，失败/拦截缓存 5 分钟，每次响应重新签发 10 分钟有效的 `catalogSig`。

搜索接口只接受 `GET` 和有效 `OPTIONS` 预检；`/v1/extract` 接受 `GET`、`POST` 和 `OPTIONS`。若请求携带 `Origin` 头，必须精确匹配 `https://touched.page` 或 `ALLOWED_ORIGINS` 中以逗号分隔的地址（如 `https://node.example`、`http://localhost:4411`，禁止通配符或路径），否则返回 `403 origin_not_allowed` 且不附带 `Access-Control-Allow-Origin`。`OPTIONS` 预检要求合法 `Origin`，允许 `Accept`、`Content-Type`、`Authorization` 与 `X-API-Key`（`Access-Control-Max-Age: 86400`；未知头或非法方法返回 `403 preflight_not_allowed`）。未携带 `Origin` 的请求在 `OPTIONS` 时返回 `403`，在 `GET`/`POST` 时仅限鉴权通过后放行（不返回 `Access-Control-Allow-Origin`）。

## 鉴权机制

所有 `/v1/*` 接口在 `OPTIONS` 预检之后强制执行默认拒绝（fail-closed）鉴权——严格早于 `caches.default` 缓存读取、HTTP 方法校验、查询/请求体解析与任何上游请求。`/v1/*` 响应统一附带 `Vary: Origin, Authorization`、`Cache-Control: private, no-store` 与 `X-Content-Type-Options: nosniff`。若 `CATALOG_EDGE_HMAC_SECRET`、`CATALOG_EDGE_API_KEYS` 与有效的 `TOUCHED_AUTH_VERIFY_URL`（`https:` 或回环 `http://`）均未配置，Worker 返回 `503 catalog_auth_not_configured`。

凭证优先从 `Authorization: Bearer <token>` 提取；未携带 `Authorization` 时回退读取 `X-API-Key: <token>`。缺失或格式非法返回 `401` 并附带 `WWW-Authenticate: Bearer realm="touched-catalog"`。支持以下 3 种鉴权方式：

1. **短时效 HMAC 会话令牌（`tpc1.<payloadB64Url>.<sigB64Url>`）**：使用 `CATALOG_EDGE_HMAC_SECRET` 在边缘本地校验（对 `touched-catalog-auth-v1|<payloadB64Url>` 计算 `HMAC-SHA256`，JSON 载荷 `{ v: 1, sub, iat, exp }`，有效期 `<= 3600s`，允许时钟偏差 `<= 60s`），零回源开销。
2. **静态 Worker API Keys（`CATALOG_EDGE_API_KEYS`）**：在 Worker 密钥中配置逗号分隔的静态密钥，通过 SHA-256 摘要恒定时间比对校验。优先级高于 `TOUCHED_AUTH_VERIFY_URL`，自建节点或 CLI 使用静态密钥（包括写在此处的 `tp_live_...` 密钥）时可在本地直接通过，无需外部校验请求。
3. **直连 `touched.page` 用户 API Key（`tp_live_...`，经由 `TOUCHED_AUTH_VERIFY_URL`）**：校验格式（`/^tp_live_[A-Za-z0-9_-]{1,256}$/`）后，以 `GET` 携带 `Authorization: Bearer <key>` 请求 `TOUCHED_AUTH_VERIFY_URL`（[`wrangler.toml`](wrangler.toml) 默认 `https://touched.page/api/catalog/token`，4s 超时，`redirect: 'manual'`）。校验返回 `200` 时在 `caches.default` 按 HMAC/SHA-256 十六进制指纹（`touched-catalog-key-fp-v1|<key>`）缓存 60 秒，原始密钥绝不出现在缓存键或日志中；`401`/`403` 返回 `401 invalid_api_key`；上游异常或超时返回 `503 auth_verification_unavailable`。

## 配置

1. 在 [`wrangler.toml`](wrangler.toml) 设置 `ALLOWED_ORIGINS` 与 `TOUCHED_AUTH_VERIFY_URL`。`CATALOG_EDGE_HMAC_SECRET`、`CATALOG_EDGE_API_KEYS` 与上游凭证存为 Worker 密钥（本地放入不提交的 `.dev.vars`），不写入 `[vars]` 或源码。使用自己控制的 Worker 或自定义域名。
2. Worker 准备好后，在应用中设置 `CATALOG_EDGE_URL`，填源地址（不带路径），例如 `https://catalog.touched.page`。留空时（如离线自建节点），浏览器直连免费来源与本地 BYOK 仍可正常工作，需要边缘的来源（Steam、站点 TMDB/IGDB 及超时回退）会静默跳过。核心服务端对外发起 0 次外部目录 HTTP 请求，仅提供本地数据库覆盖与入库校验。
3. 配置 `CATALOG_EDGE_HMAC_SECRET`（Worker 与服务端共享同一专用密钥，用于 `tpc1.*` 会话令牌与 `catalogSig` 候选签名）及/或 `CATALOG_EDGE_API_KEYS`。不要复用会话密钥或上游凭证。平台仅在边缘模式下认可边缘签名；未签名结果仍按原有不受信任候选规则处理。`touched-node` 在本地入库，不通过签名增加权限。

成功的目录数据由 [Cloudflare Cache API](https://developers.cloudflare.com/workers/runtime-apis/cache/) 按机房缓存 24 小时（`public, max-age=86400`）。缓存不含凭证、用户数据、CORS 响应头或签名。每次响应重新设置 CORS；配置签名时重新签发有效期 10 分钟的 `catalogSig`。返回调用方的响应固定为 `private, no-store`，避免缓存重放过期签名、鉴权结果或旧 CORS 响应头。上游失败不缓存。

## 本地开发

使用 Node 24，在本目录运行 `npm test`。测试只使用 Node 内置模块和模拟上游，不需要安装依赖、联网或检出应用代码。若已安装 TypeScript 5.8 或更高版本，执行 `tsc -p tsconfig.json --outDir dist` 可编译但不会部署。运行 `wrangler dev` 可启动本地 Worker；测试密钥放入不提交的 `.dev.vars` 文件。

```sh
# 健康检查（免鉴权）
curl 'http://localhost:8787/healthz'

# 携带 Origin 与鉴权令牌请求（浏览器风格）
curl -H 'Origin: https://touched.page' \
  -H 'Authorization: Bearer <tpc1-token-or-api-key>' \
  'http://localhost:8787/v1/steam/search?q=Disco+Elysium&locale=zh-CN&media=game'

# 非浏览器客户端通过 X-API-Key 请求（无 Origin）
curl -H 'X-API-Key: tp_live_...' \
  'http://localhost:8787/v1/steam/search?q=Disco+Elysium&locale=zh-CN&media=game'
```
