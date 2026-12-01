<div align="center">

# touched-node

**[touched.page](https://touched.page) 开源单人自建个人媒体库、博客与开放协议节点。**

[![CI](https://github.com/touched-page/touched-node/actions/workflows/ci.yml/badge.svg)](https://github.com/touched-page/touched-node/actions/workflows/ci.yml) [![Docker Image](https://img.shields.io/badge/ghcr.io-touched--node-2563EB?logo=docker&logoColor=white)](https://github.com/touched-page/touched-node/actions/workflows/release-image.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-3B82F6)](./LICENSE) [![Docs](https://img.shields.io/badge/docs-touched--page.github.io-0F172A)](https://touched-page.github.io/guide/self-hosting)

[English](./README.md) | 简体中文 | [在线中文文档](https://touched-page.github.io/zh/guide/self-hosting)

</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://touched-page.github.io/screenshots/library-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://touched-page.github.io/screenshots/library-light.png" />
  <img alt="touched-node 个人媒体库工作台界面" src="https://touched-page.github.io/screenshots/library-light.png" />
</picture>

---

## 为什么做 `touched-node`

主流书影音平台把你的游戏、动画、书页与唱片锁在各自的孤岛里，还把真实审美压扁成一个毫无区分度的全局均分。`touched.page` 围绕 **人 ⇄ 作品** 跨媒介品味交换重新设计，而 **`touched-node`** 保证你不需要把数据主权交给任何中心服务器。

- **先是好用的个人工具**：内置桌面媒体库工作台（`我 · 随笔 · 库`）、主观五档排榜（TierMaker）、海报工作室、多选主题清单与 Markdown 随笔博客，无需 OAuth、可终身离线自用。
- **单容器零外置数据库**：默认内置嵌入式 **PGlite**（数据落在宿主机 `./data/pglite`），配置 `DATABASE_URL` 后自动平滑切换至外接 PostgreSQL / Neon / Supabase。
- **强分发、弱中心**：原生提供带 CORS 的 `/touched.json`（`touched.page/v1`）与 `/rss.xml`，完整支持 `touched.page/backup/v1` 幂等迁入迁出，可在 `/cloud` 可选桥接免费云端账号，并主动开启 **独立节点直连** 让关注者浏览器直连拉取你的最新记录。
- **NSFW 文本与媒体分离**：标记 NSFW 的封面由浏览器直接加载并本地模糊，绝不经过服务端图片代理缓存或写入 `og:image`。

## 系统架构

```mermaid
flowchart LR
  Browser["浏览器 / 扩展 / Android 客户端"] --> Node["touched-node :4411"]
  Node --> DB["嵌入式 PGlite 或外接 PostgreSQL"]
  Node --> Public["/touched.json (CORS *) 与 /rss.xml"]
  Node -. "可选 /cloud 双向桥接" .-> Cloud["touched.page 云端主站"]
  PeerBrowser["同好浏览器"] -. "CORS 直连拉取" .-> Public
```

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://touched-page.github.io/screenshots/node-cloud-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://touched-page.github.io/screenshots/node-cloud-light.png" />
  <img alt="touched-node 云端桥接与独立节点直连界面" src="https://touched-page.github.io/screenshots/node-cloud-light.png" />
</picture>

## 30 秒快速启动（Docker + 嵌入式 PGlite）

官方预构建多架构镜像 `ghcr.io/touched-page/touched-node:latest` 同时支持 `linux/amd64` 与 `linux/arm64`：

```bash
git clone https://github.com/touched-page/touched-node.git
cd touched-node
mkdir -p data && chmod 700 data && sudo chown 1000:1000 data
cp .env.example .env
printf 'OWNER_KEY=tp_live_%s\n' "$(openssl rand -hex 32)" >> .env
docker compose up -d
```

验证健康检查与开放协议响应头：

```bash
curl -s http://127.0.0.1:4411/healthz
# {"ok":true,"mode":"personal-node","storage":"pglite","cloudLinked":false}

curl -sI http://127.0.0.1:4411/touched.json | grep -iE 'HTTP/|access-control-allow-origin'
```

访问 `http://127.0.0.1:4411/unlock` 输入 `.env` 中的 `OWNER_KEY` 即可编辑。Caddy HTTPS 反向代理、外接 PostgreSQL、云端桥接与节点直连见 [docs/SELF-HOSTING.md](./docs/SELF-HOSTING.md) 或 [在线部署文档](https://touched-page.github.io/zh/guide/self-hosting)。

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
| `BIND_IP` / `HOST_PORT` | Compose 宿主机监听地址与端口 | `127.0.0.1` / `4411` |
| `CLOUD_API_URL` / `CLOUD_API_KEY` | 可选预置云端桥接地址与密钥 | `https://touched.page` / 空 |

### 主要端点

| 路径 | 说明 |
| --- | --- |
| `GET /healthz` | 运行模式、存储后端（`pglite` / `postgres`）与云端桥接状态 |
| `GET /touched.json` | 公开 `touched.page/v1` 协议输出（`Access-Control-Allow-Origin: *`） |
| `GET /rss.xml?scope=all\|posts\|reviews` | 评价与随笔标准 RSS 订阅源 |
| `GET /api/export.json` / `POST /api/import` | 鉴权全量备份与幂等恢复（`touched.page/backup/v1`） |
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

| 仓库 | 定位 | 文档 |
| --- | --- | --- |
| [`touched-page/touched-node`](https://github.com/touched-page/touched-node) | 单人自建个人媒体库、博客与开放协议节点（Docker + 嵌入式 PGlite / PostgreSQL） | [自建部署](https://touched-page.github.io/zh/guide/self-hosting) |
| [`touched-page/touched-frontend`](https://github.com/touched-page/touched-frontend) | 零数据库 Vercel 独立前端模板与 `<touched-work-card>` 独立嵌入卡片 | [前端与卡片](https://touched-page.github.io/zh/guide/frontend) |
| [`touched-page/extension`](https://github.com/touched-page/extension) | Chrome / Edge（Manifest V3）一键收录扩展与 12 站点官方声明式规则包 | [扩展指南](https://touched-page.github.io/zh/guide/extension) |
| [`touched-page/extension-store`](https://github.com/touched-page/extension-store) | 社区声明式站点规则商店注册表（`registry.json` + 自动化安全校验） | [提交规则 PR](https://touched-page.github.io/zh/guide/extension#%E6%8F%90%E4%BA%A4%E4%BD%A0%E7%9A%84%E7%AB%99%E7%82%B9%E8%A7%84%E5%88%99) |
| [`touched-page/touched-android`](https://github.com/touched-page/touched-android) | 轻量级 Android WebView 薄壳客户端（系统分享直收 + 端侧零跨域桥接） | [Android 客户端](https://touched-page.github.io/zh/guide/android) |
| [`touched-page/touched-page.github.io`](https://github.com/touched-page/touched-page.github.io) | 官方网站、产品理念、`touched.json v1` 开放协议与双语开发文档 | [在线中文文档](https://touched-page.github.io/zh/) |

## 参与共建与协议

欢迎阅读 [CONTRIBUTING.md](./CONTRIBUTING.md) 提交 PR。本项目采用 [MIT License](./LICENSE) 开源。
