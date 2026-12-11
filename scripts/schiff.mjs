// Bildschirmfotos aus dem Schiffs-Mockup (schiff.html), bei Tag, bei Nacht und mit offener Kanzel. Kurzer Lauf ohne Fenster.
//
//   node scripts/schiff.mjs [--out docs/schiff] [--breite 1600]
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const arg = (name, def) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : def;
};
const out = arg('--out', 'docs/schiff');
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
  await page.goto(`${server.resolvedUrls.local[0]}schiff.html`);
  await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 60000 });
  for (const [name, key, v] of [['schiff-tag', 'licht', 'tag'], ['schiff-kanzel', 'kanzel', 'auf'], ['schiff-nacht', 'licht', 'nacht']]) {
    await page.evaluate(([k, x]) => window.schiff.choose(k, x), [key, v]);
    const file = `${out}/${name}.jpg`;
    await page.screenshot({ path: file, type: 'jpeg', quality: 85 });
    console.log(file);
  }
  if (errors.length) console.log('Fehler auf der Seite:\n  ' + errors.join('\n  '));
} finally {
  await browser.close();
  await server.close();
}
