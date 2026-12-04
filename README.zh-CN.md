<div align="center">

# touched-node

**[touched.page](https://touched.page) 开源单人自建个人媒体库、博客与开放协议节点。**

[![CI](https://github.com/touched-page/touched-node/actions/workflows/ci.yml/badge.svg)](https://github.com/touched-page/touched-node/actions/workflows/ci.yml) [![Docker Image](https://img.shields.io/badge/ghcr.io-touched--node-2563EB?logo=docker&logoColor=white)](https://github.com/touched-page/touched-node/actions/workflows/release-image.yml) [![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-3B82F6)](./LICENSE) [![Docs](https://img.shields.io/badge/docs-touched--page.github.io-0F172A)](https://touched-page.github.io/guide/self-hosting)

[English](./README.md) | 简体中文 | [自建部署文档](https://touched-page.github.io/zh/guide/self-hosting) | [MCP 指南](https://touched-page.github.io/zh/guide/mcp) | [系统架构与开源边界](https://touched-page.github.io/zh/guide/architecture) | [在线协议演练场](https://touched-page.github.io/zh/guide/protocol#%E5%9C%A8%E7%BA%BF%E5%8D%8F%E8%AE%AE%E6%A0%A1%E9%AA%8C%E4%B8%8E%E9%A2%84%E8%A7%88%E6%BC%94%E7%BB%83%E5%9C%BA)

</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://touched-page.github.io/screenshots/zh/library-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://touched-page.github.io/screenshots/zh/library-light.png" />
  <img alt="touched-node 个人媒体库工作台界面" src="https://touched-page.github.io/screenshots/zh/library-light.png" />
</picture>

---

## 为什么做 `touched-node`

多年的观影、游戏、阅读记录与随笔不该押注在任何一家中心服务器上。`touched-node` 是 AGPL-3.0 协议开源的单人媒体库节点：离线也能完整自用，打开域名即可接入 `touched.json v1` 跨节点网络与 MCP 生态。完整开源范围见 [Open-Core 开源边界表](https://touched-page.github.io/zh/guide/architecture#_3-%E9%80%8F%E6%98%8E%E7%9A%84-open-core-%E5%BC%80%E6%BA%90%E8%BE%B9%E7%95%8C)。

- **个人工具优先（`N = 1`）**：Playnite 左侧目录树 + Emby 剧场舞台、主观五档排榜（`96px` 左侧胶囊列 + `#tp-tier-hover-card` 悬浮玻璃卡片，移动端 3 列海报画廊）、海报工作室、全站严格 2 个概念（**评价** + **随笔**，公开评价严格要求 `1..5` 分且排除未打分/`ready` 条目）、Tab 3 个人覆盖信息（`custom_title` / `category` / `subtype` / `creator` / `release_year` / 封面 / 背景 / NSFW + `48×72px` 多来源选封面与库内合并/撤销/拆分）、解耦的个人 `#tag` 标签、随笔正文内实时水合 `<touched-work-card>` 以及歌单式 `/t/:topicId` 分享主题（`88×132px` 只读排榜墙，支持公开 / 仅凭链接 / 私密），无需 OAuth 登录。
- **可选搭配独立 [`touched-page/catalog-edge`](https://github.com/touched-page/catalog-edge) 与免扩展收录**：可通过 [Cloudflare Workers 一键部署](https://deploy.workers.cloudflare.com/?url=https://github.com/touched-page/catalog-edge) 独立部署 [`touched-page/catalog-edge`](https://github.com/touched-page/catalog-edge) 目录边缘 Worker（所有 `/v1/*` 接口默认 fail-closed 鉴权）。在 Worker 与节点同时配置 `CATALOG_EDGE_URL` 和共享密钥 `CATALOG_EDGE_HMAC_SECRET` 后，节点仅在所有者已解锁时签发短期 `tpc1.*` 令牌，启用 `/works/search` 与移动端 PWA `/share` 的免扩展 URL 直抓（`/v1/extract` 覆盖 `84` 个认证来源，含 NeoDB 同级站点及中日韩网文、轻小说文库与出版图书）与 **15 个免密钥与中日韩书库联邦搜索源**（未解锁访客绝不获发令牌）。核心服务端对外发起 **0 次** 外部目录 HTTP 请求；离线节点留空 `CATALOG_EDGE_URL` 时，浏览器直连开放 CORS API（Bangumi、VNDB、iTunes、Google Books、AniList + 本地 BYOK TMDB/OMDb）仍正常可用，边缘源会静默跳过。
- **纯净碳黑画廊（`#09090B`）与瓷白亮色（`#F4F5F8`）**：中性碳黑底配 `1px` 柔白顶光突出 2:3 作品海报，`tp_theme` SSR Cookie + `color-scheme: only light` 防刷新闪烁，纯文字液态玻璃顶栏（`240ms` Soft-Nav 位移），内容哈希不可变静态资源（`/assets/app.<hash>.{css,js}`），以及移动端 0ms 悬浮底栏与 iOS 二级钻取 `/settings`。
- **单容器内置 PGlite**：数据默认保存在宿主机的 `./data/pglite`。如需外接 PostgreSQL，将 `DATABASE_URL` 指向已启动的数据库。
- **原生 `/mcp` 与可选云端桥接**：可用 `OWNER_KEY` 直接将 Claude Desktop、Cursor、OpenCode 连入本节点 `/mcp`；也可在 `/cloud` 可选桥接免费主站账号并开启零 SSRF 浏览器节点直连。
- **NSFW 文本与媒体分离**：成人向作品封面由浏览器直连（`data-no-proxy="1"`）并本地模糊，绝不经过服务端图片代理缓存或泄露到 `og:image`。

## 系统架构

```mermaid
flowchart LR
  Browser["浏览器 / 扩展 / Android 客户端"] --> Node["touched-node :4411"]
  Browser -- "免扩展 URL 直抓与免密钥搜索" --> Edge["touched-page/catalog-edge (可选 CATALOG_EDGE_URL)"]
  AI["Claude / Cursor / OpenCode"] -- "Streamable HTTP /mcp" --> Node
  Node --> DB["嵌入式 PGlite 或外接 PostgreSQL"]
  Node --> Public["/touched.json (CORS *)、/t/:id 与 /rss.xml"]
  Node -. "可选 /cloud 双向桥接" .-> Cloud["touched.page 云端主站"]
  PeerBrowser["同好浏览器"] -. "CORS 直连拉取" .-> Public
```

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://touched-page.github.io/screenshots/zh/tiermaker-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://touched-page.github.io/screenshots/zh/tiermaker-light.png" />
  <img alt="touched-node 96px 左侧胶囊排榜墙与悬浮玻璃卡片" src="https://touched-page.github.io/screenshots/zh/tiermaker-light.png" />
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://touched-page.github.io/screenshots/zh/url-extract-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://touched-page.github.io/screenshots/zh/url-extract-light.png" />
  <img alt="touched-node 站内免扩展粘贴 URL 自动解析入库" src="https://touched-page.github.io/screenshots/zh/url-extract-light.png" />
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://touched-page.github.io/screenshots/zh/catalog-search-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://touched-page.github.io/screenshots/zh/catalog-search-light.png" />
  <img alt="touched-node 站内联邦目录搜索（10 源免密钥 + 开放 CORS API）" src="https://touched-page.github.io/screenshots/zh/catalog-search-light.png" />
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://touched-page.github.io/screenshots/zh/node-cloud-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://touched-page.github.io/screenshots/zh/node-cloud-light.png" />
  <img alt="touched-node 云端桥接与独立节点直连界面" src="https://touched-page.github.io/screenshots/zh/node-cloud-light.png" />
</picture>

## 30 秒快速启动（Docker + 嵌入式 PGlite）

预构建多架构镜像 `ghcr.io/touched-page/touched-node:latest` 支持 `linux/amd64` 与 `linux/arm64`：

```bash
git clone https://github.com/touched-page/touched-node.git
cd touched-node
mkdir -p data && chmod 700 data && sudo chown 1000:1000 data
cp .env.example .env
printf 'OWNER_KEY=tp_live_%s\n' "$(openssl rand -hex 32)" >> .env
docker compose up -d
```

验证健康检查后，可把你的公开 `https://.../touched.json` 直接贴进 **[在线协议演练场](https://touched-page.github.io/zh/guide/protocol#%E5%9C%A8%E7%BA%BF%E5%8D%8F%E8%AE%AE%E6%A0%A1%E9%AA%8C%E4%B8%8E%E9%A2%84%E8%A7%88%E6%BC%94%E7%BB%83%E5%9C%BA)** 检验 CORS 与零隐私泄漏：

```bash
curl -s http://127.0.0.1:4411/healthz
# {"ok":true,"mode":"personal-node","storage":"pglite","cloudLinked":false}

curl -sI http://127.0.0.1:4411/touched.json | grep -iE 'HTTP/|access-control-allow-origin'
```

打开 `http://127.0.0.1:4411/unlock` 输入 `.env` 中的 `OWNER_KEY` 即可编辑。Caddy HTTPS 反向代理、外接 PostgreSQL、云端桥接与节点直连见 [docs/SELF-HOSTING.md](./docs/SELF-HOSTING.md) 或 [在线部署文档](https://touched-page.github.io/zh/guide/self-hosting)。

## 核心配置一览

| 环境变量 | 说明 | 默认值 |
| --- | --- | --- |
| `OWNER_HANDLE` | 公开空间标识（不含 `@`） | `owner` |
| `OWNER_DISPLAY_NAME` | 站点显示名 | `owner` |
| `SITE_TITLE` | 自定义顶栏站点标题 | 空 |
| `OWNER_KEY` | `/unlock` 解锁与扩展 Bearer 鉴权密钥（推荐 `tp_live_` 前缀） | 空 |
| `PGLITE_DATA_DIR` | 嵌入式 PGlite 数据目录（未配 `DATABASE_URL` 时生效） | `/data/pglite` |
| `DATABASE_URL` | 外接 PostgreSQL 连接串（配置后优先于 PGlite） | 空 |
| `TOUCHED_PUBLIC_ORIGIN` | 对外 HTTPS 域名（用于生成 RSS、`touched.json` 与标准链接） | 自动推断 |
| `CATALOG_EDGE_URL` | 可选的独立 [`touched-page/catalog-edge`](https://github.com/touched-page/catalog-edge) Worker HTTPS 地址（支持 [一键部署](https://deploy.workers.cloudflare.com/?url=https://github.com/touched-page/catalog-edge)，留空则静默跳过边缘接口） | 空 |
| `CATALOG_EDGE_HMAC_SECRET` | 与目录边缘 Worker 共享的 HMAC 密钥，仅为已解锁所有者签发短期 `tpc1.*` 令牌（绝不暴露给访客） | 空 |
| `BIND_IP` / `HOST_PORT` | Compose 宿主机监听地址与端口 | `127.0.0.1` / `4411` |
| `CLOUD_API_URL` / `CLOUD_API_KEY` | 可选预置云端桥接地址与密钥 | `https://touched.page` / 空 |

### 主要端点

| 路径 | 说明 |
| --- | --- |
| `GET /healthz` | 运行模式、存储后端（`pglite` / `postgres`）与云端桥接状态 |
| `GET /works/search` / `GET /share` | 新建工作室与移动端 PWA 分享页（URL 粘贴直抓 `/v1/extract` + 10 源免密钥搜索 + 浏览器开放 API） |
| `GET /touched.json` | 公开 `touched.page/v1` 协议输出（`Access-Control-Allow-Origin: *`） |
| `GET /t/:topicId` | 歌单式分享主题页（2×2 安全封面拼接、`88×132px` 只读排榜墙与三态可见性） |
| `GET /rss.xml?scope=all\|posts\|reviews` | 评价与随笔标准 RSS 订阅源 |
| `GET /api/export.json` / `POST /api/import` | 鉴权全量备份与幂等恢复（`touched.page/backup/v1`） |
| `GET /mcp` / `POST /mcp` | 内置无状态 Streamable HTTP MCP 服务端（`Authorization: Bearer <OWNER_KEY>`） |
| `GET /extension.zip` | 可选桌面浏览器扩展安装包（用于 Cloudflare/需登录站点及浏览时一键收录） |

## 本地开发（Node 24 + pnpm 10）

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
pnpm exec vitest run --maxWorkers=2
pnpm start
```

## 开源生态矩阵

| 仓库 | 协议 | 定位 | 文档与在线工具 |
| --- | --- | --- | --- |
| [`touched-page/touched-node`](https://github.com/touched-page/touched-node) | `AGPL-3.0` | 单人自建个人媒体库与博客（评价 + 随笔），内置嵌入式 PGlite / PostgreSQL、`/t/:id` 主题页与 `/mcp`，可选对接独立 [`catalog-edge`](https://github.com/touched-page/catalog-edge) | [自建部署](https://touched-page.github.io/zh/guide/self-hosting) · [系统架构](https://touched-page.github.io/zh/guide/architecture) |
| [`touched-page/catalog-edge`](https://github.com/touched-page/catalog-edge) | `AGPL-3.0` | 独立 Cloudflare Worker 目录边缘服务：覆盖 84 个认证来源的防 SSRF 链接解析（`/v1/extract`）、免密钥与中日韩书库联邦搜索及可选 HMAC `catalogSig` 签名（零运行时依赖） | [一键部署](https://deploy.workers.cloudflare.com/?url=https://github.com/touched-page/catalog-edge) · [系统架构](https://touched-page.github.io/zh/guide/architecture) |
| [`touched-page/extension`](https://github.com/touched-page/extension) | `AGPL-3.0` | 可选 Chrome / Edge（MV3）采集伴侣，用于 Cloudflare/WAF/需登录站点与浏览时一键收录（`84` 个认证来源 + `v1.2.0` 12 站点 14 条声明式规则） | [扩展指南](https://touched-page.github.io/zh/guide/extension) · [规则校验器](https://touched-page.github.io/zh/guide/extension#%E5%9C%A8%E7%BA%BF%E8%A7%84%E5%88%99%E5%8C%85%E6%A0%A1%E9%AA%8C%E4%B8%8E-url-%E6%B5%8B%E8%AF%95%E5%99%A8) |
| [`touched-page/touched-android`](https://github.com/touched-page/touched-android) | `AGPL-3.0` | 轻量级 Android 薄壳客户端（桌面短名 `touched`），配合 Mobile PWA `/share` 与 [`catalog-edge`](https://github.com/touched-page/catalog-edge)，支持系统分享直收、端侧零跨域桥接与原生软切页 | [Android 客户端](https://touched-page.github.io/zh/guide/android) · [下载 APK](https://github.com/touched-page/touched-android/releases/download/v0.1.0-preview.1/touched-android-v0.1.0-preview.1.apk) |
| [`touched-page/touched-frontend`](https://github.com/touched-page/touched-frontend) | `Apache-2.0` | 零数据库 Vercel 独立前端模板（`我 · 随笔 · 库`）与 `<touched-work-card>` 独立嵌入卡片 | [前端与卡片](https://touched-page.github.io/zh/guide/frontend) |
| [`touched-page/extension-store`](https://github.com/touched-page/extension-store) | `Apache-2.0` | 社区声明式站点规则商店注册表（`registry.json` + 自动 ReDoS/徽标/Schema 校验） | [提交规则 PR](https://touched-page.github.io/zh/guide/extension#%E6%8F%90%E4%BA%A4%E4%BD%A0%E7%9A%84%E7%AB%99%E7%82%B9%E8%A7%84%E5%88%99) |
| [`touched-page/mcp`](https://github.com/touched-page/mcp) | `Apache-2.0` | 官方 Model Context Protocol (MCP) 服务端（远程 Streamable HTTP `/mcp` + 本地 `stdio` CLI，12 个安全工具） | [MCP 指南](https://touched-page.github.io/zh/guide/mcp) |
| [`touched-page/touched-page.github.io`](https://github.com/touched-page/touched-page.github.io) | `Apache-2.0` | 官方网站、产品理念、系统架构、`touched.json v1` 演练场与规则/徽标校验器 | [中文文档](https://touched-page.github.io/zh/) · [协议演练场](https://touched-page.github.io/zh/guide/protocol#%E5%9C%A8%E7%BA%BF%E5%8D%8F%E8%AE%AE%E6%A0%A1%E9%AA%8C%E4%B8%8E%E9%A2%84%E8%A7%88%E6%BC%94%E7%BB%83%E5%9C%BA) |
| [`touched-page/.github`](https://github.com/touched-page/.github) | `Apache-2.0` | 开源组织主页、全生态 9 仓导航与社区协作约定 | [English](https://github.com/touched-page) · [简体中文](https://github.com/touched-page/.github/blob/main/profile/README.zh-CN.md) |

## 参与共建与协议

欢迎阅读 [CONTRIBUTING.md](./CONTRIBUTING.md) 提交 PR。本项目采用 [GNU Affero General Public License v3.0（AGPL-3.0-only）](./LICENSE) 开源，并附带 [NOTICE](./NOTICE) 中的第 7(b) 条合理署名保留条款。
