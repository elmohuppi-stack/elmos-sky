import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// version shown in the game: from package.json (minor = stage of the plan, patch = fixes), plus the
// commit it was built from (with + when there were uncommitted changes) and the build date
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };
const git = (cmd: string) => {
  try {
    return execSync(cmd, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return '';
  }
};
const commit = git('git rev-parse --short HEAD') + (git('git status --porcelain') ? '+' : '');

export default defineConfig({
  // relative paths, so the build also works inside the game collection
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __APP_COMMIT__: JSON.stringify(commit),
    __APP_BUILT__: JSON.stringify(new Date().toISOString().slice(0, 10)),
  },
  // the terrain and system tests are heavy; on a hot laptop running them all at once takes longer than 5 s
  test: { environment: 'node', include: ['src/**/*.test.ts'], testTimeout: 30000 },
});
