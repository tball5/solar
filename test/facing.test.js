/* Which side of each planet the sun lights, against NASA/JPL Horizons. Each row of facing.json is a day (from J2000, less the
   time light takes to reach us), then the east longitude and latitude with the sun overhead; the moon's also has the earth's.
   Ours point moons exactly at their planet; real ones rock a few degrees either way, so those are allowed more. */
const ROOM = { Ceres: 2, Charon: 2, Europa: 2, Miranda: 2, Triton: 3, Titan: 6, Iapetus: 6 };
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { facing, overhead } from '../js/facing.js';
import { position, moonPosition } from '../js/ephemeris.js';
import { PL, MOONS } from '../js/bodies.js';

const DATA = JSON.parse(readFileSync(new URL('./facing.json', import.meta.url)));
/* Horizons gives latitude by which way is up; on a squashed planet that differs from the angle at its centre */
const FLAT = { Mars: .9941, Jupiter: .9351, Saturn: .902, Uranus: .9771, Neptune: .9829 };
const central = (n, lat) => Math.atan(Math.tan(lat * Math.PI / 180) * (FLAT[n] || 1) ** 2) * 180 / Math.PI;
const off = (a, b) => Math.abs((a - b + 540) % 360 - 180), flip = v => ({ x: v.x, y: -v.y, z: v.z });
for (const n in DATA) test(n + ' has the right side in daylight', () => {
  let worst = 0;
  for (const [d, lon, up, elon, elat] of DATA[n]) {
    const lat = central(n, up);
    const f = facing(n, d), p = position((MOONS.find(m => m.n === n) || { host: n }).host, d), s = overhead(f, flip({ x: -p.x, y: -p.y, z: -p.z }));
    /* near a pole a small step changes the longitude a lot */
    worst = Math.max(worst, off(s.lon, lon) * Math.cos(lat * Math.PI / 180), Math.abs(s.lat - lat));
    if (n === 'Moon') { const m = moonPosition('Moon', d), e = overhead(f, flip({ x: -m.x, y: -m.y, z: -m.z })); assert.ok(off(e.lon, elon) < 4 && Math.abs(e.lat - elat) < 4, `near side: ${e.lon} ${e.lat}`); }
  }
  console.log(`# worst ${n} ${worst.toFixed(2)} deg`); assert.ok(worst < (ROOM[n] || 1), worst + ' degrees off');
});
test('the axes are square to each other', () => {
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  for (const { n } of [...PL, ...MOONS]) { const f = facing(n, 9876.5); for (const [a, b, v] of [['pole', 'prime', 0], ['pole', 'east', 0], ['prime', 'east', 0], ['pole', 'pole', 1], ['east', 'east', 1]]) assert.ok(Math.abs(dot(f[a], f[b]) - v) < 1e-9, n + a + b); }
  assert.equal(facing('Eris', 0).pole.z, 1); /* nobody knows, so it stands upright */
});
test('Pluto and Charon face each other', () => {
  for (const d of [-36000, 0, 9857, 36000]) { const q = flip(moonPosition('Charon', d)), s = overhead(facing('Pluto', d), q); assert.ok(off(s.lon, 0) < 3 && Math.abs(s.lat) < 3, s.lon + ', ' + s.lat); }
});
test('every picture the code asks for is there', () => {
  const names = readFileSync(new URL('../js/photo.js', import.meta.url), 'utf8').match(/'[\w-]+\.(webp|png)'/g); assert.ok(names.length > 10);
  for (const n of names) assert.ok(existsSync(new URL('../img/' + n.slice(1, -1), import.meta.url)), n);
});
