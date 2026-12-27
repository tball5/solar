/* Which way each world is facing on a given day: its north pole, and where 0 degrees of longitude points.
   From the IAU's report on rotational elements (WGCCRE). W is how far the world has turned, east positive. */
import { sky } from './places.js';
import { MOON_ORBITS, moonPosition } from './ephemeris.js';
import { world } from './worlds.js';

const RAD = Math.PI / 180, sin = v => Math.sin(v * RAD), cos = v => Math.cos(v * RAD);
/* pole RA and Dec, their change per century, then W on 1 January 2000 at noon and its change per day */
const POLES = {
  Mercury: [281.0103, 61.4155, -.0328, -.0049, 329.5988, 6.1385108], Venus: [272.76, 67.16, 0, 0, 160.2, -1.4813688], Earth: [0, 90, -.641, -.557, 190.147, 360.9856235],
  Mars: [317.68143, 52.8865, -.1061, -.0609, 176.63, 350.89198226], Jupiter: [268.056595, 64.495303, -.006499, .002413, 284.95, 870.536], Saturn: [40.589, 83.537, -.036, -.004, 38.9, 810.7939024],
  Uranus: [257.311, -15.175, 0, 0, 203.81, -501.1600928], Neptune: [299.36, 43.46, 0, 0, 249.978, 541.1397757],
  Ceres: [291.418, 66.764, 0, 0, 170.65, 952.1532], Pluto: [132.993, -6.163, 0, 0, 302.695, 56.3625225]
};
function moon(d) { /* it nods and rocks as it goes round */
  const T = d / 36525, a = 125.045 - .0529921 * d, b = 250.089 - .1059842 * d, c = 260.008 + 13.0120009 * d, e = 176.625 + 13.3407154 * d, f = 357.529 + .9856003 * d;
  return [269.9949 + .0031 * T - 3.8787 * sin(a) - .1204 * sin(b) + .07 * sin(c) - .0172 * sin(e), 66.5392 + .013 * T + 1.5419 * cos(a) + .0239 * cos(b) - .0278 * cos(c) + .0068 * cos(e),
    38.3213 + 13.17635815 * d + 3.561 * sin(a) + .1208 * sin(b) - .0642 * sin(c) + .0158 * sin(e) + .0252 * sin(f)];
}
const cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x }), unit = v => mix(v, 1 / Math.hypot(v.x, v.y, v.z), v, 0), flip = v => ({ x: v.x, y: -v.y, z: v.z });
/* every other moon keeps longitude 0 toward its planet and stands upright on its orbit */
function locked(name, d) {
  const p = moonPosition(name, d), q = moonPosition(name, d + 2 / MOON_ORBITS[name].n), pole = unit(cross(p, q)), prime = unit(mix(p, -1, p, 0));
  return { pole: flip(pole), prime: flip(prime), east: flip(cross(pole, prime)) };
}
/* nobody has measured which way the others lean, so they stand upright and turn at their real speed */
function upright(p, d) { const a = d * 24 / world(p).h % 1 * 360, c = cos(a), s = sin(a); return { pole: { x: 0, y: 0, z: 1 }, prime: { x: c, y: -s, z: 0 }, east: { x: -s, y: -c, z: 0 } }; }
/* -> unit vectors in world axes: pole, prime (longitude 0) and east (longitude 90 east) */
export function facing(name, d) {
  let ra, dec, w; const p = POLES[name];
  if (name === 'Moon') [ra, dec, w] = moon(d); else if (p) { const T = d / 36525; ra = p[0] + p[2] * T; dec = p[1] + p[3] * T; w = p[4] + p[5] * d; }
  else return MOON_ORBITS[name] ? locked(name, d) : upright({ n: name }, d);
  if (name === 'Neptune') { const n = 357.85 + 52.316 * d / 36525; ra += .7 * sin(n); dec -= .51 * cos(n); w -= .48 * sin(n); }
  /* q: where the equator climbs through the sky's own equator; r: a quarter turn east of that */
  const q = sky(ra + 90, 0), r = dec >= 0 ? sky(ra + 180, 90 - dec) : sky(ra, 90 + dec), pole = sky(ra, dec), c = cos(w % 360), s = sin(w % 360);
  return { pole, prime: mix(q, c, r, s), east: mix(r, c, q, -s) };
}
const mix = (a, k, b, l) => ({ x: a.x * k + b.x * l, y: a.y * k + b.y * l, z: a.z * k + b.z * l });
/* the longitude (east) and latitude that has v straight overhead */
export function overhead(f, v) {
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z; return { lon: (Math.atan2(dot(v, f.east), dot(v, f.prime)) / RAD + 360) % 360, lat: Math.asin(dot(v, f.pole) / Math.hypot(v.x, v.y, v.z)) / RAD };
}
