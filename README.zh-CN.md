<div align="center">

# touched-node

面向 [touched.page](https://touched.page) 的开源单人自建个人媒体库与博客节点，用来管理你的游戏、影视、书籍与音乐。

[![CI](https://github.com/touched-page/touched-node/actions/workflows/ci.yml/badge.svg)](https://github.com/touched-page/touched-node/actions/workflows/ci.yml) [![Docker Image](https://img.shields.io/badge/ghcr.io-touched--node-2563EB?logo=docker&logoColor=white)](https://github.com/touched-page/touched-node/actions/workflows/release-image.yml) [![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-3B82F6)](./LICENSE) [![Docs](https://img.shields.io/badge/docs-touched--page.github.io-0F172A)](https://touched-page.github.io/guide/self-hosting)

[English](./README.md) | 简体中文 | [自建部署文档](https://touched-page.github.io/zh/guide/self-hosting) | [MCP 指南](https://touched-page.github.io/zh/guide/mcp) | [开放协议](https://touched-page.github.io/zh/guide/protocol)

</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://touched-page.github.io/screenshots/zh/library-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://touched-page.github.io/screenshots/zh/library-light.png" />
  <img alt="touched-node 个人媒体库界面" src="https://touched-page.github.io/screenshots/zh/library-light.png" />
</picture>

---

## 核心功能

- **跨媒介个人媒体库**：把游戏、影视、动画、书籍与音乐收进同一处，支持自定义五档排榜、可分享主题清单、海报工作室导出、评价与长篇随笔。
- **单容器开箱即用**：默认自带本地数据库，不需要外接数据库或第三方登录；需要时填写 `DATABASE_URL` 即可切换为 PostgreSQL。
- **公开与私密清晰分开**：自动提供公开评价、随笔、主题页（`/t/:id`）、标准 RSS（`/rss.xml`）与 `/touched.json`，私密和归档条目不会对外输出。
- **多种方式收录作品**：站内可直接搜索开放目录、从公开 Bangumi / AniList 收藏挑选入库，也可按需搭配 [`catalog-edge`](https://github.com/touched-page/catalog-edge) 实现粘贴链接自动解析，或配合浏览器扩展与五端 [`touched` 客户端](https://github.com/touched-page/touched-app)。
- **可选云端同步与 AI 接入**：可在 `/cloud` 连接免费 `touched.page` 账号同步发现流，也可将 Claude、Cursor、OpenCode 直接连到本节点 `/mcp`。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://touched-page.github.io/screenshots/zh/tiermaker-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="https://touched-page.github.io/screenshots/zh/tiermaker-light.png" />
  <img alt="touched-node 五档排榜界面" src="https://touched-page.github.io/screenshots/zh/tiermaker-light.png" />
</picture>

## 三步快速启动（Docker）

1. 克隆仓库并准备数据目录：

```bash
git clone https://github.com/touched-page/touched-node.git
cd touched-node
mkdir -p data && chmod 700 data && sudo chown 1000:1000 data
```

2. 创建 `.env` 并生成站长密钥：

```bash
cp .env.example .env
printf 'OWNER_KEY=tp_live_%s\n' "$(openssl rand -hex 32)" >> .env
```

3. 启动容器并检查状态：

```bash
docker compose up -d
curl -s http://127.0.0.1:4411/healthz
```

在浏览器打开 `http://127.0.0.1:4411/unlock`，输入 `.env` 中的 `OWNER_KEY` 即可开始编辑。

## 常用配置项

| 环境变量 | 说明 | 默认值 |
| --- | --- | --- |
| `OWNER_HANDLE` | 公开空间标识（不含 `@`） | `owner` |
| `OWNER_DISPLAY_NAME` | 站点显示名 | `owner` |
| `OWNER_KEY` | `/unlock` 解锁、`/mcp` 与浏览器扩展使用的密钥（推荐 `tp_live_` 前缀） | 空 |
| `TOUCHED_PUBLIC_ORIGIN` | 对外 HTTPS 域名，用于生成 RSS 与 `touched.json` 链接 | 自动推断 |
| `DATABASE_URL` | 可选外接 PostgreSQL 连接串（留空时使用内置本地数据库） | 空 |
| `CATALOG_EDGE_URL` | 可选 [`catalog-edge`](https://github.com/touched-page/catalog-edge) 服务地址（[一键部署](https://deploy.workers.cloudflare.com/?url=https://github.com/touched-page/catalog-edge)） | 空 |

## 文档与本地开发

- 官方网站：[https://touched.page](https://touched.page)
- 完整部署文档（HTTPS 反向代理、PostgreSQL、备份与云端同步）：[docs/SELF-HOSTING.md](./docs/SELF-HOSTING.md) · [在线文档](https://touched-page.github.io/zh/guide/self-hosting)
- 开放协议与备份格式：[docs/PROTOCOL.md](./docs/PROTOCOL.md) · [在线文档](https://touched-page.github.io/zh/guide/protocol)

```bash
pnpm install --frozen-lockfile && pnpm typecheck && pnpm build && pnpm start
```

## 生态仓库

| 仓库 | 协议 | 用途 | 文档 |
| --- | --- | --- | --- |
| [`touched-page/touched-app`](https://github.com/touched-page/touched-app) | `AGPL-3.0` | 跨平台客户端（`touched`，支持 Windows、macOS、Linux、Android 与 iOS），支持离线阅读、本机游戏扫描、系统分享入库、本地海报导出与节点切换 | [客户端指南](https://touched-page.github.io/zh/guide/app) · [下载版本](https://github.com/touched-page/touched-app/releases) |
| [`touched-page/touched-node`](https://github.com/touched-page/touched-node) | `AGPL-3.0` | 单人自建个人媒体库与博客节点，支持 Docker 一键启动、RSS、`touched.json` 与内置 MCP | [自建文档](https://touched-page.github.io/zh/guide/self-hosting) |
| [`touched-page/catalog-edge`](https://github.com/touched-page/catalog-edge) | `AGPL-3.0` | 独立 Cloudflare Worker，用于站内目录搜索与粘贴链接自动读取作品信息 | [一键部署](https://deploy.workers.cloudflare.com/?url=https://github.com/touched-page/catalog-edge) |
| [`touched-page/extension`](https://github.com/touched-page/extension) | `AGPL-3.0` | 可选 Chrome / Edge 浏览器扩展，浏览作品页时一键打分、归类与入库 | [扩展指南](https://touched-page.github.io/zh/guide/extension) |
| [`touched-page/touched-frontend`](https://github.com/touched-page/touched-frontend) | `Apache-2.0` | 可自由定制的 Vercel 个人博客模板与可嵌入任意网页的 `<touched-work-card>` 卡片 | [前端模板](https://touched-page.github.io/zh/guide/frontend) |
| [`touched-page/extension-store`](https://github.com/touched-page/extension-store) | `Apache-2.0` | 浏览器扩展的社区纯 JSON 站点规则目录 | [提交规则](https://touched-page.github.io/zh/guide/extension#%E6%8F%90%E4%BA%A4%E4%BD%A0%E7%9A%84%E7%AB%99%E7%82%B9%E8%A7%84%E5%88%99) |
| [`touched-page/mcp`](https://github.com/touched-page/mcp) | `Apache-2.0` | 官方 MCP 服务，让 Claude、Cursor、OpenCode 直接读取你的个人库与品味画像 | [MCP 指南](https://touched-page.github.io/zh/guide/mcp) |
| [`touched-page/feedback`](https://github.com/touched-page/feedback) | — | `touched.page` 公开问题反馈与功能建议 | [提交反馈](https://github.com/touched-page/feedback/issues) |
| [`touched-page/touched-page.github.io`](https://github.com/touched-page/touched-page.github.io) | `Apache-2.0` | 官方网站、使用指南、开放协议文档与在线工具 | [中文文档](https://touched-page.github.io/zh/) · [协议演练场](https://touched-page.github.io/zh/guide/protocol#%E5%9C%A8%E7%BA%BF%E5%8D%8F%E8%AE%AE%E6%A0%A1%E9%AA%8C%E4%B8%8E%E9%A2%84%E8%A7%88%E6%BC%94%E7%BB%83%E5%9C%BA) |
| [`touched-page/.github`](https://github.com/touched-page/.github) | `Apache-2.0` | 组织主页与公开仓库导航 | [中文简介](https://github.com/touched-page/.github/blob/main/profile/README.zh-CN.md) |

## 开源协议

本项目采用 [AGPL-3.0-only](./LICENSE) 开源，署名说明见 [NOTICE](./NOTICE)。参与贡献请阅读 [CONTRIBUTING.md](./CONTRIBUTING.md)。
