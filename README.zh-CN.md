<div align="center">

# touched-node

**[touched.page](https://touched.page) 开源单人自建个人媒体库、博客与开放协议节点。**

[![CI](https://github.com/touched-page/touched-node/actions/workflows/ci.yml/badge.svg)](https://github.com/touched-page/touched-node/actions/workflows/ci.yml) [![Docker Image](https://img.shields.io/badge/ghcr.io-touched--node-2563EB?logo=docker&logoColor=white)](https://github.com/touched-page/touched-node/actions/workflows/release-image.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-3B82F6)](./LICENSE) [![Docs](https://img.shields.io/badge/docs-touched--page.github.io-0F172A)](https://touched-page.github.io/guide/self-hosting)

[English](./README.md) | 简体中文 | [自建部署文档](https://touched-page.github.io/zh/guide/self-hosting) | [MCP 指南](https://touched-page.github.io/zh/guide/mcp) | [系统架构与开源边界](https://touched-page.github.io/zh/guide/architecture) | [在线协议演练场](https://touched-page.github.io/zh/guide/protocol#%E5%9C%A8%E7%BA%BF%E5%8D%8F%E8%AE%AE%E6%A0%A1%E9%AA%8C%E4%B8%8E%E9%A2%84%E8%A7%88%E6%BC%94%E7%BB%83%E5%9C%BA)

</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://touched-page.github.io/screenshots/zh/library-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://touched-page.github.io/screenshots/zh/library-light.png" />
  <img alt="touched-node 个人媒体库工作台界面" src="https://touched-page.github.io/screenshots/zh/library-light.png" />
</picture>

---

## 为什么做 `touched-node`

多年的观影、游戏、阅读记录与随笔不该押注在任何一家中心服务器上。`touched-node` 是 MIT 协议开源的单人媒体库节点：离线也能完整自用，打开域名即可接入 `touched.json v1` 跨节点网络与 MCP 生态。完整开源范围见 [Open-Core 开源边界表](https://touched-page.github.io/zh/guide/architecture#_3-%E9%80%8F%E6%98%8E%E7%9A%84-open-core-%E5%BC%80%E6%BA%90%E8%BE%B9%E7%95%8C)。

- **个人工具优先（`N = 1`）**：Playnite 左侧目录树 + Emby 剧场舞台、主观五档排榜、海报工作室、站内联邦目录搜索（Bangumi / Steam / VNDB / Apple Music / Google Books + 两级封面回退）、歌单式 `/t/:topicId` 分享主题（公开 / 仅凭链接 / 私密）、官方 Simple Icons 与几何 `VN` 来源圆标，以及 Markdown 随笔，无需 OAuth 登录。
- **纯净碳黑画廊（`#09090B`）与瓷白亮色（`#F4F5F8`）**：中性碳黑底配 `1px` 柔白顶光突出 2:3 作品海报，`tp_theme` SSR Cookie + `color-scheme: only light` 防刷新闪烁，移动端独立走 0ms 软切页底栏与 iOS 二级钻取 `/settings`。
- **单容器内置 PGlite**：数据默认保存在宿主机的 `./data/pglite`。如需外接 PostgreSQL，将 `DATABASE_URL` 指向已启动的数据库。
- **原生 `/mcp` 与可选云端桥接**：可用 `OWNER_KEY` 直接将 Claude Desktop、Cursor、OpenCode 连入本节点 `/mcp`；也可在 `/cloud` 可选桥接免费主站账号并开启零 SSRF 浏览器节点直连。
- **NSFW 文本与媒体分离**：成人向作品封面由浏览器直连（`data-no-proxy="1"`）并本地模糊，绝不经过服务端图片代理缓存或泄露到 `og:image`。

## 系统架构

```mermaid
flowchart LR
  Browser["浏览器 / 扩展 / Android 客户端"] --> Node["touched-node :4411"]
  AI["Claude / Cursor / OpenCode"] -- "Streamable HTTP /mcp" --> Node
  Node --> DB["嵌入式 PGlite 或外接 PostgreSQL"]
  Node --> Public["/touched.json (CORS *)、/t/:id 与 /rss.xml"]
  Node -. "可选 /cloud 双向桥接" .-> Cloud["touched.page 云端主站"]
  PeerBrowser["同好浏览器"] -. "CORS 直连拉取" .-> Public
```

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://touched-page.github.io/screenshots/zh/catalog-search-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://touched-page.github.io/screenshots/zh/catalog-search-light.png" />
  <img alt="touched-node 站内联邦目录搜索（直连 Bangumi / Steam / Apple Music）" src="https://touched-page.github.io/screenshots/zh/catalog-search-light.png" />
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
| `CATALOG_EDGE_URL` | 可选的自建 [目录边缘 Worker](./workers/catalog-edge/README.zh-CN.md) HTTPS 地址 | 空 |
| `BIND_IP` / `HOST_PORT` | Compose 宿主机监听地址与端口 | `127.0.0.1` / `4411` |
| `CLOUD_API_URL` / `CLOUD_API_KEY` | 可选预置云端桥接地址与密钥 | `https://touched.page` / 空 |

### 主要端点

| 路径 | 说明 |
| --- | --- |
| `GET /healthz` | 运行模式、存储后端（`pglite` / `postgres`）与云端桥接状态 |
| `GET /touched.json` | 公开 `touched.page/v1` 协议输出（`Access-Control-Allow-Origin: *`） |
| `GET /t/:topicId` | 歌单式分享主题页（2×2 安全封面拼接、无刷新列表/排榜切换与三态可见性） |
| `GET /rss.xml?scope=all\|posts\|reviews` | 评价与随笔标准 RSS 订阅源 |
| `GET /api/export.json` / `POST /api/import` | 鉴权全量备份与幂等恢复（`touched.page/backup/v1`） |
| `GET /mcp` / `POST /mcp` | 内置无状态 Streamable HTTP MCP 服务端（`Authorization: Bearer <OWNER_KEY>`） |
| `GET /extension.zip` | 打包好的桌面浏览器扩展下载 |

## 本地开发（Node 24 + pnpm 10）

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
pnpm exec vitest run --maxWorkers=2
pnpm start
```

## 开源生态矩阵

| 仓库 | 定位 | 文档与在线工具 |
| --- | --- | --- |
| [`touched-page/touched-node`](https://github.com/touched-page/touched-node) | 单人自建个人媒体库、博客、站内目录搜索、`/t/:id` 分享主题与 `/mcp` 节点（Docker + 嵌入式 PGlite / PostgreSQL） | [自建部署](https://touched-page.github.io/zh/guide/self-hosting) · [系统架构](https://touched-page.github.io/zh/guide/architecture) |
| [`touched-page/touched-frontend`](https://github.com/touched-page/touched-frontend) | 零数据库 Vercel 独立前端模板与 `<touched-work-card>` 独立嵌入卡片 | [前端与卡片](https://touched-page.github.io/zh/guide/frontend) |
| [`touched-page/extension`](https://github.com/touched-page/extension) | Chrome / Edge（Manifest V3）一键收录扩展（`defaultVisibility: public`）与 `v1.2.0` 12 站点声明式规则包 | [扩展指南](https://touched-page.github.io/zh/guide/extension) · [规则校验器](https://touched-page.github.io/zh/guide/extension#%E5%9C%A8%E7%BA%BF%E8%A7%84%E5%88%99%E5%8C%85%E6%A0%A1%E9%AA%8C%E4%B8%8E-url-%E6%B5%8B%E8%AF%95%E5%99%A8) |
| [`touched-page/extension-store`](https://github.com/touched-page/extension-store) | 社区声明式站点规则商店注册表（`registry.json` + 自动 ReDoS/徽标/Schema 校验） | [提交规则 PR](https://touched-page.github.io/zh/guide/extension#%E6%8F%90%E4%BA%A4%E4%BD%A0%E7%9A%84%E7%AB%99%E7%82%B9%E8%A7%84%E5%88%99) |
| [`touched-page/touched-android`](https://github.com/touched-page/touched-android) | 轻量级 Android 薄壳客户端（桌面短名 `touched`，支持系统分享直收、端侧零跨域桥接与原生软切页外壳） | [Android 客户端](https://touched-page.github.io/zh/guide/android) · [下载 APK](https://github.com/touched-page/touched-android/releases/download/v0.1.0-preview.1/touched-android-v0.1.0-preview.1.apk) |
| [`touched-page/mcp`](https://github.com/touched-page/mcp) | 官方 Model Context Protocol (MCP) 服务端（远程 Streamable HTTP `/mcp` + 本地 `stdio` CLI，12 个安全工具） | [MCP 指南](https://touched-page.github.io/zh/guide/mcp) |
| [`touched-page/touched-page.github.io`](https://github.com/touched-page/touched-page.github.io) | 官方网站、产品理念、系统架构、`touched.json v1` 演练场与规则/徽标校验器 | [中文文档](https://touched-page.github.io/zh/) · [协议演练场](https://touched-page.github.io/zh/guide/protocol#%E5%9C%A8%E7%BA%BF%E5%8D%8F%E8%AE%AE%E6%A0%A1%E9%AA%8C%E4%B8%8E%E9%A2%84%E8%A7%88%E6%BC%94%E7%BB%83%E5%9C%BA) |
| [`touched-page/.github`](https://github.com/touched-page/.github) | 开源组织主页、全生态 8 仓导航与社区协作约定 | [English](https://github.com/touched-page) · [简体中文](https://github.com/touched-page/.github/blob/main/profile/README.zh-CN.md) |

## 参与共建与协议

欢迎阅读 [CONTRIBUTING.md](./CONTRIBUTING.md) 提交 PR。本项目采用 [MIT License](./LICENSE) 开源。
