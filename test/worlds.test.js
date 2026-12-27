/* Compare mode's numbers, against JPL's and NASA's published ones. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES } from '../js/places.js';
import { PL, MOONS } from '../js/bodies.js';
import { world, comparable, wide, weight, jump, weightText, heightText, spinText, tiltText } from '../js/worlds.js';
import { TOURS } from '../js/tours.js';

const by = n => PLACES.find(p => p.n === n), close = (a, b, f, why) => assert.ok(Math.abs(a / b - 1) < f, `${why}: ${a} vs ${b}`);

test('every planet, dwarf planet and moon can be compared; places and spacecraft cannot', () => {
  for (const p of [...PL, ...MOONS, by('Sun')]) { const w = world(p); assert.ok(w && w.h > 0 && (w.g === null || w.g > 0) && wide(p) > 0, p.n); }
  for (const n of ['Halley', 'Voyager 1', 'Kuiper belt', 'Sirius', 'Milky Way']) assert.equal(comparable(by(n)), false, n);
  assert.equal(comparable(null), false);
});
test('moon gravity matches JPL masses and radii', () => {
  const GM = { Moon: [4902.8, 1737.4], Phobos: [.0007087, 11.08], Deimos: [.0000962, 6.2], Io: [5959.92, 1821.49], Europa: [3202.71, 1560.8], Ganymede: [9887.83, 2631.2], Callisto: [7179.28, 2410.3], Mimas: [2.50349, 198.2], Enceladus: [7.21037, 252.1], Tethys: [41.2135, 531.1], Dione: [73.1161, 561.4], Rhea: [153.942, 763.5], Titan: [8978.14, 2574.76], Iapetus: [120.515, 734.3], Miranda: [4.3, 235.8], Ariel: [83.5, 578.9], Umbriel: [85.1, 584.7], Titania: [226.9, 788.9], Oberon: [205.3, 761.4], Triton: [1428.5, 1352.6], Charon: [106.1, 606] };
  for (const m of MOONS) { const [gm, r] = GM[m.n]; close(world(m).g, gm / r / r * 1000, .02, m.n); }
});
test('spin matches JPL', () => {
  const days = { Mercury: 58.6462, Venus: 243.018, Earth: .99726968, Mars: 1.02595676, Jupiter: .41354, Saturn: .44401, Uranus: .71833, Neptune: .67125, Pluto: 6.3872, Ceres: .37809, Makemake: .937, Haumea: .1631, Moon: 27.3217, Io: 1.7691, Triton: 5.8769, Charon: 6.3872 };
  for (const n in days) close(world(by(n)).h / 24, days[n], .02, n);
  for (const n of ['Venus', 'Uranus', 'Pluto']) assert.ok(world(by(n)).tilt > 90, n + ' spins backwards');
});
test('weights and jumps', () => {
  close(weight(by('Mars'), 100), 37.9, .01, 'Mars'); close(weight(by('Jupiter'), 100), 236, .01, 'Jupiter'); assert.equal(weight(by('Sedna'), 100), null);
  close(jump(by('Earth')), .457, .001, 'Earth'); close(jump(by('Moon')), 2.77, .01, 'moon'); assert.ok(jump(by('Deimos')) > 1500 && jump(by('Deimos')) < 4000); assert.equal(jump(by('Saturn')), null);
  assert.equal(weightText(.09, 'lb'), '1.4 oz'); assert.equal(weightText(354.2, 'lb'), '354 lb'); assert.equal(heightText(2.77, 'lb'), '9.1 ft'); assert.equal(heightText(.457, 'kg'), '46 cm'); assert.equal(heightText(null, 'kg'), 'no surface');
  assert.equal(spinText(by('Jupiter')), '9.9 hours'); assert.equal(spinText(by('Venus')), '243 days'); assert.deepEqual(tiltText(by('Eris')), ['not known', '']); assert.equal(tiltText(by('Uranus'))[1], 'on its side');
});
test('every tour step points at something real', () => {
  assert.equal(TOURS.length, 4);
  for (const t of TOURS) for (const s of t.steps) {
    for (const n of [s.at, s.craft, s.between, ...(s.mark || [])]) if (n) assert.ok(by(n), t.n + ': ' + n);
    assert.ok(s.say.length > 60 && s.say.length < 190, t.n + ': caption length ' + s.say.length); assert.ok(!s.to || s.on && s.secs, 'a run needs a start'); assert.ok(s.at || s.span);
    if (s.on) assert.ok(!isNaN(Date.parse(s.on)) && (!s.to || s.to === 'now' || Date.parse(s.to) > Date.parse(s.on)));
  }
});
test('claims made in the tours', () => {
  close(by('Sun').d / by('Earth').d, 109, .01, 'Earths across the sun'); close(149597871 / by('Sun').d, 107, .01, 'sun-widths to Earth');
  const others = PL.filter(p => p.kind === 'Planet' && p.n !== 'Earth').reduce((t, p) => t + p.d, 0); assert.ok(others < 405500 - 6378 - 1737, 'planets fit in the gap: ' + others);
  close(1.496e11 * .14 / 1.3927e9, 15, .01, 'grapefruit to grain'); close(4.37 * 9.4607e12 * .14 / 1.3927e9, 4000, .05, 'next grapefruit, km');
  close(30.07 * 499 / 3600, 4.2, .02, 'light to Neptune, hours'); assert.ok(4.5e9 / 900 / 8766 > 500);
});
