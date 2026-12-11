// Prüft das Klang-Mockup (klang.html): rendert jede Variante ohne Lautsprecher (OfflineAudioContext) und gibt
// Lautheit (RMS) und Spitze aus, damit die Varianten gleich laut sind. Dazu ein Bildschirmfoto der Seite.
//
//   node scripts/klang.mjs [--foto docs/klang/klang.jpg] [--nur 'ship C']
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const arg = (name, def) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : def;
};
const foto = arg('--foto', 'docs/klang/klang.jpg');

const nur = arg('--nur', '');
const specs = [];
for (const style of ['A', 'B'])
  for (const [place, hour] of [['wiese', 9], ['wald', 9], ['savanne', 13], ['kueste', 9], ['gipfel', 9], ['wiese', 23], ['wald', 23]])
    specs.push({ what: 'amb', style, place, hour });
specs.push({ what: 'amb', style: 'A', place: 'wald', hour: 9, inShip: true });
for (const style of ['heute', 'A', 'B'])
  for (const surface of ['grass', 'sand', 'rock', 'snow', 'suit']) specs.push({ what: 'step', style, surface, seconds: 4 });
for (const style of ['A', 'B', 'C'])
  for (const [thrust, hover] of [[0.3, true], [0.9, true], [0.6, false]]) specs.push({ what: 'ship', style, thrust, hover, seconds: 4 });

const chosen = nur ? specs.filter((s) => `${s.what} ${s.style}`.startsWith(nur)) : specs;

const server = await createServer({ logLevel: 'error', server: { port: 0 } });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await (await browser.newContext({ viewport: { width: 1400, height: 760 } })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${server.resolvedUrls.local[0]}klang.html`);
  await page.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 30000 });
  for (const s of chosen) {
    const r = await page.evaluate((spec) => window.klang.measure(spec), s);
    const name = [s.what, s.style, s.place ?? s.surface ?? '', s.hour != null ? `${s.hour}h` : '', s.thrust != null ? `${s.thrust}${s.hover ? ' schweben' : ' fliegen'}` : '', s.inShip ? 'im Schiff' : '']
      .filter(Boolean).join(' ');
    console.log(`${name.padEnd(34)} rms ${r.rms.toFixed(4)}  spitze ${r.peak.toFixed(3)} bei ${r.peakAt.toFixed(2)} s${r.nan ? `  NaN ${r.nan}` : ''}`);
  }
  if (foto) {
    mkdirSync(dirname(foto), { recursive: true });
    await page.screenshot({ path: foto, type: 'jpeg', quality: 85 });
    console.log(foto);
  }
  if (errors.length) console.log('Fehler auf der Seite:\n  ' + errors.join('\n  '));
} finally {
  await browser.close();
  await server.close();
}
