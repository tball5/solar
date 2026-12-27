import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toDays, toMs, position, distance, DMIN, DMAX } from '../js/ephemeris.js';
import { lambert, coast, trip, launch, nextWindow, outlook, lineup, halfLap, push, leftover, ROCKETS } from '../js/transfer.js';

const D = s => toDays(Date.parse(s)), days = (d, s) => Math.abs(d - D(s));
/* real Mars launches, and the energy (km/s, squared) published for the best day of each window */
for (const [from, left, c3, name] of [['2003-01-01', '2003-06-10', 8.8, 'Spirit'], ['2011-06-01', '2011-11-26', 8.9, 'Curiosity'], ['2018-01-01', '2018-05-05', 7.7, 'InSight'], ['2020-01-01', '2020-07-30', 13.2, 'Perseverance']])
  test(`Mars window for ${name}`, () => {
    const w = nextWindow('Mars', D(from)), t = trip('Mars', w);
    assert.ok(days(w, left) < 40, `${new Date(toMs(w)).toISOString().slice(0, 10)}`); assert.ok(Math.abs(t.left ** 2 - c3) < .8, `energy ${t.left ** 2}`);
  });
for (const n of Object.keys(ROCKETS)) {
  test(`${n}: a good day reaches it, and coasting ends on the planet`, () => {
    const w = nextWindow(n, D('2026-12-27')), f = launch(n, w, ROCKETS[n]); assert.ok(f.hit, `${f.dv}`);
    assert.ok(distance(coast(f.r, f.v, f.days), position(n, w + f.days)) < 1e-6); assert.ok(f.days > halfLap(n) * .39 && f.days < halfLap(n) * 1.46);
  });
  test(`${n}: a rocket reaches it in every century`, () => {
    for (let i = 0; i < 12; i++) { const d = DMIN + (DMAX - DMIN - 3 * halfLap(n) - 2 * lineup(n)) * i / 11; const dv = trip(n, nextWindow(n, d)).dv; assert.ok(dv <= ROCKETS[n], `${dv}`); }
  });
  test(`${n}: a bad day misses`, () => {
    const from = D('2027-01-01'), worst = outlook(n, from, lineup(n), 40).reduce((a, b) => b.dv > a.dv ? b : a), f = launch(n, worst.d, ROCKETS[n]);
    assert.ok(!f.hit && f.miss > .01 && Number.isFinite(f.miss), JSON.stringify(f));
    assert.ok(Math.abs(distance(coast(f.r, f.v, f.days), position(n, worst.d + f.days)) - f.miss) < 1e-9);
  });
}
test('lambert and coast undo each other', () => {
  const a = position('Earth', 9000), b = position('Mars', 9250), v = lambert(a, b, 250); assert.ok(distance(coast(a, v, 250), b) < 1e-9); assert.ok(distance(coast(a, v, 0), a) < 1e-12);
});
test('a push gives the leftover speed it should', () => { for (const v of [0, 3, 9]) assert.ok(Math.abs(leftover(push(v)) - v) < 1e-9 || v === 0 && leftover(push(0)) < 1e-5); assert.ok(Math.abs(push(0) - 3.22) < .03); });
