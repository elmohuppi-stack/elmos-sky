// Bildschirmfotos aus dem Pflanzen-Mockup (pflanzen.html), bei Tag und bei Nacht. Kurzer Lauf ohne Fenster.
//
//   node scripts/pflanzen.mjs [--out docs/pflanzen] [--breite 1600]
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const arg = (name, def) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : def;
};
const out = arg('--out', 'docs/pflanzen');
const width = +arg('--breite', '1600');
mkdirSync(out, { recursive: true });

const server = await createServer({ logLevel: 'error', server: { port: 0 } });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await (await browser.newContext({ viewport: { width, height: Math.round(width * 0.62) } })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${server.resolvedUrls.local[0]}pflanzen.html`);
  await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 60000 });
  for (const licht of ['tag', 'nacht']) {
    await page.evaluate((l) => window.pflanzen.choose(l), licht);
    const file = `${out}/pflanzen-${licht}.jpg`;
    await page.screenshot({ path: file, type: 'jpeg', quality: 85 });
    console.log(file);
  }
  if (errors.length) console.log('Fehler auf der Seite:\n  ' + errors.join('\n  '));
} finally {
  await browser.close();
  await server.close();
}
