// What is around the listener, for the sounds (audio/ambience.ts, audio/steps.ts): how near the sea is, how
// much forest and how much dry savanna, and which ground is under the feet. Read from the same moisture and
// biome fields as the colours and plants (render/biome.ts), a few times a second, and eased so nothing jumps.
import { Vector3 } from 'three';
import type { PlanetData } from '../data/types';
import type { Ground } from '../gen/height';
import { smooth } from '../gen/noise';
import type { Surface } from '../audio/steps';
import { classify, dryness, lushness, moisture } from '../render/biome';

const RINGS = [40, 120];
const SPOKES = 8;

export class Surroundings {
  /** 0..1, eased */
  coast = 0;
  lush = 0;
  dry = 0;
  private next = 0;
  private moist: ReturnType<typeof moisture>;
  private biome: ReturnType<typeof classify>;
  private t1 = new Vector3();
  private t2 = new Vector3();
  private d = new Vector3();
  private pa = new Vector3();
  private pb = new Vector3();
  private p0 = new Vector3();

  constructor(private p: PlanetData, readonly ground: Ground) {
    this.moist = moisture(p);
    this.biome = classify(p);
  }

  /** about every frame; dir: the listener's direction from the planet's centre */
  update(dir: Vector3, now: number, dt: number) {
    if (now >= this.next) {
      this.next = now + 0.3;
      this.sample(dir);
    }
    const k = 1 - Math.exp(-dt / 1.5);
    this.coast += (this.coastT - this.coast) * k;
    this.lush += (this.lushT - this.lush) * k;
    this.dry += (this.dryT - this.dry) * k;
  }

  private coastT = 0;
  private lushT = 0;
  private dryT = 0;

  private sample(dir: Vector3) {
    const p = this.p, R = p.radius, wet = p.seaLevel !== null, sea = p.seaLevel ?? 0;
    this.tangents(dir);
    // the sea: share of points under water on two rings, the near ring counting more
    let coast = 0, m = 0, n = 0;
    const here = this.ground.height(dir);
    if (wet && here < sea + 1) coast = 1;
    for (const r of RINGS) {
      let under = 0;
      for (let i = 0; i < SPOKES; i++) {
        const a = (i / SPOKES) * Math.PI * 2;
        this.d.copy(dir).addScaledVector(this.t1, (Math.cos(a) * r) / R).addScaledVector(this.t2, (Math.sin(a) * r) / R).normalize();
        const h = this.ground.height(this.d);
        if (wet && h < sea) under++;
        else {
          m += this.moist(this.d, h - sea);
          n++;
        }
      }
      coast += (under / SPOKES) * (r === RINGS[0] ? 1.6 : 0.8);
    }
    // a low shore counts as coast even where the water is just out of reach
    if (wet) coast += 0.5 * (1 - smooth(3, 25, here - sea));
    this.coastT = Math.min(1, coast);
    if (!wet || here >= sea) {
      m += 2 * this.moist(dir, here - sea);
      n += 2;
    }
    const mean = n ? m / n : 0.5;
    this.lushT = lushness(mean);
    this.dryT = dryness(mean);
  }

  /** the ground under the feet */
  surface(dir: Vector3): Surface {
    const p = this.p, R = p.radius, e = 3;
    this.tangents(dir);
    const h = this.ground.height(dir);
    this.p0.copy(dir).multiplyScalar(R + h);
    this.pa.copy(dir).addScaledVector(this.t1, e / R).normalize();
    this.pa.multiplyScalar(R + this.ground.height(this.pa)).sub(this.p0);
    this.pb.copy(dir).addScaledVector(this.t2, e / R).normalize();
    this.pb.multiplyScalar(R + this.ground.height(this.pb)).sub(this.p0);
    const slope = 1 - Math.abs(this.d.crossVectors(this.pa, this.pb).normalize().dot(dir));
    switch (this.biome(dir, h, slope)) {
      case 'strand':
      case 'meer':
        return 'sand';
      case 'fels':
        return 'rock';
      case 'schnee':
        return 'snow';
      default:
        return 'grass';
    }
  }

  private tangents(dir: Vector3) {
    this.t1.set(0, 1, 0);
    if (Math.abs(dir.y) > 0.9) this.t1.set(1, 0, 0);
    this.t1.cross(dir).normalize();
    this.t2.crossVectors(dir, this.t1);
  }
}
