# touched-node

`touched.page` 的开源单人个人媒体库、个人博客与开放协议节点（MIT 协议）。无需云端账号或 OAuth，单容器内置嵌入式 PGlite 即可运行，也支持 PostgreSQL、浏览器扩展一键收录、开放协议 `touched.json` / RSS，以及可选连接免费的 `touched.page` 云端账号。

Open-core single-user Personal Media Library, personal blog, and `touched.page/v1` open protocol node (MIT). Runs standalone in one Docker container with embedded PGlite (or PostgreSQL), no OAuth required, with optional sync to a free `touched.page` cloud account.

---

## 3 分钟自建启动（Docker + 嵌入式 PGlite）

预构建镜像 `ghcr.io/touched-page/touched-node:latest` 同时支持 `linux/amd64` 与 `linux/arm64`，默认数据持久化在 `./data/pglite`：

```bash
git clone https://github.com/touched-page/touched-node.git
cd touched-node
mkdir -p data && chmod 700 data
sudo chown 1000:1000 data
cp .env.example .env
printf 'OWNER_KEY=tp_live_%s\n' "$(openssl rand -hex 32)" >> .env
docker compose up -d
```

验证节点运行状态与开放协议：

```bash
curl -s http://127.0.0.1:4411/healthz
# {"ok":true,"mode":"personal-node","storage":"pglite","cloudLinked":false}
curl -sI http://127.0.0.1:4411/touched.json | grep -iE 'HTTP/|access-control-allow-origin'
```

打开 `http://127.0.0.1:4411/unlock`，输入 `.env` 中的 `OWNER_KEY` 即可编辑个人库与发布随笔。外接 PostgreSQL、反向代理与全量备份迁移见 [docs/SELF-HOSTING.md](./docs/SELF-HOSTING.md)。

---

## 配套开源项目

| 仓库 | 说明 |
| --- | --- |
| [`touched-page/extension`](https://github.com/touched-page/extension) | Chrome / Edge MV3 浏览器一键收录扩展与 12 站点官方规则包 |
| [`touched-page/extension-store`](https://github.com/touched-page/extension-store) | 社区声明式站点规则商店索引 |
| [`touched-page/touched-frontend`](https://github.com/touched-page/touched-frontend) | 零数据库 Vercel 个人博客前端模板 |
| [`touched-page/touched-android`](https://github.com/touched-page/touched-android) | Android WebView 薄壳客户端（系统分享收录 + 节点切换） |

---

## 仓库结构

| 目录 | 说明 |
| --- | --- |
| `apps/personal-node` | 单人个人节点运行时（Hono + PGlite / PostgreSQL + Cloud Bridge + Dockerfile） |
| `apps/web` | SSR 个人空间、随笔编辑器、排榜与设置界面 |
| `packages/widgets` | `<touched-work-card>` 独立 Web Component 嵌入卡片 |
| `docs/` | [自建部署](./docs/SELF-HOSTING.md) · [开放协议](./docs/PROTOCOL.md) |

## 本地开发（Node 24 + pnpm 10）

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
pnpm exec vitest run --maxWorkers=2
pnpm --filter @touched/personal-node start
```

## License

[MIT](./LICENSE) © touched.page
