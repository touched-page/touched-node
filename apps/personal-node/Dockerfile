# syntax=docker/dockerfile:1
FROM --platform=$BUILDPLATFORM node:24-alpine AS build
WORKDIR /build
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/mcp ./packages/mcp
COPY packages/shared ./packages/shared
COPY packages/widgets ./packages/widgets
COPY apps/web ./apps/web
COPY apps/personal-node ./apps/personal-node
RUN pnpm --filter @touched/personal-node... install --frozen-lockfile \
    && pnpm build \
    && mkdir -p /out/node_modules/@electric-sql /out/data \
    && cp -aL apps/personal-node/node_modules/@electric-sql/pglite /out/node_modules/@electric-sql/pglite

FROM node:24-alpine AS runtime
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4411 PGLITE_DATA_DIR=/data/pglite
WORKDIR /app
COPY --from=build /out/node_modules ./node_modules
COPY --from=build /build/apps/personal-node/dist/runtime/serve.mjs ./apps/personal-node/dist/runtime/serve.mjs
COPY --from=build /build/apps/personal-node/public ./apps/personal-node/public
COPY --from=build /build/packages/widgets/dist/widgets.browser.js ./packages/widgets/dist/widgets.browser.js
COPY --from=build --chown=node:node /out/data /data
USER node
EXPOSE 4411
VOLUME ["/data"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:4411/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["node", "./apps/personal-node/dist/runtime/serve.mjs"]
