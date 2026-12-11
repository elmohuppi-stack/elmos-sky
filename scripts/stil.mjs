// Bildschirmfotos aus dem Stil-Mockup (stil.html): jede Ansicht mit allen Stilen nebeneinander, bei Tag und
// am Abend. Kurzer Lauf ohne Fenster; die Seite zeichnet nur, wenn sich etwas ändert.
//
//   node scripts/stil.mjs [--out docs/stil] [--view absturz,stele] [--licht tag] [--stil alle] [--detail aus,an] [--breite 1440]
//
// Die Bilder werden JPEG (Qualität 82), damit sie klein genug für das Repository bleiben.
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const arg = (name, def) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : def;
};
const out = arg('--out', 'docs/stil');
const views = arg('--view', 'absturz,stele,weite,anflug').split(',');
const lights = arg('--licht', 'tag,abend').split(',');
const stile = arg('--stil', 'alle').split(',');
const details = arg('--detail', 'aus').split(',');
const width = +arg('--breite', '1440');
mkdirSync(out, { recursive: true });

const server = await createServer({ logLevel: 'error', server: { port: 0 } });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await (await browser.newContext({ viewport: { width, height: Math.round(width * 0.62) } })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${base}stil.html?view=${views[0]}&licht=${lights[0]}&stil=${stile[0]}`);
  for (const licht of lights) {
    for (const view of views) {
      for (const stil of stile) {
        for (const detail of details) {
          await page.evaluate(async ([v, s, l, d]) => {
            const w = window.stil;
            w.choose('licht', l);
            w.choose('stil', s);
            w.choose('detail', d);
            w.choose('view', v);
            await w.show();
          }, [view, stil, licht, detail]);
          await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 120000 });
          const file = `${out}/${view}-${licht}${stil === 'alle' ? '' : '-' + stil}${detail === 'an' ? '-detail' : ''}.jpg`;
          await page.screenshot({ path: file, type: 'jpeg', quality: 82 });
          console.log(file);
        }
      }
    }
  }
  if (errors.length) console.log('Fehler auf der Seite:\n  ' + errors.join('\n  '));
} finally {
  await browser.close();
  await server.close();
}
