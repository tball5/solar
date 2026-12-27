import test from 'node:test';
import assert from 'node:assert/strict';
import { clock } from '../js/clock.js';
import { toDays } from '../js/ephemeris.js';
import { PLACES, STARS, GALAXY, SATURN_POLE, byId } from '../js/places.js';

const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z, len = a => Math.hypot(a.x, a.y, a.z);
/* world axes back to ecliptic longitude and latitude */
const ecl = v => [(Math.atan2(-v.y, v.x) * 180 / Math.PI + 360) % 360, Math.asin(v.z / len(v)) * 180 / Math.PI];
const near = (v, lon, lat, t = .3) => { const [a, b] = ecl(v); assert.ok(Math.abs(a - lon) < t && Math.abs(b - lat) < t, `${a.toFixed(2)}, ${b.toFixed(2)}`); };

test('every place has its own id and a full card', () => {
  assert.equal(new Set(PLACES.map(p => p.id)).size, PLACES.length);
  for (const p of PLACES) { assert.ok(p.id && p.kind && p.tag && p.desc && p.f.length, p.n); assert.equal(byId(p.id), p); }
});
test('links made before search existed still name the same bodies', () => { for (const n of ['Sun', 'Mercury', 'Earth', 'Pluto', 'Eris', 'Halley']) assert.equal(byId(n.toLowerCase()).n, n); });
/* published ecliptic coordinates, J2000 */
test('stars are in their real directions', () => {
  const at = n => STARS.find(s => s.n === n).at;
  near(at('Sirius'), 104.08, -39.61); near(at('Alpha Centauri'), 239.45, -42.6); near(at('Epsilon Eridani'), 48.2, -27.7);
});
test('the Milky Way lies at its real angle', () => {
  near(GALAXY.u, 266.85, -5.6); near(GALAXY.up, 180.02, 29.81);
  for (const [a, b] of [[GALAXY.u, GALAXY.v], [GALAXY.u, GALAXY.up], [GALAXY.v, GALAXY.up]]) assert.ok(Math.abs(dot(a, b)) < 1e-3);
  near(GALAXY.v, 347.3, 59.6, 1); /* the way the sun is moving, toward Cygnus */
});
test('Saturn is tipped 28 degrees to the plane of the planets', () => assert.ok(Math.abs(ecl(SATURN_POLE)[1] - 61.95) < .3));
test('a star\u2019s light left in a year that fits the date on the map', () => {
  const f = byId('sirius').f.find(([k]) => k.startsWith('Its light'))[1], at = (y, m) => { clock.d = toDays(Date.UTC(y, m, 1)); return f(); };
  assert.equal(at(1700, 5), '1691'); assert.equal(at(2026, 11), '2018'); assert.equal(at(2400, 0), '2391');
});
