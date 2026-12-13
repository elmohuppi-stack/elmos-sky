// Leistungsmessung nach der Methode aus Oliversum (TECHNICAL_ARCHITECTURE, Abschnitt 10): baut das Spiel,
// startet es im Chrome (mit Fenster und echter Grafikkarte, ohne 60-Hz-Bremse) und misst auf Mira den
// Start, das Stehen an der Absturzstelle, einen Abstieg aus 20 km auf 200 m über Grund und einen Tiefflug
// (die Figur wird dabei auf einer festen Bahn versetzt), dann vier Strecken mit dem Schiff und dem echten
// Flugmodell: Start und Steigflug, Sturzflug, Tiefflug mit Kurve, Landeautomatik bis zum Aufsetzen.
// Zuletzt die Abnahme von Phase 2 in drei Abschnitten: von Mira ins All und mit dem Pulsantrieb nach Pip,
// dort landen; zu Fuß auf Pip und einmal um ihn herum; zurück nach Mira und landen.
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
/** --nur abnahme: only the acceptance route of phase 2 (own file name, compared only with its kind) */
const only = arg('--nur', '');
/** --schonend: Chrome mit seiner 60-Hz-Bremse (weniger Last, der Lüfter bleibt ruhig); taugt, um Hänger und
 * neu gebaute Programme zu finden, nicht für die Zeit pro Bild. Eigener Dateiname, verglichen nur mit seinesgleichen */
const gentle = process.argv.includes('--schonend');
const version = JSON.parse(readFileSync('package.json', 'utf8')).version;
const tag = extra + (only ? ` --nur ${only}` : '') + (gentle ? ' --schonend' : '');
const slug = tag.replace(/--/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '');
const file = `${version}${slug ? '-' + slug : ''}`;
const commit = execSync('git rev-parse --short HEAD').toString().trim();
const dirty = execSync('git status --porcelain').toString().trim() !== '';

console.log('Baue …');
await build({ logLevel: 'error' });
const server = await preview({ logLevel: 'error', preview: { port: 0 } });
const url = server.resolvedUrls.local[0] + `?autostart${extra}`;
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--window-size=1470,920', ...(gentle ? [] : ['--disable-gpu-vsync', '--disable-frame-rate-limit'])] });
const result = {
  version, commit: commit + (dirty ? '+' : ''), date: new Date().toISOString(),
  machine: `${cpus()[0]?.model ?? '?'} · ${cpus().length} Kerne · ${platform()}`, query: tag,
};
try {
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 810 } })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('crash', () => console.log('  Die Seite ist abgestürzt.'));
  page.on('close', () => console.log('  Die Seite wurde geschlossen.'));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  // Programme, die das Spiel nach dem Vorbauen (warmUp) noch bauen musste; vor jedem Neuladen eingesammelt
  const programs = [];
  const takePrograms = async () => {
    for (const p of await page.evaluate(() => window.frontier?.newPrograms ?? []).catch(() => [])) programs.push(p);
  };
  const ready = () => page.waitForFunction(() => window.frontier?.ready, null, { timeout: 120000 });

  // der erste Start füllt den Cache des Browsers; gezählt werden die drei danach
  if (!only) {
  console.log('Start bis spielbereit, 1 + 3 Mal …');
  await page.goto(url);
  await ready();
  const loads = [];
  for (let i = 0; i < 3; i++) {
    await takePrograms();
    await page.goto(url);
    await ready();
    loads.push(await page.evaluate(() => performance.now()));
  }
  loads.sort((a, b) => a - b);
  result.start = { median_s: +(loads[1] / 1000).toFixed(2), all_s: loads.map((x) => +(x / 1000).toFixed(2)) };
  console.log(`  ${result.start.median_s} s`);
  await page.waitForTimeout(3000);
  }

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
  const longFrames = (frames) => {
    let t = 0;
    const out = [];
    for (const ms of frames) {
      t += ms;
      if (ms > 30 && out.length < 5) out.push(`${(t / 1000).toFixed(1)} s: ${Math.round(ms)} ms`);
    }
    return out.join(', ') || '–';
  };
  const stats = (r) => {
    const f = [...r.frames].sort((a, b) => a - b), n = f.length;
    // (reduce, not a spread: a long route has more frames than a call may take arguments)
    const q = (from, to) => r.queue.reduce((m, [t, x]) => (t >= from && t < to && x > m ? x : m), 0);
    return {
      mittel_ms: +(f.reduce((a, b) => a + b, 0) / n).toFixed(1),
      p95_ms: +f[Math.floor(n * 0.95)].toFixed(1),
      laengstes_ms: +f[n - 1].toFixed(0),
      haenger_ueber_50ms: f.filter((x) => x > 50).length,
      // wann in der Strecke Bilder über 30 ms kamen (Sekunde und Dauer), höchstens fünf: zum Wiederfinden
      lange_bilder: longFrames(r.frames),
      kacheln_wartend_erste_s: q(0, 1),
      kacheln_wartend_danach_max: q(1, 1e9),
      fertig_nach_s: +r.settle.toFixed(1),
    };
  };
  if (!only) {
  console.log('Startplatz: 10 s stehen …');
  result.startplatz = stats(await fly(10, '[0, 0]'));
  console.log('Abstieg 20 km → 200 m über Grund in 20 s …');
  result.abstieg = stats(await fly(20, '[0, 200 + 19800 * Math.pow(1 - t / 20, 2)]'));
  console.log('Tiefflug 120 m über Grund, 150 m/s, 20 s …');
  result.tiefflug = stats(await fly(20, '[t * 150, 120]'));
  }

  // mit dem Schiff und dem echten Flugmodell: die Seite neu, im Schiff an der Absturzstelle; ein Pilot im
  // Browser (frontier.drive) gibt jedes Bild die Eingaben, die Folgekamera bleibt dabei
  await takePrograms();
  await page.goto(url + '&ship');
  await ready();
  await page.waitForTimeout(3000);
  const shipRoute = (name, seconds, until = false) => page.evaluate(([name, seconds, until]) => new Promise((done) => {
    const o = window.frontier, b = o.body, p = b.planet, s = o.ship, V = s.pos.constructor;
    const surface = (d) => p.radius + Math.max(b.ground.height(d), p.seaLevel ?? -1e9);
    const tmp = new V();
    /** height of the gear over the ground or sea, m, and the climb rate */
    const alt = () => s.pos.length() - surface(tmp.copy(s.pos).normalize());
    const climb = () => s.vel.dot(tmp.copy(s.pos).normalize());
    /** pitch to follow the ground at want m: looks at the ground up to four seconds ahead */
    const follow = (want) => {
      let ground = surface(tmp.copy(s.pos).normalize());
      for (const t of [1, 2, 3, 4]) ground = Math.max(ground, surface(tmp.copy(s.pos).addScaledVector(s.vel, t).normalize()));
      const ahead = s.pos.length() - ground + climb() * 1.5;
      return Math.min(0.45, Math.max(-0.5, (want - ahead) / Math.max(60, s.vel.length() * 2)));
    };
    const toSpeed = (v) => (s.throttle * 150 < v - 3 ? 1 : s.throttle * 150 > v + 3 ? -1 : 0);
    let pressed = 0, lastPress = -1, t = 0;
    const pilots = {
      // abheben (G), auf 40 m steigen, dann Vollschub mit der Nase 0,3 rad über dem Horizont
      start: (inp) => {
        if (s.mode === 'landed') inp.land = true;
        else if (s.mode === 'hover' && alt() < 40) inp.lift = 1;
        else {
          inp.throttle = 1;
          inp.pitch = 0.3 - s.aimPitch;
        }
      },
      // mit Boost hinunter auf 150 m über Grund, dann dem Gelände nach
      sturzflug: (inp) => {
        inp.throttle = 1;
        inp.boost = true;
        inp.pitch = (alt() + climb() * 3 > 600 ? -0.5 : follow(150)) - s.aimPitch;
      },
      // 150 m/s, 120 m über Grund, ab der Hälfte eine Kurve nach rechts (0,2 rad/s)
      tiefflug: (inp, dt) => {
        inp.throttle = toSpeed(150);
        inp.pitch = follow(120) - s.aimPitch;
        if (t > seconds / 2) inp.yaw = 0.2 * dt;
      },
      // L, dann nichts mehr: die Automatik sucht, fliegt hin und landet
      landung: (inp) => {
        if (!s.auto && s.mode !== 'landed' && pressed < 3 && t - lastPress > 0.5) {
          inp.autoLand = true;
          pressed++;
          lastPress = t;
        }
      },
    };
    const pilot = pilots[name];
    o.drive = (_ship, inp, dt) => pilot(inp, dt);
    const frames = [], queue = [];
    const t0 = performance.now();
    let last = t0;
    const finish = (settle) => {
      o.drive = null;
      done({ frames: frames.slice(1), queue, settle, dauer: t, zustand: s.mode, hoehe: alt(), tempo: s.vel.length() });
    };
    const tick = (now) => {
      t = (now - t0) / 1000;
      frames.push(now - last);
      last = now;
      queue.push([t, b.terrain.stats().queued]);
      const over = until ? s.mode === 'landed' || s.mode === 'wrecked' || t >= seconds : t >= seconds;
      if (!over) {
        requestAnimationFrame(tick);
        return;
      }
      const tEnd = performance.now();
      const wait = () => {
        if (b.terrain.stats().queued === 0 || performance.now() - tEnd > 20000) finish((performance.now() - tEnd) / 1000);
        else requestAnimationFrame(wait);
      };
      requestAnimationFrame(wait);
    };
    requestAnimationFrame(tick);
  }), [name, seconds, until]);
  const shipStats = (r) => ({
    ...stats(r),
    dauer_s: +r.dauer.toFixed(1),
    zustand: r.zustand,
    hoehe_ueber_grund_m: Math.round(r.hoehe),
    tempo_ms: Math.round(r.tempo),
  });
  if (!only) {
  console.log('Schiff: Start und Steigflug, 25 s …');
  result.schiff_start = shipStats(await shipRoute('start', 25));
  console.log('Schiff: Sturzflug mit Boost auf 150 m über Grund, 25 s …');
  result.schiff_sturzflug = shipStats(await shipRoute('sturzflug', 25));
  console.log('Schiff: Tiefflug 150 m/s, 120 m über Grund, mit Kurve, 20 s …');
  result.schiff_tiefflug = shipStats(await shipRoute('tiefflug', 20));
  console.log('Schiff: Landeautomatik bis zum Aufsetzen, höchstens 90 s …');
  result.schiff_landung = shipStats(await shipRoute('landung', 90, true));
  }

  // ---------- Abnahme Phase 2: Mira → Pip → Mira (ein Pilot im Browser, das echte Flugmodell) ----------
  await takePrograms();
  await page.goto(url + '&ship');
  await ready();
  await page.waitForTimeout(3000);
  /** zählt Bilder, bis until (Ausdruck mit o und t) gilt oder seconds um sind; pilot: Quelltext einer
   * Funktion (o, V) => (ship, input, dt) => …, die vor jedem Physikschritt steuert */
  const record = (seconds, until, pilot = null) => page.evaluate(([seconds, until, pilot]) => new Promise((done) => {
    const o = window.frontier, V = o.ship.pos.constructor;
    const stop = new Function('o', 't', 'return ' + until);
    o.drive = pilot ? new Function('return ' + pilot)()(o, V) : null;
    const frames = [], queue = [], trace = [];
    const t0 = performance.now();
    let last = t0, t = 0, nextTrace = 0, lastSaid = document.getElementById('toast')?.textContent ?? '';
    const tick = (now) => {
      t = (now - t0) / 1000;
      frames.push(now - last);
      last = now;
      queue.push([t, o.body.terrain.stats().queued]);
      const said = document.getElementById('toast')?.textContent ?? '';
      if (said !== lastSaid) trace.push(`${t.toFixed(1)} s »${(lastSaid = said)}«`);
      if (t >= nextTrace) {
        const s = o.ship;
        trace.push(`${t.toFixed(0)} s ${o.pilotPhase ?? ''} ${o.body.planet.id} ${s.mode} ${Math.round(s.pos.length() - o.body.planet.radius)} m ${Math.round(s.vel.length())} m/s${s.pulse ? ' Puls' : ''} bis Pip ${Math.round(o.centre('pip').distanceTo(s.pos))} m, Mira ${Math.round(o.centre('mira').distanceTo(s.pos))} m, Heap ${Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6)} MB`);
        nextTrace = t + 2;
      }
      if (!stop(o, t) && t < seconds) {
        requestAnimationFrame(tick);
        return;
      }
      o.drive = null;
      const s = o.ship, b = o.body, up = s.pos.clone().normalize();
      done({ trace, frames: frames.slice(1), queue, settle: 0, dauer: t, zustand: `${s.mode} auf ${b.planet.name}`,
        hoehe: s.pos.length() - b.planet.radius - Math.max(b.ground.height(up), b.planet.seaLevel ?? -1e9), tempo: s.vel.length() });
    };
    requestAnimationFrame(tick);
  }), [seconds, until, pilot]);
  /** hin oder zurück: abheben, steigen bis ins All, die Nase auf das Ziel, Pulsantrieb, dann die Landeautomatik */
  const travel = (o, V) => {
    const goal = o.body.planet.id === 'pip' ? 'mira' : 'pip';
    let phase = 'start', t = 0, lastL = -9, presses = 0;
    return (s, inp, dt) => {
      t += dt;
      o.pilotPhase = phase;
      const b = o.body, up = s.pos.clone().normalize();
      const alt = s.pos.length() - b.planet.radius - Math.max(b.ground.height(up), b.planet.seaLevel ?? -1e9);
      if (phase === 'start') {
        if (s.mode === 'landed') inp.land = true;
        else if (s.mode === 'hover' && alt < 40) inp.lift = 1;
        else if (s.mode === 'space') phase = 'aim';
        else {
          inp.throttle = 1;
          inp.boost = s.mode === 'flight';
          inp.pitch = 0.9 - s.aimPitch;
        }
        return;
      }
      if (phase === 'aim' || phase === 'pulse') {
        // die Nase zum Ziel: Gieren und Nicken in den Achsen des Schiffs
        const l = o.centre(goal).sub(s.pos).normalize().applyQuaternion(s.q.clone().invert());
        const yaw = Math.atan2(-l.x, l.z), pitch = Math.atan2(l.y, Math.hypot(l.x, l.z));
        if (phase === 'aim') {
          inp.yaw = Math.max(-1, Math.min(1, yaw)) * 3 * dt;
          inp.pitch = Math.max(-1, Math.min(1, pitch)) * 3 * dt;
          inp.brake = true;
          if (Math.acos(Math.min(1, l.z)) < 0.06) phase = 'pulse';
          return;
        }
        inp.boost = true;
        if (s.pulse) phase = 'pulsing';
        return;
      }
      if (phase === 'pulsing') {
        inp.boost = true;
        if (!s.pulse) phase = 'land';
        return;
      }
      if (!s.auto && s.mode !== 'landed' && t - lastL > 2 && presses < 4) {
        inp.autoLand = true;
        lastL = t;
        presses++;
      }
    };
  };
  console.log('Abnahme: nach Pip (Start, Steigflug, Pulsantrieb, Landeautomatik), höchstens 240 s …');
  const hin = await record(240, "o.ship.mode === 'wrecked' || (o.ship.mode === 'landed' && o.body.planet.id === 'pip')", travel.toString());
  console.log('  ' + hin.trace.join('\n  '));
  result.pip_hin = shipStats(hin);
  console.log(`  ${result.pip_hin.dauer_s} s, ${result.pip_hin.zustand}, längstes Bild ${result.pip_hin.laengstes_ms} ms`);
  // aussteigen, 15 s rennen, dann einmal um Pip (die Figur wird auf einem Großkreis versetzt, 30 s)
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => !window.frontier.inShip, null, { timeout: 30000 }).catch(() => undefined);
  await page.waitForTimeout(2500);
  console.log('Abnahme: auf Pip rennen (15 s) und einmal herum (30 s) …');
  const walking = record(15, 'false');
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyW');
  const run = await walking;
  await page.keyboard.up('KeyW');
  await page.keyboard.up('ShiftLeft');
  const lap = await page.evaluate(() => new Promise((done) => {
    const o = window.frontier, w = o.walker, b = o.body, p = b.planet, V = w.pos.constructor;
    const up0 = w.pos.clone().normalize(), axis = new V().crossVectors(up0, w.fwd).normalize();
    const frames = [], queue = [];
    const t0 = performance.now();
    let last = t0;
    const tick = (now) => {
      const t = (now - t0) / 1000;
      frames.push(now - last);
      last = now;
      queue.push([t, b.terrain.stats().queued]);
      const d = up0.clone().applyAxisAngle(axis, Math.min(1, t / 30) * Math.PI * 2);
      w.pos.copy(d).multiplyScalar(p.radius + b.ground.height(d) + 2);
      w.vel.set(0, 0, 0);
      w.fwd.crossVectors(d, axis).negate().normalize();
      w.onGround = false;
      if (t < 30) requestAnimationFrame(tick);
      else done({ frames: frames.slice(1), queue, settle: 0 });
    };
    requestAnimationFrame(tick);
  }));
  result.pip_laufen = stats({ frames: [...run.frames, ...lap.frames], queue: [...run.queue, ...lap.queue.map(([t, x]) => [t + 15, x])], settle: 0 });
  // zurück ans Schiff und einsteigen
  await page.evaluate(() => {
    const o = window.frontier, w = o.walker, s = o.ship, b = o.body;
    const up = s.pos.clone().normalize(), side = new up.constructor(1, 0, 0).applyQuaternion(s.q);
    const d = s.pos.clone().addScaledVector(side, 6).normalize();
    w.pos.copy(d).multiplyScalar(b.planet.radius + b.ground.height(d) + 0.05);
    w.vel.set(0, 0, 0);
    w.onGround = true;
  });
  await page.waitForTimeout(1000);
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.frontier.inShip, null, { timeout: 30000 }).catch(() => undefined);
  await page.waitForTimeout(1500);
  console.log(`Abnahme: zurück nach Mira (Start, Pulsantrieb, Landeautomatik), höchstens 300 s; im Schiff: ${await page.evaluate(() => window.frontier.inShip)} …`);
  const back = await record(300, "o.ship.mode === 'wrecked' || (o.ship.mode === 'landed' && o.body.planet.id === 'mira')", travel.toString());
  console.log('  ' + back.trace.join('\n  '));
  result.pip_zurueck = shipStats(back);
  // Tauchen (Phase 5b, Messstrecke unter Wasser): aus dem gelandeten Schiff aussteigen, vom Ufer aus 280 m ins Meer
  // schwimmen, dann vorwärts und in die Tiefe (C), zwölf Sekunden lang. Gemessen wird die Zeit pro Bild unter Wasser.
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => !window.frontier.inShip, null, { timeout: 30000 }).catch(() => undefined);
  await page.waitForTimeout(1000);
  await page.evaluate(([r, a, facing]) => {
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
  }, [280, Math.PI / 4, 500]);
  await page.waitForTimeout(500);
  await page.keyboard.down('KeyW');
  await page.waitForFunction(() => window.frontier.walker.wet, null, { timeout: 60000 }).catch(() => undefined);
  await page.keyboard.down('KeyC');
  // the air is kept full, so the twelve seconds stay under water (the air itself: systems/breath.test.ts)
  await page.evaluate(() => { window.__air = setInterval(() => { const b = window.frontier.breath; b.air = b.max; }, 100); });
  const dive = await page.evaluate(() => new Promise((done) => {
    const o = window.frontier, b = o.body;
    const frames = [], queue = [];
    const t0 = performance.now();
    let last = t0;
    const tick = (now) => {
      const t = (now - t0) / 1000;
      frames.push(now - last);
      last = now;
      queue.push([t, b.terrain.stats().queued]);
      if (t < 12) requestAnimationFrame(tick);
      else done({ frames: frames.slice(1), queue, settle: 0 });
    };
    requestAnimationFrame(tick);
  }));
  await page.keyboard.up('KeyC');
  await page.keyboard.up('KeyW');
  result.tauchen = stats(dive);
  result.tauchen_tiefe_m = await page.evaluate(() => +(window.frontier.mira.planet.radius + window.frontier.mira.planet.seaLevel - window.frontier.walker.pos.length()).toFixed(1));
  await takePrograms();
  result.neue_programme = programs.map((p) => `${p.name} (${p.body}, ${p.alt} m, ${p.t} s)`);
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
  .filter((m) => m.query === result.query && num(m.version) < num(version) && !m.ausgelassen_beim_vergleich)
  .sort((a, b) => num(a.version) - num(b.version)).pop();
writeFileSync(`messungen/${file}.json`, JSON.stringify(result, null, 2) + '\n');

const row = (name, now, was) => {
  const more = typeof now === 'number' && now > was, less = typeof now === 'number' && now < was;
  const d = was === undefined ? '' : ` (vorher ${was}${more ? ', mehr' : less ? ', weniger' : ''})`;
  console.log(`  ${name.padEnd(28)} ${String(now).padStart(7)}${d}`);
};
console.log(`\nMessung ${version}${extra ? ` mit ${extra}` : ''} (${result.commit}) auf ${result.machine}${earlier ? `, verglichen mit ${earlier.version}` : ''}`);
if (earlier?.hinweis) console.log(`  Hinweis zur früheren Messung: ${earlier.hinweis}`);
if (earlier && earlier.machine !== result.machine) console.log('  Achtung: die frühere Messung kam von einem anderen Rechner.');
if (result.start) row('Start bis spielbereit (s)', result.start.median_s, earlier?.start?.median_s);
const PARTS = [['startplatz', 'Startplatz'], ['abstieg', 'Abstieg'], ['tiefflug', 'Tiefflug'],
  ['schiff_start', 'Schiff: Start und Steigflug'], ['schiff_sturzflug', 'Schiff: Sturzflug'],
  ['schiff_tiefflug', 'Schiff: Tiefflug mit Kurve'], ['schiff_landung', 'Schiff: Landeautomatik'],
  ['pip_hin', 'Abnahme: nach Pip'], ['pip_laufen', 'Abnahme: auf Pip zu Fuß'], ['pip_zurueck', 'Abnahme: zurück nach Mira'],
  ['tauchen', 'Tauchen: 12 s unter Wasser']];
for (const [part, name] of PARTS) {
  if (!result[part]) continue;
  console.log(` ${name}`);
  for (const [k, v] of Object.entries(result[part])) row(k, v, earlier?.[part]?.[k]);
}
if (result.neue_programme?.length) console.log('\nNach dem Start neu gebaute Programme (fehlen im Vorbauen):\n  ' + result.neue_programme.join('\n  '));
if (result.fehler.length) console.log('\nFehler im Browser:\n  ' + result.fehler.join('\n  '));
console.log(`\nGespeichert: messungen/${file}.json`);
