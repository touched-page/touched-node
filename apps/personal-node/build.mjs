import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(rootDir, '../..');
const outDir = resolve(rootDir, 'dist/runtime');
const publicDir = resolve(rootDir, 'public');
const webRequire = createRequire(resolve(repoRoot, 'apps/web/package.json'));
const { build } = webRequire('esbuild');

mkdirSync(outDir, { recursive: true });
mkdirSync(publicDir, { recursive: true });

await build({
  entryPoints: [resolve(rootDir, 'src/serve.ts')],
  outfile: resolve(outDir, 'serve.mjs'),
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node24',
  sourcemap: true,
  external: [
    '@electric-sql/pglite',
    'pg-native',
  ],
  banner: {
    js: [
      '// @touched/personal-node standalone runtime bundle (open-core)',
      'import { createRequire as __tpCreateRequire } from "node:module";',
      'const require = __tpCreateRequire(import.meta.url);',
    ].join('\n'),
  },
});

const webPublicDir = resolve(repoRoot, 'apps/web/public');
if (existsSync(webPublicDir)) {
  cpSync(webPublicDir, publicDir, { recursive: true });
}

console.info('[personal-node] Built dist/runtime/serve.mjs');
