// Bildblätter aus der Planetenwerkstatt (werkstatt.html): jeder Körper aus allen Blicken, in Farbe und in
// den Falschfarben für Höhe und Steilheit, dazu die Messwerte als JSON. Kurzer Lauf ohne Fenster.
//
//   node scripts/werkstatt.mjs [--out docs/werkstatt] [--body mira,pip] [--layer color,height,slope] [--query "&p.peaks=300"]
//
// --query hängt geänderte Werte an die Adresse, so lässt sich eine Änderung vorher und nachher vergleichen.
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';

const arg = (name, def) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : def;
};
const out = arg('--out', 'docs/werkstatt');
const bodies = arg('--body', 'mira,pip').split(',');
const layers = arg('--layer', 'color,height,slope').split(',');
const extra = arg('--query', '');
mkdirSync(out, { recursive: true });

const server = await createServer({ logLevel: 'error', server: { port: 0 } });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 760 } })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const figures = {};
  for (const body of bodies) {
    for (const layer of layers) {
      await page.goto(`${base}werkstatt.html?body=${body}&layer=${layer}&sheet${extra}`);
      await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 180000 });
      const file = `${out}/${body}-${layer}.jpg`;
      await page.screenshot({ path: file, type: 'jpeg', quality: 82 });
      console.log(file);
    }
    figures[body] = await page.evaluate(() => window.werkstatt.figures);
  }
  writeFileSync(`${out}/messwerte.json`, JSON.stringify(figures, null, 2) + '\n');
  console.log(JSON.stringify(figures, null, 2));
  if (errors.length) console.log('Fehler auf der Seite:\n  ' + errors.join('\n  '));
} finally {
  await browser.close();
  await server.close();
}
