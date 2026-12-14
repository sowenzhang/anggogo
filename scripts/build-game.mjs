import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const studio = dirname(dirname(fileURLToPath(import.meta.url)));
const root = resolve(process.argv[2] ?? resolve(studio, '..', 'juanzhongke'));
const requireGame = createRequire(resolve(root, 'package.json'));
const { build } = await import(pathToFileURL(requireGame.resolve('vite')).href);

// Use the game's own compiler and config, but never embed a developer's .env in the public game.
await build({
  root,
  configFile: resolve(root, 'vite.config.ts'),
  envDir: false,
  base: './',
  define: {
    'import.meta.env.VITE_POSTHOG_KEY': '""',
    'import.meta.env.VITE_POSTHOG_HOST': '""',
    'import.meta.env': JSON.stringify({ BASE_URL: './', PROD: true, DEV: false, MODE: 'production', SSR: false }),
  },
  build: { outDir: resolve(studio, 'site', 'play', 'juan-zhong-ke'), emptyOutDir: true }
});

// A fresh build replaces the game page and drops its SEO block, so regenerate the studio pages to restore it.
await import('./build-pages.mjs');
