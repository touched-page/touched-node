# touched.page 边缘目录

[English](README.md)

独立运行的 Cloudflare Worker，采用 MIT 许可证，无包依赖。它只搜索固定的上游目录，不接受调用方指定的 URL、API 密钥或身份凭证，也不下载、代理或缓存封面图片。

## 接口

| 接口 | 上游 | 可选 Worker 密钥 |
| --- | --- | --- |
| `GET /v1/steam/search` | Steam 商店搜索 | — |
| `GET /v1/tmdb/search` | TMDB 综合搜索 | 设置 `TMDB_API_TOKEN` 后启用 |
| `GET /v1/igdb/search` | Twitch OAuth、IGDB 游戏目录 | 设置 `IGDB_CLIENT_ID` 和 `IGDB_CLIENT_SECRET` 后启用 |
| `GET /v1/fallback/search` | Bangumi、VNDB、iTunes、Google Books | `GOOGLE_BOOKS_API_KEY` 可用于 Google Books 配额 |

所有接口接受 `q`（1–120 字符），以及可选的 `media`（`all`、`game`、`film`、`book`、`audio`）、`locale`（`zh-CN`、`zh-TW`、`ja`、`ko`、`en`）和 `limit`（1–24，默认 16）。每个来源最多返回 8 条。回退接口还可通过逗号分隔的 `providers` 指定 `bangumi,vndb,itunes,googlebooks` 的子集；只查询符合媒介筛选的来源。某个来源失败时，`degradedProviders` 列出该来源，其余来源的结果照常返回。

只接受 `GET` 和合法的 `OPTIONS` 预检。每次请求都要带精确匹配的 `Origin`：`https://touched.page` 或 `ALLOWED_ORIGINS` 中以逗号分隔的地址，如 `https://node.example`、`http://localhost:4411`。不要使用通配符或路径。Worker 与应用应使用不同源，以便浏览器发送 `Origin`。CORS 只限制浏览器访问，非浏览器客户端可以伪造 `Origin`。应为 Worker 配置限流，并监控上游密钥的配额和使用量；CORS 不能替代这些措施。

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
