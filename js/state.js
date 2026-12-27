/* Shared state, and the one place that turns real positions into map positions.
   World units: 64px = 1 AU in true distance mode. Compressed mode puts each orbit at 64*sqrt(AU)
   and scales it evenly, so its shape stays right. World axes: x right, y DOWN (as on screen, so
   north-up orbits run counterclockwise), z toward the viewer at 0 tilt.
   applyScale() is the single choke point for all scale modes. */
import { PL, SUN, HALLEY, ALLB, MOONS } from './bodies.js';
import { ORBITS, elements, solveKepler, orbitPoint, distance } from './ephemeris.js';

export const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
export const rad = d => d * Math.PI / 180;
export const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* W,H: canvas size. VX,VY: the screen point the camera looks at, the middle of the area nothing covers. */
export const S = {
  mode: 'map', dist: 'compressed', unified: false, sizeS: 1,
  tilt: 0, cosT: 1, sinT: 0,
  sel: null, follow: false, flown: null, interacted: false,
  W: 0, H: 0, dpr: 1, VX: 0, VY: 0, headH: 0
};
/* x,y,h: world position (h is height along world z); z: zoom. tgt is where cam is easing to. */
export const cam = { x: 0, y: 0, h: 0, z: .6 }, tgt = { x: 0, y: 0, h: 0, z: .6 };

export const maxExt = () => S.dist === 'true' ? 6400 : 780;
export const MAXZ = () => S.unified ? 50000 : 320;

export function setTilt(deg) { S.tilt = deg; S.cosT = Math.cos(rad(deg)); S.sinT = Math.sin(rad(deg)); }

const AUPX = km => 64 * km / 149.6e6;
export function applyScale() {
  const { unified, sizeS } = S, mix = (big, real) => Math.exp((1 - sizeS) * Math.log(big) + sizeS * Math.log(real));
  for (const p of ALLB) { p.k = S.dist === 'true' ? 64 : 64 / Math.sqrt(p.a); p.apx = p.a * p.k; }
  for (const p of PL) p.vr = unified ? AUPX(p.d / 2) : mix(6 * Math.pow(p.d / 12756, .45) * .55 * (p.a < 3 ? .55 : 1), 16 * p.d / 1392700);
  SUN.vr = unified ? AUPX(696350) : 16;
  HALLEY.vr = unified ? AUPX(7.5) : mix(.9, .02);
  for (const m of MOONS) {
    if (unified) { m.a = AUPX(m.ak); m.r = AUPX(m.dk / 2); }
    else { m.a = mix(m.av, 16 * m.ak / 696350); m.r = mix(m.rv, 16 * m.dk / 1392700); }
  }
}

/* Work out every body's orbit and position for the day d. Call once a frame, before drawing. */
SUN.au = { x: 0, y: 0, z: 0 };
export function solve(d) { for (const b of ALLB) { b.q = elements(ORBITS[b.n], d); b.au = orbitPoint(b.q, solveKepler(b.q.M, b.q.e)); } }
const toWorld = (b, p) => ({ x: p.x * b.k, y: -p.y * b.k, z: p.z * b.k });
export const bodyPos = b => b === SUN ? { x: 0, y: 0, z: 0 } : toWorld(b, b.au);
export const orbitPt = (b, E) => toWorld(b, orbitPoint(b.q, E));
/* real distances in AU, whatever the map scale */
export const sunAU = b => distance(b.au, SUN.au);
export const gapAU = (a, b) => distance(a.au, b.au);
