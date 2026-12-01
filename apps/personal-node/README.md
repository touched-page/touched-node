# Personal Node · 个人节点

Personal Node 是独立的单人媒体库和博客。不需要云端账号，也不需要 OAuth。访客可浏览公开评价和随笔；私密内容和归档不会发布到个人站点、RSS 或 `touched.json`。

## 启动

在仓库根目录执行：

```bash
cd apps/personal-node
mkdir -p data
chmod 700 data
cp .env.example .env
printf 'OWNER_KEY=tp_live_%s\n' "$(openssl rand -hex 32)" >> .env
sudo chown 1000:1000 data
docker compose up --build -d
```

打开 <http://127.0.0.1:4411>。在 `/unlock` 输入 `.env` 里的 `OWNER_KEY` 后即可编辑。容器默认只发布到宿主机回环地址；对外发布时应使用 HTTPS，并保留 `OWNER_KEY`。不要开启 `ALLOW_OPEN_LOCAL_WRITE`。

默认数据库位于 `./data/pglite`。如需 PostgreSQL，在 `.env` 设置专用 `DATABASE_URL`；使用内置 Compose 服务时同时设置 `POSTGRES_PASSWORD`，然后先执行 `docker compose --profile postgres up -d --wait postgres`，再启动 `node`。不要让多个节点共用同一个节点数据库。

不使用 Docker 时，用 Node 24 从仓库根目录执行 `pnpm install --frozen-lockfile && pnpm build`，然后运行 `pnpm --filter @touched/personal-node start`。默认监听 `127.0.0.1:4411`，数据在应用目录的 `./data/pglite`。本机直连可不配置 `OWNER_KEY`；其他来源默认只读。首次启动可通过 `OWNER_HANDLE`、`OWNER_DISPLAY_NAME`、`SITE_TITLE` 设置站点，资料也可在 `/settings` 编辑。

## 扩展、备份与云端

- **浏览器扩展**：在扩展设置中把站点地址改为节点地址，密钥填 `OWNER_KEY`（扩展要求以 `tp_live_` 开头），然后在支持的作品页面收藏或评价。安装包可从节点的 `/extension.zip` 下载。
- **备份**：在 `/settings` 导出或导入，也可用所有者凭据访问 `GET /api/export.json` 和 `POST /api/import`。支持 `touched.page/backup/v1` 云端备份。
- **云端账号（可选）**：打开 `/cloud`，填入账号的 `tp_live_…` API 密钥并连接。密钥需要 `read:self` 和 `mark:write` 权限。「立即同步」先推送本地数据，再拉取云端增量；`/discover` 中可查看账号的推荐和关注。解除连接不会删除本地内容。
- **公开订阅**：`/rss.xml`（支持 `?scope=posts` 或 `?scope=reviews`）与 `/touched.json`；后者可供其他节点在浏览器中订阅。
