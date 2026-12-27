/* Spacecraft: what they are, and where they are at any time. Pure maths, no page access. */
import { PATHS } from './paths.js';
import { planetAt } from './ephemeris.js';

export const CRAFT = [
  { n: 'Voyager 1', launched: 'Sep 5, 1977', alias: 'interstellar golden record', tag: 'the farthest human-made object', desc: 'It flew past Jupiter and Saturn, took the \u201cPale Blue Dot\u201d photo of Earth, and in 2012 became the first spacecraft to reach interstellar space. It carries a golden record of sounds from Earth.' },
  { n: 'Voyager 2', launched: 'Aug 20, 1977', alias: 'interstellar grand tour golden record', tag: 'the grand tour', desc: 'The only spacecraft to have visited all four giant planets, and still the only one to have seen Uranus and Neptune up close. It reached interstellar space in 2018.' },
  { n: 'Pioneer 10', launched: 'Mar 2, 1972', tag: 'first to Jupiter', desc: 'The first spacecraft to cross the asteroid belt and the first to reach Jupiter. Its last faint signal arrived in 2003. It is still coasting, silent, toward the stars.' },
  { n: 'Pioneer 11', launched: 'Apr 5, 1973', tag: 'first to Saturn', desc: 'It used Jupiter\u2019s gravity to swing right across the solar system to Saturn, and in 1979 became the first spacecraft to visit it. Contact ended in 1995.' },
  { n: 'New Horizons', launched: 'Jan 19, 2006', alias: 'pluto mission', tag: 'first to Pluto', desc: 'It gave us our first close look at Pluto in 2015, then passed Arrokoth, a small icy world in the Kuiper belt, on New Year\u2019s Day 2019.' },
  /* loops: once NASA's published path runs out, repeat its last stretch of this many days */
  { n: 'Parker Solar Probe', launched: 'Aug 12, 2018', alias: 'psp sun corona', tag: 'closest to the sun', loops: 88.4045, desc: 'The fastest object people have ever made. It dives through the sun\u2019s outer atmosphere, passing about 6 million km above the surface at 690,000 km/h.' },
  { n: 'Webb telescope', path: 'JWST', launched: 'Dec 25, 2021', alias: 'jwst james webb space telescope', tag: 'space telescope', near: 'Earth', loops: 365.25, desc: 'It keeps pace with Earth from 1.5 million km farther out, circling a balance point called L2. A sunshield the size of a tennis court keeps it cold enough to see heat from the first galaxies.' }
].map(c => { const p = PATHS[c.path || c.n]; return { ...c, craft: true, kind: 'Spacecraft', rows: p.rows, d0: p.rows[0][0], d1: p.rows[p.rows.length - 1][0], visits: p.visits.map(([planet, d, x, y, z]) => ({ planet, d, x, y, z, ...slip(planet, d, x, y, z) })) }; });

/* how far our planet is from the real one at the visit: far less than a pixel on the map, but
   thousands of km up close, enough to make a flyby miss */
function slip(planet, d, x, y, z) { const p = planetAt(planet, d); return { ex: p.x - x, ey: p.y - y, ez: p.z - z }; }

/* NASA's position: smooth curves between rows, then a straight coast or a repeating loop after the last. AU.
   Relative to Earth for a craft that stays near it. */
export function rawAt(c, d) {
  const R = c.rows; let t = Math.max(d, c.d0);
  if (t > c.d1) {
    if (c.loops) t -= Math.ceil((t - c.d1) / c.loops) * c.loops;
    else { const l = R[R.length - 1], h = t - c.d1; return { x: l[1] + l[4] * h, y: l[2] + l[5] * h, z: l[3] + l[6] * h }; }
  }
  let lo = 0, hi = R.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (R[m][0] <= t) lo = m; else hi = m; }
  const a = R[lo], b = R[hi], h = b[0] - a[0], s = (t - a[0]) / h, s2 = s * s, s3 = s2 * s;
  const v = k => (2 * s3 - 3 * s2 + 1) * a[k] + (s3 - 2 * s2 + s) * h * a[k + 3] + (3 * s2 - 2 * s3) * b[k] + (s3 - s2) * h * b[k + 3];
  return { x: v(1), y: v(2), z: v(3) };
}
/* How strongly a craft at p (AU) belongs with each planet it visits: 1 at the planet, 0 far away.
   squeezed: for the compressed map, where Pluto's long orbit puts it well inside the path, so ease over gently. */
export function nearVisits(c, p, d, squeezed) {
  const out = [];
  for (const v of c.visits) {
    const gentle = squeezed && v.planet === 'Pluto'; if (Math.abs(d - v.d) > (gentle ? 9000 : 2500)) continue;
    const q = planetAt(v.planet, d), dx = p.x - q.x + v.ex, dy = p.y - q.y + v.ey, dz = p.z - q.z + v.ez, r = (gentle ? .4 : .12) * Math.hypot(q.x, q.y, q.z), w = Math.exp(-(dx * dx + dy * dy + dz * dz) / (r * r));
    if (w > 1e-4) out.push({ v, w, q });
  }
  return out;
}
/* Position from the sun, in AU, lined up with the planets as this map places them */
export function craftAt(c, d) {
  const p = rawAt(c, d);
  if (c.near) { const e = planetAt(c.near, d); return { x: p.x + e.x, y: p.y + e.y, z: p.z + e.z }; }
  for (const { v, w } of nearVisits(c, p, d)) { p.x += v.ex * w; p.y += v.ey * w; p.z += v.ez * w; }
  return p;
}
export const flying = (c, d) => d >= c.d0;
