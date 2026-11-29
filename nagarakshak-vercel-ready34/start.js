// Cross-platform production launcher.
// `npm start` used to run `node server.js` with NODE_ENV unset, which made the
// server boot the Vite development middleware and require devDependencies.
// Setting NODE_ENV here guarantees static SPA serving on every host.

process.env.NODE_ENV = 'production';

import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const indexHtml = resolve(process.cwd(), process.env.DIST_DIR || 'dist', 'index.html');

if (!existsSync(indexHtml)) {
  console.error('[start] Build output not found. Run "npm run build" before "npm start".');
  process.exit(1);
}

import('./server.js').catch((error) => {
  console.error('[start] Failed to start the server:', error);
  process.exit(1);
});
