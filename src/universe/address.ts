// Place addresses (GDD, section 14): #/v<generator>/<body>/<latitude>/<longitude>, added to the game's own address
// and shareable as a link without a server. Only the hash is written, so the game works under any path. Latitude is measured from the equator of the body's pole (+Y), longitude from +Z towards +X, both in
// degrees with three decimals. The address is derived from a direction, so the data stays direction vectors.
import { GENERATOR_VERSION } from '../gen/height';
import type { Dir } from '../gen/vec';

export interface Address {
  version: number;
  body: string;
  lat: number;
  lon: number;
}

const DEG = 180 / Math.PI;

/** the address of a direction on a body (a unit vector in the body's frame, or any vector pointing there) */
export function addressOf(body: string, d: Dir): string {
  const n = Math.hypot(d.x, d.y, d.z) || 1;
  const lat = Math.asin(Math.max(-1, Math.min(1, d.y / n))) * DEG;
  const lon = Math.atan2(d.x / n, d.z / n) * DEG;
  return `#/v${GENERATOR_VERSION}/${body}/${lat.toFixed(3)}/${lon.toFixed(3)}`;
}

/** the address as a parsed object, or null when the text is not one */
export function parseAddress(text: string): Address | null {
  const m = /^\/?#\/v(\d+)\/([a-z]+)\/(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/.exec(text);
  if (!m) return null;
  const lat = Number(m[3]), lon = Number(m[4]);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90) return null;
  return { version: Number(m[1]), body: m[2], lat, lon };
}

/** the unit direction of an address */
export function directionOf(a: Address): Dir {
  const la = (a.lat / DEG), lo = (a.lon / DEG);
  return { x: Math.cos(la) * Math.sin(lo), y: Math.sin(la), z: Math.cos(la) * Math.cos(lo) };
}
