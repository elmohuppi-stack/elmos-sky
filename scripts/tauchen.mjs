// Tauch-Test (Phase 5b, Miras Meer): geht an Land, dann ins Meer, schwimmt, taucht, sieht das Unterwasserbild
// und misst die Bildzeiten. Bildschirmfotos nach docs/tauchen/, Messwerte auf der Konsole (JSON).
//
//   node scripts/tauchen.mjs [--out docs/tauchen] [--breite 1280]
//
// Chrome mit Fenster, wie scripts/messung.mjs (ohne Fenster zeichnet es so langsam, dass sich die Figur kaum
// bewegt). Die Figur wird an Orte gesetzt, dann geht sie mit den Tasten los, so wie ein Spieler es täte. Die
// Bilder werden nicht mitgemessen: ein Foto hält die Schleife an.
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const arg = (name, def) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : def;
};
const out = arg('--out', 'docs/tauchen');
const width = +arg('--breite', '1280');
mkdirSync(out, { recursive: true });

const server = await createServer({ logLevel: 'error', server: { port: 0 } });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--window-size=1470,920', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const errors = [];
try {
  const page = await (await browser.newContext({ viewport: { width, height: Math.round(width * 0.625) } })).newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${base}?autostart`);
  await page.waitForFunction(() => window.frontier?.ready === true, null, { timeout: 180000 });

  // the figure stands r metres out at bearing a round the crash site, facing the point 'facing' metres out
  const place = (r, a, facing) => page.evaluate(([r, a, facing]) => {
    const f = window.frontier, w = f.walker, R = 5000;
    const up0 = w.pos.clone().normalize();
    const V = w.pos.constructor;
    const e1 = new V(0, 1, 0).cross(up0).normalize();
    const e2 = new V().crossVectors(up0, e1);
    const at = (rr, aa) => up0.clone().addScaledVector(e1, Math.cos(aa) * rr / R).addScaledVector(e2, Math.sin(aa) * rr / R).normalize();
    const p = at(r, a);
    w.pos.copy(p).multiplyScalar(R + f.mira.ground.height(p));
    const n = w.pos.clone().normalize();
    const dir = at(facing, a).sub(p);
    dir.addScaledVector(n, -dir.dot(n)).normalize();
    w.fwd.copy(dir);
    w.vel.set(0, 0, 0);
    w.onGround = true;
  }, [r, a, facing]);

  // frame gaps are recorded while a phase runs; the first frame after a pause is left out
  await page.evaluate(() => {
    window.__rec = [];
    window.__on = false;
    let last = performance.now();
    const tick = (t) => {
      if (window.__on) {
        if (window.__skip) window.__skip = false;
        else window.__rec.push([t - last, window.__phase]);
      }
      last = t;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const measure = (on, phase = '') => page.evaluate(([v, p]) => { window.__on = v; window.__skip = v; window.__phase = p; }, [on, phase]);
  const state = () => page.evaluate(() => {
    const f = window.frontier, w = f.walker;
    return { depthFeet: +(f.mira.planet.radius - w.pos.length()).toFixed(2), wet: w.wet, onGround: w.onGround, under: +f.under.toFixed(2) };
  });

  const log = [];
  const sea = Math.PI / 4;
  await place(280, sea, 500);
  // the air is not what is measured here: it is kept full, so the dive runs under water to its end (the air
  // itself is checked in the game and in systems/breath.test.ts)
  await page.evaluate(() => {
    window.__air = setInterval(() => { const b = window.frontier.breath; b.air = b.max; }, 100);
  });

  // 1. the shore, 280 m out towards the sea; walk in until the feet are 3 m under the surface
  await measure(true, 'am Ufer');
  let inWater = false;
  await page.keyboard.down('KeyW');
  for (let i = 0; i < 120; i++) {
    await page.waitForTimeout(250);
    const s = await state();
    if (s.wet && !inWater) { inWater = true; await measure(true, 'im Wasser'); }
    if (s.depthFeet > 3) break;
  }
  await page.keyboard.up('KeyW');
  await measure(false);
  log.push(['im Wasser, geht nach vorn', await state()]);
  await page.screenshot({ path: `${out}/1-schwimmen-ueber-wasser.jpg`, type: 'jpeg', quality: 82 });

  // 2. the school of fish on and off in turn while swimming on
  for (let k = 0; k < 4; k++) {
    const on = k % 2 === 0;
    await page.evaluate((v) => { window.frontier.fish.mesh.visible = v; }, on);
    await measure(true, on ? 'fische an' : 'fische aus');
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(2000);
    await page.keyboard.up('KeyW');
    await measure(false);
  }
  await page.evaluate(() => { window.frontier.fish.mesh.visible = true; });

  // 3. dive: forward and down (C), held for a few seconds
  await measure(true, 'tauchen');
  await page.keyboard.down('KeyW');
  await page.keyboard.down('KeyC');
  await page.waitForTimeout(4500);
  await page.keyboard.up('KeyC');
  await page.keyboard.up('KeyW');
  await measure(false);
  log.push(['getaucht', await state()]);
  await page.screenshot({ path: `${out}/2-tauchen-unter-wasser.jpg`, type: 'jpeg', quality: 82 });

  // 4. the same from the first person (V), with C held to stay under
  await page.keyboard.press('KeyV');
  await page.keyboard.down('KeyC');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}/3-unter-wasser-erste-person.jpg`, type: 'jpeg', quality: 82 });
  await page.keyboard.up('KeyC');

  // 5. let go: the diver floats up
  await page.waitForTimeout(6000);
  log.push(['aufgetaucht', await state()]);

  const rec = await page.evaluate(() => window.__rec);
  const gaps = rec.map(([ms]) => ms).sort((a, b) => a - b);
  const pct = (p) => gaps[Math.min(gaps.length - 1, Math.floor(gaps.length * p))].toFixed(1);
  const phases = ['am Ufer', 'im Wasser', 'fische an', 'fische aus', 'tauchen'];
  const perPhase = Object.fromEntries(phases.map((ph) => {
    const g = rec.filter(([, p]) => p === ph).map(([ms]) => ms);
    return [ph, { bilder: g.length, ueber50ms: g.filter((ms) => ms > 50).length, groesstes: g.length ? Math.max(...g).toFixed(0) : '-' }];
  }));
  const progs = await page.evaluate(() => (window.frontier?.newPrograms ?? []).map((p) => `${p.name} (${p.body}, ${p.alt} m)`));
  console.log(JSON.stringify({ log, bilder: gaps.length, median: pct(0.5), p95: pct(0.95), max: pct(1), je_Phase: perPhase, neueProgramme: progs }, null, 2));
  console.log('Fehler:', errors.length ? errors.slice(0, 5).join(' | ') : 'keine');
} finally {
  await browser.close();
  await server.close();
}
