# touched-node (Personal Node)

Self-hosted personal media library and blog for games, films, books, and music, built for [touched.page](https://touched.page). Runs offline on your own machine with no cloud account or third-party login required.

## What You Can Do

- **Organize every medium in one place**: Track games, films, anime, books, and music with your own 5-tier rankings, topic lists, personal notes, and blog posts.
- **Run in a single container**: Uses a built-in local database (`./data/pglite`) by default, or switch to PostgreSQL by setting `DATABASE_URL`.
- **Keep private records private**: Visitors can browse your public reviews, posts, shareable topic pages (`/t/:topicId`), `/rss.xml`, and `/touched.json`; private and archived entries stay hidden.
- **Add works easily**: Search open catalogs directly from `/works/search`, pick favorites from public Bangumi or AniList shelves, optionally connect [`touched-page/catalog-edge`](https://github.com/touched-page/catalog-edge) for link-paste metadata lookup, or pair with the browser extension (`/extension.zip`) and the cross-platform [`touched` app](https://github.com/touched-page/touched-app).
- **Optional cloud sync & AI tools**: Connect a free `touched.page` account at `/cloud` for discovery, back up or restore anytime in `/settings`, or connect Claude, Cursor, and OpenCode via `/mcp`.

## Quick Start (Docker)

1. Prepare the data directory and create `.env`:

```bash
cd apps/personal-node
mkdir -p data && chmod 700 data && sudo chown 1000:1000 data
cp .env.example .env
printf 'OWNER_KEY=tp_live_%s\n' "$(openssl rand -hex 32)" >> .env
```

2. Build and start the container:

```bash
docker compose up --build -d
```

3. Open <http://127.0.0.1:4411/unlock> and enter your `OWNER_KEY` to start editing.

For running without Docker (Node 24 + pnpm 10):

```bash
pnpm install --frozen-lockfile && pnpm build
pnpm --filter @touched/personal-node start
```

## Documentation & License

- Main site: [https://touched.page](https://touched.page)
- Full self-hosting guide (HTTPS proxy, PostgreSQL, backups, Cloud sync): [docs/SELF-HOSTING.md](../../docs/SELF-HOSTING.md) · [Online Guide](https://touched-page.github.io/guide/self-hosting)
- License: [AGPL-3.0-only](./LICENSE) with attribution terms in [NOTICE](./NOTICE)
