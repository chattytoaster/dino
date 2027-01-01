import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function normalizeBase(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '/') {
    return '/';
  }
  return `/${trimmed.replace(/^\/+|\/+$/g, '')}/`;
}

function githubPagesSpaFallbackPlugin(): Plugin {
  let outDir = 'dist';

  return {
    name: 'github-pages-spa-fallback',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const indexHtml = path.join(outDir, 'index.html');
      const notFoundHtml = path.join(outDir, '404.html');
      const noJekyll = path.join(outDir, '.nojekyll');

      if (fs.existsSync(indexHtml)) {
        fs.copyFileSync(indexHtml, notFoundHtml);
      }
      fs.writeFileSync(noJekyll, '');
    },
  };
}

export default defineConfig(({ command, isPreview }) => {
  const defaultBase = command === 'build' || isPreview ? '/dino/' : '/';
  const base = normalizeBase(process.env.VITE_BASE_PATH ?? defaultBase);

  return {
    plugins: [react(), githubPagesSpaFallbackPlugin()],
    base,
    server: {
      host: true,
      port: 5173,
      open: false,
    },
    preview: {
      host: '127.0.0.1',
      port: 4173,
      strictPort: true,
    },
  };
});
