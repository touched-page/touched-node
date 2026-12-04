# 自建部署指南（Self-Hosting）

`touched.page` 提供开源的单人个人节点 **[`touched-page/touched-node`](https://github.com/touched-page/touched-node)**（`AGPL-3.0-only` + `NOTICE`）。你可以独立部署属于自己的个人媒体库与博客（`我 · 随笔 · 库`），默认内置嵌入式 PGlite 数据库、无需 OAuth 登录，并可按需搭配独立开源的 **[`touched-page/catalog-edge`](https://github.com/touched-page/catalog-edge)** Cloudflare Worker（支持 `/works/search` 与 `/share` 免扩展粘贴 URL 直抓及 15 个免密钥与中日韩书库源）、`/t/:topicId` 主题页、内置 `/mcp`、`touched.json` / RSS 开放协议、全量备份迁移，以及可选连接 `touched.page` 免费云端账号。

---

## 1. 一键部署 Personal Node（Docker + 嵌入式 PGlite，推荐）

官方预构建多架构镜像 `ghcr.io/touched-page/touched-node:latest` 同时支持 `linux/amd64` 和 `linux/arm64`。默认单容器运行，内置嵌入式 PGlite，数据持久化在宿主机 `./data/pglite` 目录，无需额外维护 PostgreSQL。

### 启动步骤

1. 克隆开源仓库并准备持久化目录（容器内以 UID `1000` 运行）：

```bash
git clone https://github.com/touched-page/touched-node.git
cd touched-node
mkdir -p data && chmod 700 data
sudo chown 1000:1000 data
```

2. 创建 `.env` 并生成站长密钥（必须以 `tp_live_` 开头，用于 `/unlock` 网页解锁与浏览器扩展鉴权）：

```bash
cp .env.example .env
printf 'OWNER_KEY=tp_live_%s\n' "$(openssl rand -hex 32)" >> .env
```

按需编辑 `.env` 中的 `OWNER_HANDLE`、`OWNER_DISPLAY_NAME`、`SITE_TITLE` 与 `TOUCHED_PUBLIC_ORIGIN`（对外域名，例如 `https://library.example.com`）。

3. 拉取镜像并启动容器：

```bash
docker compose up -d
```

4. 验证健康状态与开放协议：

```bash
curl -s http://127.0.0.1:4411/healthz
# 预期返回：{"ok":true,"mode":"personal-node","storage":"pglite","cloudLinked":false}

curl -sI http://127.0.0.1:4411/touched.json | grep -iE 'HTTP/|access-control-allow-origin'
# 预期返回：HTTP/1.1 200 OK 与 access-control-allow-origin: *
```

5. 访问 `http://127.0.0.1:4411/unlock`，输入 `.env` 中的 `OWNER_KEY` 即可进入编辑状态。访客无需登录即可只读浏览公开评价、随笔、`/rss.xml` 和 `/touched.json`；私密内容与归档条目不会对外暴露。

> 如需在本地从源码自行构建，可运行 `docker compose -f apps/personal-node/docker-compose.yml up --build -d`，或直接用 Node 24 执行 `pnpm install --frozen-lockfile && pnpm build && pnpm --filter @touched/personal-node start`。

### 反向代理示例（Caddy）

默认配置仅监听宿主机回环地址 `127.0.0.1:4411`。对外开放时建议配置 HTTPS 反向代理，务必保留强随机 `OWNER_KEY`，不要开启 `ALLOW_OPEN_LOCAL_WRITE`：

```caddyfile
library.example.com {
    encode zstd gzip
    reverse_proxy 127.0.0.1:4411 {
        header_up X-Real-IP {remote_host}
    }
}
```

### PGlite 数据备份与升级

- **应用层无损备份**：在 `/settings` 点击导出全量备份 JSON（`touched.page/backup/v1`），或使用所有者密钥调用 `GET /api/export.json`。
- **底层目录备份**：先停止容器再打包 `./data` 目录：

```bash
docker compose stop node
tar czf personal-node-data-$(date +%Y%m%d).tar.gz data
docker compose start node
```

- **镜像升级**：

```bash
docker compose pull && docker compose up -d
```

---

## 2. 外接 PostgreSQL / Neon / Supabase（可选）

只要在 `.env` 中设置专用 `DATABASE_URL`，节点启动时会自动切换至外部 PostgreSQL 并幂等建表，无需手动迁移。切勿让多个节点共用同一个数据库。

### 方式 A：外部 PostgreSQL / Neon / Supabase

在 `.env` 中填入连接串：

```env
DATABASE_URL=postgresql://user:password@ep-example.us-east-2.aws.neon.tech/personal_node?sslmode=require
```

重启容器后验证 `GET /healthz` 返回 `"storage":"postgres"`：

```bash
docker compose up -d
curl -s http://127.0.0.1:4411/healthz
```

### 方式 B：启用内置 PostgreSQL 17 Compose Profile

在 `.env` 中配置 `POSTGRES_PASSWORD` 与 `DATABASE_URL`：

```env
POSTGRES_PASSWORD=<强密码>
DATABASE_URL=postgresql://personal_node:<强密码>@postgres:5432/personal_node
```

先启动数据库待就绪，再启动个人节点：

```bash
docker compose --profile postgres up -d --wait postgres
docker compose up -d node
```

---

## 3. 免扩展目录直抓、可选扩展与全量数据迁移

### 站内免扩展直抓（`CATALOG_EDGE_URL` + `CATALOG_EDGE_HMAC_SECRET`）

核心服务端本身对外发起 **0 次** 外部目录 HTTP 请求：
- 在 `/works/search`（新建工作室）与移动端 `/share` 中，浏览器默认直接调用开放 CORS API（Bangumi、VNDB、iTunes、Google Books、AniList + 本地 BYOK TMDB/OMDb）。
- 若希望启用 **URL 粘贴直抓（`/v1/extract` 覆盖 84 个认证来源）** 以及 **15 个免密钥与中日韩书库联邦搜索源**（RanobeDB、小説家になろう、OpenLibrary、MangaUpdates、AniList、IMDb、MAL/Jikan、GOG、Apple Podcasts、MusicBrainz + 微信读书、起点、Naver Series、Novelpia、BookWalker），可通过 Cloudflare Workers 一键部署独立的 AGPL-3.0 **[`touched-page/catalog-edge`](https://github.com/touched-page/catalog-edge)**（[一键部署](https://deploy.workers.cloudflare.com/?url=https://github.com/touched-page/catalog-edge)）：
  1. 在 Worker 的 `wrangler.toml` 将本节点的浏览器 Origin 加入 `ALLOWED_ORIGINS`，并在 Worker 与本节点 `.env` 中配置相同的专用 `CATALOG_EDGE_HMAC_SECRET`（Worker 所有 `/v1/*` 接口均为 fail-closed 鉴权，匿名请求统一返回 `401`）。
  2. 将节点 `.env` 中的 `CATALOG_EDGE_URL` 设为 Worker 的 HTTPS Origin。节点仅在所有者已解锁时签发短期 HMAC 令牌（`tpc1.*`），未解锁访客绝不获发令牌。留空时边缘源静默跳过，不影响离线自建运行。
  3. 非浏览器脚本或自研客户端还可通过 Worker 静态密钥 `CATALOG_EDGE_API_KEYS` 或 `touched.page` 的 `tp_live_...` API Key（搭配 `TOUCHED_AUTH_VERIFY_URL`）调用 `/v1/*`。

### 连接可选浏览器扩展与 Android 客户端

1. 遇到 Cloudflare/WAF 或需登录才能查看的作品页（`/v1/extract` 如实返回 `challenge_blocked`）或希望浏览时一键收录，可从个人节点的 `/extension.zip` 或官方开源扩展仓库 **[`touched-page/extension`](https://github.com/touched-page/extension)** 下载可选 MV3 浏览器扩展（社区站点规则索引见 **[`touched-page/extension-store`](https://github.com/touched-page/extension-store)**，官方入门包已含 `v1.2.0` 12 站点 14 条规则）。
2. 点击扩展图标打开连接设置：
   - **服务器地址**：填写你的节点域名（例如 `https://library.example.com`，不含末尾斜杠）。
   - **API Key**：填写节点 `.env` 中的 `OWNER_KEY`（以 `tp_live_` 开头）。
3. 点击验证连接后，即可在 Steam、豆瓣、Bangumi、TMDB、VNDB 等作品页一键收录、绑定多平台来源与写入评价。自定义站点规则格式见 `touched-page/extension` 中的 `docs/SITE-RULES.md`。
4. 移动端可使用开源 Android 薄壳客户端 **[`touched-page/touched-android`](https://github.com/touched-page/touched-android)**，在节点切换弹窗中输入你的自建节点地址。

### 从 `touched.page` 迁移数据

个人节点与 `touched.page` 共享同一套备份格式 `touched.page/backup/v1`（见 `docs/PROTOCOL.md`）：

1. 在 `https://touched.page/settings` 导出 `touched-backup-<handle>.json`。
2. 解锁你的个人节点后，打开 `/settings` 导入该备份文件，或用命令行导入：

```bash
curl -X POST https://library.example.com/api/import \
  -H "Authorization: Bearer tp_live_你的OWNER_KEY" \
  -H "Content-Type: application/json" \
  --data-binary @touched-backup-handle.json
```

---

## 4. 可选连接 `touched.page` 免费云端账号（Cloud Bridge）

个人节点完全可以终身离线自用；如果你希望借助 `touched.page` 云端的公共作品库（WorkDB 多源聚合）并发现同好与跨媒介作品，可随时将节点桥接到一个免费的 `touched.page` 账号：

1. 在 `https://touched.page/settings` 创建一把包含 `read:self` 与 `mark:write` 权限的 `tp_live_...` API Key。
2. 在你的个人节点打开 `/cloud`（或在 `.env` 中设置 `CLOUD_API_URL` 与 `CLOUD_API_KEY`），保存并验证连接。
3. 连接后：
   - 点击 **立即同步** 可先推送本地变更，再增量拉取云端作品元数据与跨设备记录。
   - 打开个人节点的 `/discover` 即可浏览云端账号的「推荐」与「关注」流。
   - 随时可在 `/cloud` 解除连接；解除连接不会删除或修改任何本地数据。

---

## 5. 其他自建路径：零数据库 Vercel 前端模板与自定义后端

### 路径 A：Vercel 零数据库个人博客模板（`touched-page/touched-frontend`）

如果你已经使用 `touched.page` 云端账号（或已运行 `touched-node` 个人节点），只想要一个部署在 Vercel、自带独立域名的零数据库前端站点，可直接使用开源模板仓库 **[`touched-page/touched-frontend`](https://github.com/touched-page/touched-frontend)**：

- 点击 GitHub 模板仓库的 **Use this template** 或直接导入 Vercel 部署。
- 仅需在服务端配置环境变量 `TOUCHED_API_KEY`（含 `read:self` 的 `tp_live_...` 密钥，或 `touched-node` 的 `OWNER_KEY`）与 `TOUCHED_API_BASE_URL`（默认 `https://touched.page`，也可指向你的个人节点域名）。
- 密钥永不出站到浏览器，自动渲染「我 · 随笔 · 库」、单篇阅读页与 `/rss.xml`。

### 路径 B：自定义后端接入开放协议

如果你使用 Hugo、Astro、Hexo、WordPress 或自研后端，只要按 `docs/PROTOCOL.md` 静态或动态输出 `touched.page/v1` JSON 文件（如 `https://your-site.example/touched.json`，带 `Access-Control-Allow-Origin: *` 响应头）与标准 RSS，即可直接被 `touched.page` 或其他个人节点在浏览器端零 SSRF 订阅。

---

## 6. 环境变量与公开接口一览

| 环境变量 | 说明 | 默认值 |
| --- | --- | --- |
| `OWNER_HANDLE` | 首次初始化时的站长标识（不含 `@`） | `owner` |
| `OWNER_DISPLAY_NAME` | 首次初始化时的站点显示名 | `个人库` |
| `SITE_TITLE` | 可选自定义站点标题 | 空 |
| `OWNER_KEY` | 站长解锁密钥与扩展 Bearer 密钥（对外部署必填，推荐 `tp_live_` 前缀） | 空 |
| `ALLOW_OPEN_LOCAL_WRITE` | 是否允许所有可达客户端免密写入（仅限完全隔离的本机环境） | `false` |
| `PGLITE_DATA_DIR` | 嵌入式 PGlite 数据目录（未设置 `DATABASE_URL` 时生效；测试可用 `:memory:`） | 容器内 `/data/pglite` |
| `DATABASE_URL` | 外部 PostgreSQL 连接串（配置后优先于 PGlite） | 空 |
| `TOUCHED_PUBLIC_ORIGIN` | 对外公开访问地址（用于生成 RSS、`touched.json` 与链接） | 自动推断 |
| `CATALOG_EDGE_URL` | 可选的独立 [`touched-page/catalog-edge`](https://github.com/touched-page/catalog-edge) Worker HTTPS Origin（留空时核心服务端保持 0 次外部目录请求并静默跳过边缘源） | 空 |
| `CATALOG_EDGE_HMAC_SECRET` | 与目录边缘 Worker 共享的专用 HMAC 密钥，仅为已解锁所有者签发短期 `tpc1.*` 鉴权令牌（绝不暴露给访客） | 空 |
| `HOST` / `PORT` | 服务监听地址与端口 | 容器内 `0.0.0.0` / `4411` |
| `BIND_IP` / `HOST_PORT` | Compose 宿主机绑定 IP 与端口 | `127.0.0.1` / `4411` |
| `CLOUD_API_URL` / `CLOUD_API_KEY` | 可选预置云端桥接地址与密钥（也可在 `/cloud` 页面配置） | `https://touched.page` / 空 |

主要端点：
- 健康检查：`GET /healthz`
- 免扩展收录与搜索：`GET /works/search` 与 `GET /share`
- 歌单式分享主题：`GET /t/:topicId`（支持 `public` / `unlisted` / `private` 与 `?view=list|tier`）
- 开放协议：`GET /touched.json` 与 `GET /@<handle>/touched.json`（自带 `Access-Control-Allow-Origin: *`）
- RSS 订阅：`GET /rss.xml` 与 `GET /@<handle>/rss.xml`（支持 `?scope=all|posts|reviews`）
- MCP 服务端：`GET` / `POST /mcp`（内置无状态 Streamable HTTP MCP，`Authorization: Bearer <OWNER_KEY>`）
- 扩展下载：`GET /extension.zip`

---

## English Quick Start

1. Clone the open-core repository `https://github.com/touched-page/touched-node` (`AGPL-3.0-only`) and prepare persistent storage:
   ```bash
   git clone https://github.com/touched-page/touched-node.git
   cd touched-node
   mkdir -p data && chmod 700 data && sudo chown 1000:1000 data
   cp .env.example .env
   printf 'OWNER_KEY=tp_live_%s\n' "$(openssl rand -hex 32)" >> .env
   ```
2. Start the multi-arch container (`linux/amd64` & `linux/arm64`, embedded PGlite by default):
   ```bash
   docker compose up -d
   ```
   To use PostgreSQL instead, set `DATABASE_URL` in `.env` (or start the bundled Postgres 17 profile via `docker compose --profile postgres up -d --wait postgres && docker compose up -d node`).
3. Verify `GET http://127.0.0.1:4411/healthz` (`{"ok":true,"mode":"personal-node","storage":"pglite","cloudLinked":false}`) and `GET http://127.0.0.1:4411/touched.json` (`200`, `Access-Control-Allow-Origin: *`).
4. Open `/unlock` with your `OWNER_KEY` to edit, optionally deploy the standalone AGPL-3.0 [`touched-page/catalog-edge`](https://github.com/touched-page/catalog-edge) Cloudflare Worker (1-click: `https://deploy.workers.cloudflare.com/?url=https://github.com/touched-page/catalog-edge`) and set `CATALOG_EDGE_URL` + matching `CATALOG_EDGE_HMAC_SECRET` (all `/v1/*` routes fail closed and only the unlocked owner receives short-lived `tpc1.*` tokens; leave unset to skip edge providers cleanly while core server keeps 0 outbound catalog HTTP requests), use `/works/search`, `/t/:topicId`, and built-in `/mcp`, connect the optional Chrome extension ([`touched-page/extension`](https://github.com/touched-page/extension) / `/extension.zip`, community rule store at [`touched-page/extension-store`](https://github.com/touched-page/extension-store)) or Android shell ([`touched-page/touched-android`](https://github.com/touched-page/touched-android)), and optionally link a free `touched.page` cloud account at `/cloud` for WorkDB sync and `/discover`.
5. For a zero-DB frontend on Vercel, create from [`touched-page/touched-frontend`](https://github.com/touched-page/touched-frontend) with `TOUCHED_API_KEY`; for a custom backend, publish `touched.json` (`touched.page/v1`) as specified in `docs/PROTOCOL.md`.
