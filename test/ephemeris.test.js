/* Checks our positions against NASA/JPL Horizons. Run with: npm test */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ORBITS, MOON_ORBITS, position, moonPosition, distance, elements, toDays } from '../js/ephemeris.js';

const ref = JSON.parse(readFileSync(new URL('./horizons.json', import.meta.url)));
const len = v => Math.hypot(v.x, v.y, v.z);
/* angle between two directions, in degrees */
function angle(p, q) { const c = Math.hypot(p.y * q.z - p.z * q.y, p.z * q.x - p.x * q.z, p.x * q.y - p.y * q.x); return Math.atan2(c, p.x * q.x + p.y * q.y + p.z * q.z) * 180 / Math.PI; }
const vec = r => ({ x: r[0], y: r[1], z: r[2] });

/* largest error allowed, in degrees seen from the sun, 1700-2200 */
const LIMIT = { Ceres: 1, Saturn: .4, Uranus: .4, Jupiter: .3, Pluto: .25, Halley: 1 };
for (const name of Object.keys(ORBITS)) test(name + ' matches Horizons', t => {
  let worst = 0, dr = 0;
  ref.bodies[name].forEach((r, k) => { const p = position(name, ref.days[k]), q = vec(r); worst = Math.max(worst, angle(p, q)); dr = Math.max(dr, Math.abs(len(p) / len(q) - 1)); });
  t.diagnostic(`worst ${worst.toFixed(3)} deg, distance ${(dr * 100).toFixed(2)}%`);
  assert.ok(worst < (LIMIT[name] ?? .15), `${worst} degrees off`);
});
for (const name of Object.keys(MOON_ORBITS)) test(name + ' matches Horizons', t => {
  const worst = Math.max(...ref.moons[name].map(r => angle(moonPosition(name, r[0]), vec(r.slice(1)))));
  t.diagnostic(`worst ${worst.toFixed(2)} deg`);
  assert.ok(worst < 3, `${worst} degrees off`);
});
test('Halley reaches perihelion on 28 July 2061', () => {
  const d = toDays(Date.UTC(2061, 6, 28, 19)), r = x => len(position('Halley', x));
  assert.ok(r(d) < r(d - 3) && r(d) < r(d + 3));
  assert.ok(Math.abs(r(d) - .587) < .01);
});
test('mean anomaly is always a usable angle', () => {
  for (const o of Object.values(ORBITS)) for (let d = -146000; d < 219000; d += 997) { const q = elements(o, d); assert.ok(q.M >= 0 && q.M < 7 && q.e >= 0 && q.e < 1); }
});
