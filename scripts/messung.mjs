// Leistungsmessung nach der Methode aus Oliversum (TECHNICAL_ARCHITECTURE, Abschnitt 10): baut das Spiel,
// startet es im Chrome (mit Fenster und echter Grafikkarte, ohne 60-Hz-Bremse) und misst auf Mira den
// Start, das Stehen an der Absturzstelle, einen Abstieg aus 20 km auf 200 m über Grund und einen Tiefflug.
// Das Ergebnis kommt nach messungen/<version>.json und wird mit der letzten früheren Messung verglichen.
//
//   npm run messung                              (oder: node scripts/messung.mjs [--query "&terrain=main"])
//
// --query hängt etwas an die Adresse, zum Beispiel "&terrain=main" (Gelände im Hauptfaden statt in
// Workern). Solche Messungen bekommen einen eigenen Dateinamen und werden nur mit ihresgleichen verglichen.
//
// Zahlen: Zeit pro Bild (Mittel, langsamste 5 %, längstes), Hänger (Bilder über 50 ms), wartende Kacheln.
// Sie hängen vom Rechner und seiner Wärme ab: nur Messungen vom selben Rechner vergleichen (der Name
// steht in der Datei), und bei kleinen Unterschieden im Wechsel mit dem alten Stand messen.
import { build, preview } from 'vite';
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { cpus, platform } from 'node:os';
import { execSync } from 'node:child_process';

const arg = (name, def) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : def;
};
const extra = arg('--query', '');
const version = JSON.parse(readFileSync('package.json', 'utf8')).version;
const slug = extra.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '');
const file = `${version}${slug ? '-' + slug : ''}`;
const commit = execSync('git rev-parse --short HEAD').toString().trim();
const dirty = execSync('git status --porcelain').toString().trim() !== '';

console.log('Baue …');
await build({ logLevel: 'error' });
const server = await preview({ logLevel: 'error', preview: { port: 0 } });
const url = server.resolvedUrls.local[0] + `?autostart${extra}`;
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--window-size=1470,920', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const result = {
  version, commit: commit + (dirty ? '+' : ''), date: new Date().toISOString(),
  machine: `${cpus()[0]?.model ?? '?'} · ${cpus().length} Kerne · ${platform()}`, query: extra,
};
try {
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 810 } })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const ready = () => page.waitForFunction(() => window.frontier?.ready, null, { timeout: 120000 });

  // der erste Start füllt den Cache des Browsers; gezählt werden die drei danach
  console.log('Start bis spielbereit, 1 + 3 Mal …');
  await page.goto(url);
  await ready();
  const loads = [];
  for (let i = 0; i < 3; i++) {
    await page.goto(url);
    await ready();
    loads.push(await page.evaluate(() => performance.now()));
  }
  loads.sort((a, b) => a - b);
  result.start = { median_s: +(loads[1] / 1000).toFixed(2), all_s: loads.map((x) => +(x / 1000).toFixed(2)) };
  console.log(`  ${result.start.median_s} s`);
  await page.waitForTimeout(3000);

  // ein Weg über Mira: f(t) → [Strecke in m von der Absturzstelle in Blickrichtung, Höhe über Grund];
  // die Seite setzt die Figur jedes Bild dorthin, blickt in Flugrichtung und zählt
  const fly = (seconds, path) => page.evaluate(([seconds, path]) => new Promise((done) => {
    const o = window.frontier, w = o.walker, b = o.body, p = b.planet;
    const V = w.pos.constructor;
    const up0 = w.pos.clone().normalize(), fwd0 = w.fwd.clone();
    const axis = new V().crossVectors(up0, fwd0).normalize();
    const f = new Function('t', 'return ' + path);
    const ground = (d) => p.radius + Math.max(b.ground.height(d), p.seaLevel ?? -1e9);
    const at = (t) => {
      const [dist, alt] = f(t);
      const d = up0.clone().applyAxisAngle(axis, dist / p.radius).normalize();
      return d.multiplyScalar(ground(d) + alt);
    };
    const frames = [], queue = [];
    const t0 = performance.now();
    let last = t0;
    const place = (t) => {
      const a = at(t), c = at(t + 0.05), u = a.clone().normalize();
      w.pos.copy(a);
      w.vel.set(0, 0, 0);
      const dir = c.sub(a);
      dir.addScaledVector(u, -dir.dot(u));
      if (dir.lengthSq() > 1e-6) w.fwd.copy(dir.normalize());
      w.pitch = 0;
      w.onGround = false;
    };
    const tick = (now) => {
      const t = (now - t0) / 1000;
      frames.push(now - last);
      last = now;
      queue.push([t, b.terrain.stats().queued]);
      if (t < seconds) {
        place(t);
        requestAnimationFrame(tick);
        return;
      }
      const tEnd = performance.now();
      const wait = () => {
        place(seconds);
        if (b.terrain.stats().queued === 0 || performance.now() - tEnd > 20000) done({ frames: frames.slice(1), queue, settle: (performance.now() - tEnd) / 1000 });
        else requestAnimationFrame(wait);
      };
      requestAnimationFrame(wait);
    };
    requestAnimationFrame(tick);
  }), [seconds, path]);
  const stats = (r) => {
    const f = [...r.frames].sort((a, b) => a - b), n = f.length;
    const q = (from, to) => Math.max(0, ...r.queue.filter(([t]) => t >= from && t < to).map(([, x]) => x));
    return {
      mittel_ms: +(f.reduce((a, b) => a + b, 0) / n).toFixed(1),
      p95_ms: +f[Math.floor(n * 0.95)].toFixed(1),
      laengstes_ms: +f[n - 1].toFixed(0),
      haenger_ueber_50ms: f.filter((x) => x > 50).length,
      kacheln_wartend_erste_s: q(0, 1),
      kacheln_wartend_danach_max: q(1, 1e9),
      fertig_nach_s: +r.settle.toFixed(1),
    };
  };
  console.log('Startplatz: 10 s stehen …');
  result.startplatz = stats(await fly(10, '[0, 0]'));
  console.log('Abstieg 20 km → 200 m über Grund in 20 s …');
  result.abstieg = stats(await fly(20, '[0, 200 + 19800 * Math.pow(1 - t / 20, 2)]'));
  console.log('Tiefflug 120 m über Grund, 150 m/s, 20 s …');
  result.tiefflug = stats(await fly(20, '[t * 150, 120]'));
  result.fehler = errors.slice(0, 5);
} finally {
  await browser.close();
  server.httpServer.close();
}

// speichern und mit der letzten früheren Messung mit derselben Adresse vergleichen; eine Messung unter
// Last bekommt von Hand "ausgelassen_beim_vergleich": true und einen "hinweis"
mkdirSync('messungen', { recursive: true });
const num = (v) => v.split('.').reduce((a, x) => a * 1000 + Number(x), 0);
const earlier = readdirSync('messungen').filter((n) => n.endsWith('.json'))
  .map((n) => JSON.parse(readFileSync(`messungen/${n}`, 'utf8')))
  .filter((m) => m.query === extra && num(m.version) < num(version) && !m.ausgelassen_beim_vergleich)
  .sort((a, b) => num(a.version) - num(b.version)).pop();
writeFileSync(`messungen/${file}.json`, JSON.stringify(result, null, 2) + '\n');

const row = (name, now, was) => {
  const d = was === undefined ? '' : ` (vorher ${was}${now > was ? ', mehr' : now < was ? ', weniger' : ''})`;
  console.log(`  ${name.padEnd(28)} ${String(now).padStart(7)}${d}`);
};
console.log(`\nMessung ${version}${extra ? ` mit ${extra}` : ''} (${result.commit}) auf ${result.machine}${earlier ? `, verglichen mit ${earlier.version}` : ''}`);
if (earlier?.hinweis) console.log(`  Hinweis zur früheren Messung: ${earlier.hinweis}`);
if (earlier && earlier.machine !== result.machine) console.log('  Achtung: die frühere Messung kam von einem anderen Rechner.');
row('Start bis spielbereit (s)', result.start.median_s, earlier?.start.median_s);
for (const [part, name] of [['startplatz', 'Startplatz'], ['abstieg', 'Abstieg'], ['tiefflug', 'Tiefflug']]) {
  console.log(` ${name}`);
  for (const [k, v] of Object.entries(result[part])) row(k, v, earlier?.[part]?.[k]);
}
if (result.fehler.length) console.log('\nFehler im Browser:\n  ' + result.fehler.join('\n  '));
console.log(`\nGespeichert: messungen/${file}.json`);
