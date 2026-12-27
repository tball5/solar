/* The speed slider: smooth, never jumping, and the same both ways. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { STOPS, speedAt, sliderAt, speedName, clock, setSpeed, nudgeSpeed, goLive, goTo, togglePlay } from '../js/clock.js';

test('the slider never jumps', () => {
  for (let k = 0; k < 1000; k++) {
    const a = speedAt(k / 1000), b = speedAt((k + 1) / 1000); assert.ok(b > a, 'slower at ' + k);
    if (k >= 260) assert.ok(b / a < 1.025, `one step at ${k} is ${(b / a).toFixed(3)} times faster`);
  }
});
test('slider position and speed agree both ways', () => {
  for (const s of STOPS) assert.ok(Math.abs(speedAt(s.at) / s.v - 1) < 1e-9);
  for (let k = 0; k <= 1000; k++) assert.ok(Math.abs(sliderAt(speedAt(k / 1000)) - k / 1000) < 1e-9, 'at ' + k);
});
test('speeds read naturally', () => {
  assert.deepEqual([1 / 86400, 1 / 24, 1, 2.5, 7, 30.4375, 365.25, 3652.5].map(speedName), ['real time', '1 hour/s', '1 day/s', '2.5 days/s', '7 days/s', '1 month/s', '1 year/s', '10 years/s']);
  for (let k = 0; k <= 1000; k++) assert.ok(speedName(speedAt(k / 1000)).length <= 12);
});
test('moving the slider sets time running; live puts it back', () => {
  goTo(0); assert.equal(clock.playing, false); setSpeed(.4); assert.ok(clock.playing && !clock.live && clock.v > 1);
  const v = clock.v; nudgeSpeed(1); assert.ok(clock.v > v && clock.v < 2 * v); setSpeed(9); nudgeSpeed(1); assert.equal(clock.v, 3652.5);
  goLive(); assert.ok(clock.live); assert.equal(sliderAt(clock.v), 0); togglePlay(); assert.equal(clock.playing, false);
});
