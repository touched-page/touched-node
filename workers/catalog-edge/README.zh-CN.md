# touched.page 边缘目录

[English](README.md)

独立运行的 Cloudflare Worker，采用 MIT 许可证，无外部包依赖。提供外部目录搜索与 SSRF 防护的 3 层 URL 元数据解析接口，仅返回结构化作品候选 JSON 与可选 HMAC `catalogSig` 签名，绝不代理或缓存原始 HTML 与封面图片字节。

## 接口

| 接口 | 上游 | 可选 Worker 密钥 |
| --- | --- | --- |
| `GET /v1/steam/search` | Steam 商店搜索 | — |
| `GET /v1/tmdb/search` | TMDB 综合搜索 | 设置 `TMDB_API_TOKEN` 后启用 |
| `GET /v1/igdb/search` | Twitch OAuth、IGDB 游戏目录 | 设置 `IGDB_CLIENT_ID` 和 `IGDB_CLIENT_SECRET` 后启用 |
| `GET /v1/fallback/search` | Bangumi、VNDB、iTunes、Google Books | `GOOGLE_BOOKS_API_KEY` 可用于 Google Books 配额 |
| `GET /v1/keyless/search`（及 `/v1/<provider>/search`） | RanobeDB、小説家になろう、OpenLibrary、MangaUpdates、AniList、IMDb、MAL (Jikan)、GOG、Apple Podcasts、MusicBrainz | — |
| `GET` / `POST /v1/extract` | 3 层权威作品链接解析（Tier 1 官方 API、Tier 2 中日韩网文/轻小说文库/Galgame/NeoDB 站点、Tier 3 播客 RSS XML 与通用 JSON-LD/OG） | `TMDB_API_TOKEN`、`GOOGLE_BOOKS_API_KEY`（可选） |

搜索接口接受 `q`（1–120 字符），以及可选的 `media`（`all`、`game`、`film`、`book`、`audio`）、`locale`（`zh-CN`、`zh-TW`、`ja`、`ko`、`en`）和 `limit`（1–24，默认 16）。每个来源最多返回 8 条。回退接口可通过逗号分隔的 `providers` 指定 `bangumi,vndb,itunes,googlebooks` 的子集，`/v1/keyless/search` 可指定 10 个免密钥来源的子集；单个来源失败时仅记录在 `degradedProviders`，不影响健康来源返回。

`/v1/extract` 支持 `GET ?url=...&locale=...` 与 `POST` JSON `{ url, locale? }`，内置严格 SSRF 防护（仅允许 HTTP(S)、初始及每次重定向均拦截内网/回环/链路本地/IPv6/本地域名、最多 4 次重定向、1.5 MB 体积上限并对播客 RSS/XML 采用 256 KB 流式前缀读取、7.5s 超时）与 Cloudflare/WAF/人机验证识别（如实返回 `status: "challenge_blocked"`，绝不返回拦截页标题）；成功结果在边缘缓存 3 小时，失败/拦截缓存 5 分钟，每次响应重新签发 10 分钟有效的 `catalogSig`。

搜索接口只接受 `GET` 和 `OPTIONS`（`Accept`）；`/v1/extract` 接受 `GET`、`POST` 和 `OPTIONS`（`Accept`、`Content-Type`）。每次请求都要带精确匹配的 `Origin`：`https://touched.page` 或 `ALLOWED_ORIGINS` 中以逗号分隔的地址，如 `https://node.example`、`http://localhost:4411`。不要使用通配符或路径。Worker 与应用应使用不同源，以便浏览器发送 `Origin`。CORS 只限制浏览器访问，非浏览器客户端可以伪造 `Origin`。应为 Worker 配置限流，并监控上游密钥的配额和使用量；CORS 不能替代这些措施。

## 配置

1. 在 [`wrangler.toml`](wrangler.toml) 设置 `ALLOWED_ORIGINS`。上游凭证存为 Worker 密钥，不写入 `[vars]` 或源码。使用自己控制的 Worker 或自定义域名。
2. Worker 准备好后，在应用中设置 `CATALOG_EDGE_URL`，填源地址（不带路径），例如 `https://catalog.touched.page`。留空时（如离线自建节点），浏览器直连免费来源与本地 BYOK 仍可正常工作，需要边缘的来源（Steam、站点 TMDB/IGDB 及超时回退）会静默跳过。核心服务端对外发起 0 次外部目录 HTTP 请求，仅提供本地数据库覆盖与入库校验。
3. 如需签名，在 Worker 和平台服务端配置相同的专用 `CATALOG_EDGE_HMAC_SECRET`。不要复用会话密钥或上游凭证。平台仅在边缘模式下认可边缘签名；未签名结果仍按原有不受信任候选规则处理。`touched-node` 在本地入库，不通过签名增加权限。

成功的目录数据由 [Cloudflare Cache API](https://developers.cloudflare.com/workers/runtime-apis/cache/) 按机房缓存 24 小时（`public, max-age=86400`）。缓存不含凭证、用户数据、CORS 响应头或签名。每次响应重新设置 CORS；配置签名时重新签发有效期 10 分钟的 `catalogSig`。浏览器响应不缓存（`no-store`），避免重用过期签名或旧 CORS 响应头。上游失败不缓存。

## 本地开发

使用 Node 24，在本目录运行 `npm test`。测试只使用 Node 内置模块和模拟上游，不需要安装依赖、联网或检出应用代码。若已安装 TypeScript 5.8 或更高版本，执行 `tsc -p tsconfig.json --outDir dist` 可编译但不会部署。运行 `wrangler dev` 可启动本地 Worker；测试密钥放入不提交的 `.dev.vars` 文件。

```sh
curl -H 'Origin: https://touched.page' \
  'http://localhost:8787/v1/steam/search?q=Disco+Elysium&locale=zh-CN&media=game'
```
