/* What Compare mode needs to know about each world. Pure numbers and maths, no page access.
   g: gravity in m/s2 where you would stand (cloud tops for the giants), h: hours for one spin, tilt: degrees between its
   axis and upright on its orbit. Over 90 means it is tipped past its side, so it spins backwards. null: nobody knows yet.
   Planets: NASA's planetary fact sheet. Dwarf planets and moons: JPL's physical parameters. */
import { MOONS } from './bodies.js';
import { MOON_ORBITS } from './ephemeris.js';

export const G = 9.8, JUMP = .457; /* a standing jump on Earth, in metres: a foot and a half */
const W = {
  Sun: { g: 274, h: 609.1, tilt: 7.25, gas: true },
  Mercury: { g: 3.7, h: 1407.6, tilt: .03 }, Venus: { g: 8.87, h: 5832.5, tilt: 177.4 }, Earth: { g: G, h: 23.934, tilt: 23.4 }, Mars: { g: 3.71, h: 24.623, tilt: 25.2 },
  Jupiter: { g: 23.1, h: 9.925, tilt: 3.1, gas: true }, Saturn: { g: 9, h: 10.656, tilt: 26.7, gas: true }, Uranus: { g: 8.7, h: 17.24, tilt: 97.8, gas: true }, Neptune: { g: 11, h: 16.11, tilt: 28.3, gas: true },
  Ceres: { g: .27, h: 9.074, tilt: 4 }, Pluto: { g: .62, h: 153.29, tilt: 119.5 }, Haumea: { g: .35, h: 3.915, tilt: null }, Makemake: { g: .4, h: 22.8, tilt: null }, Eris: { g: .77, h: 378.9, tilt: null }, Sedna: { g: null, h: 10.3, tilt: null }
};
/* moons keep one face to their planet, so they spin once per lap, standing almost upright */
const MOON_G = { Moon: 1.62, Phobos: .0058, Deimos: .0025, Io: 1.8, Europa: 1.31, Ganymede: 1.43, Callisto: 1.24, Mimas: .064, Enceladus: .113, Tethys: .146, Dione: .232, Rhea: .264, Titan: 1.35, Iapetus: .224, Miranda: .077, Ariel: .249, Umbriel: .249, Titania: .365, Oberon: .354, Triton: .781, Charon: .289 };
for (const m of MOONS) W[m.n] = { g: MOON_G[m.n], h: 24 * 360 / MOON_ORBITS[m.n].n, tilt: m.n === 'Moon' ? 6.7 : 0, host: m.host };

export const world = p => p && !p.at && W[p.n] || null;
export const comparable = p => !!world(p);
export const wide = p => p.d || p.dk;

/* how high the same jump takes you, in metres, letting gravity fade with height; null when there is nothing to stand on */
export function jump(p) {
  const w = world(p); if (w.gas || !w.g) return null;
  const e = G * JUMP, R = wide(p) * 500; return e / (w.g - e / R);
}
export const weight = (p, onEarth) => world(p).g === null ? null : onEarth * world(p).g / G;

const near = v => v >= 100 ? Math.round(v).toLocaleString('en-US') : v >= 10 ? String(Math.round(v)) : v >= 1 ? String(Math.round(v * 10) / 10) : String(Number(v.toPrecision(2)));
/* v in pounds or kilograms */
export function weightText(v, unit) { return v === null ? 'not known' : v >= 1 ? near(v) + ' ' + unit : unit === 'lb' ? near(v * 16) + ' oz' : near(v * 1000) + ' g'; }
export function heightText(m, unit) {
  if (m === null) return 'no surface'; if (unit === 'lb') { const ft = m / .3048; return ft < 2640 ? near(ft) + ' ft' : near(ft / 5280) + ' miles'; }
  return m < 1 ? Math.round(m * 100) + ' cm' : m < 1000 ? near(m) + ' m' : near(m / 1000) + ' km';
}
export const timesEarth = v => near(v) + '\u00d7 Earth';
export const spinText = p => { const { h } = world(p); return h < 48 ? h.toFixed(1) + ' hours' : near(h / 24) + ' days'; };
export function tiltText(p) {
  const { tilt, host } = world(p); if (tilt === null) return ['not known', ''];
  return [Math.round(tilt) + '\u00b0', p.n === 'Earth' ? 'gives us seasons' : tilt > 150 ? 'upside down' : tilt > 60 ? 'on its side' : tilt > 20 ? 'much like Earth' : tilt < 1 ? 'upright' : 'almost upright'];
}
