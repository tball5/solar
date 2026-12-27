/* Shared state, and the one place that turns real positions into map positions.
   World units: 64px = 1 AU in true distance mode. Compressed mode puts each orbit at 64*sqrt(AU)
   and scales it evenly, so its shape stays right. World axes: x right, y DOWN (as on screen, so
   north-up orbits run counterclockwise), z toward the viewer at 0 tilt.
   applyScale() is the single choke point for all scale modes. */
import { PL, SUN, HALLEY, ALLB, MOONS } from './bodies.js';
import { ORBITS, elements, solveKepler, orbitPoint, position, distance, moonPosition, planetAt, AU_KM, PLUTO_SHARE, MOON_ORBITS } from './ephemeris.js';
import { CRAFT, rawAt, craftAt, nearVisits } from './craft.js';
import { rate } from './clock.js';

export const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
export const rad = d => d * Math.PI / 180;
export const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* W,H: canvas size. VX,VY: the screen point the camera looks at, the middle of the area nothing covers. */
export const S = {
  mode: 'map', dist: 'compressed', unified: false, sizeS: 1,
  /* view direction in degrees: tilt 0 looks down from the north, 90 is edge-on; yaw turns the map.
     tilt and yaw are where the view is heading, vt and vy where it is now. */
  tilt: 0, yaw: 0, vt: 0, vy: 0, cosT: 1, sinT: 0, cosY: 1, sinY: 0,
  craft: false, moons: false, zone: false, real: false, /* spacecraft, moons, habitable zone and realistic planets on or off */
  moonsOf: null, /* the one planet whose moons a moment is about, shown even when the rest are off */
  compare: [], /* the worlds in Compare mode */
  guest: null, /* the one spacecraft a moment is about, shown even when the rest are off */
  poster: null, /* set while a picture to save is being drawn: see poster.js */
  pace: 1, /* how leisurely flights are: tours take their time */
  sel: null, follow: false, flown: null, interacted: false,
  W: 0, H: 0, dpr: 1, VX: 0, VY: 0, headH: 0
};
/* x,y,h: world position (h is height along world z); z: zoom. tgt is where cam is easing to. */
export const cam = { x: 0, y: 0, h: 0, z: .6 }, tgt = { x: 0, y: 0, h: 0, z: .6 };

export const maxExt = () => S.dist === 'true' ? 6400 : 780;
export const MAXZ = () => S.unified ? 3e7 : 5e5;

export function setView(tilt, yaw) { S.vt = tilt; S.vy = yaw; S.cosT = Math.cos(rad(tilt)); S.sinT = Math.sin(rad(tilt)); S.cosY = Math.cos(rad(yaw)); S.sinY = Math.sin(rad(yaw)); }

const AUPX = km => 64 * km / 149.6e6;
export function applyScale() {
  const { unified, sizeS } = S, mix = (big, real) => Math.exp((1 - sizeS) * Math.log(big) + sizeS * Math.log(real));
  for (const p of ALLB) { p.k = S.dist === 'true' ? 64 : 64 / Math.sqrt(p.placedBy || p.a); p.apx = p.a * p.k; }
  for (const p of PL) p.vr = unified ? AUPX(p.d / 2) : mix(6 * Math.pow(p.d / 12756, .45) * .55 * (p.a < 3 ? .55 : 1), 16 * p.d / 1392700);
  SUN.vr = unified ? AUPX(696350) : 16;
  HALLEY.vr = unified ? AUPX(7.5) : mix(.9, .02);
  for (const m of MOONS) {
    if (unified) { m.a = AUPX(m.ak); m.r = AUPX(m.dk / 2); }
    else { m.a = mix(m.av, 16 * m.ak / 696350); m.r = mix(m.rv, 16 * m.dk / 1392700); }
    m.vr = m.r;
  }
}

/* Work out every body's orbit and position for the day d. Call once a frame, before drawing. */
SUN.au = { x: 0, y: 0, z: 0 };
export let day = 0;
export function solve(d) {
  day = d;
  for (const b of ALLB) { b.q = elements(ORBITS[b.n], d); b.au = orbitPoint(b.q, solveKepler(b.q.M, b.q.e)); }
  for (const c of CRAFT) c.au = craftAt(c, d);
}
/* chosen: only that moon is shown when the rest are off */
export const moonsShown = p => S.moons || S.moonsOf === p, moonShown = m => moonsShown(m.planet) || chosen(m);
/* moons are left out when time runs too fast to follow them: they would only flicker */
export const blurred = m => Math.abs(rate()) / 60 > 120 / MOON_ORBITS[m.n].n;
/* The point Pluto and Charon circle, which is what Pluto's orbit line shows. Pluto itself swings around it. */
const PLUTO = PL.find(p => p.n === 'Pluto'), CHARON = MOONS.find(m => m.n === 'Charon');
export const plutoCentre = () => toWorld(PLUTO, PLUTO.au);
const toWorld = (b, p) => ({ x: p.x * b.k, y: -p.y * b.k, z: p.z * b.k });
export function moonOffset(m, d = day) { const q = moonPosition(m.n, d); return { x: q.x * m.a, y: -q.y * m.a, z: q.z * m.a }; }
/* where anything selectable is: a body, a moon, or a fixed place (see places.js) */
export function bodyPos(b) {
  if (b.at) return b.at;
  if (b === SUN) return { x: 0, y: 0, z: 0 };
  if (b.host) { const p = bodyPos(b.planet), o = moonOffset(b); return { x: p.x + o.x, y: p.y + o.y, z: p.z + o.z }; }
  if (b.craft) return craftWorld(b, day);
  const w = toWorld(b, b.au);
  if (b === PLUTO && moonShown(CHARON) && !blurred(CHARON)) { const o = moonOffset(CHARON); w.x -= o.x * PLUTO_SHARE; w.y -= o.y * PLUTO_SHARE; w.z -= o.z * PLUTO_SHARE; }
  return w;
}
/* A spacecraft on the map. Compressed mode places it at 64*sqrt(its distance), but planets sit on evenly
   scaled orbits, so near a planet it visits it slides over to where that planet is drawn.
   rel: relative to Earth, for one that stays there. */
const MOON = MOONS[0];
export function craftWorld(c, d, rel) {
  const squeeze = S.dist !== 'true';
  if (c.near) { /* on the moons' scale, drawn in closer unless everything is to scale */
    const p = rawAt(c, d), r = Math.hypot(p.x, p.y, p.z) * AU_KM, L = S.unified ? AUPX(r) : MOON.a * Math.pow(r / MOON.ak, .25), k = L / r * AU_KM;
    const o = { x: p.x * k, y: -p.y * k, z: p.z * k }; if (rel) return o;
    const e = toWorld(c.nearBody, position(c.near, d)); return { x: e.x + o.x, y: e.y + o.y, z: e.z + o.z };
  }
  const p = rawAt(c, d), r = Math.hypot(p.x, p.y, p.z); let L = squeeze ? 64 * Math.sqrt(r) : 64 * r;
  if (c.loops && !S.unified) L = Math.pow(L ** 4 + (SUN.vr * 1.12) ** 4, .25); /* the sun is drawn oversized, so keep Parker outside it */
  const w = { x: p.x * L / r, y: -p.y * L / r, z: p.z * L / r };
  for (const { v, w: share, q } of nearVisits(c, p, d, squeeze)) {
    const b = c.stops[v.planet], x = q.x - v.ex, y = q.y - v.ey, z = q.z - v.ez, k = squeeze ? 64 / Math.sqrt(Math.hypot(x, y, z)) : 64;
    w.x += share * (q.x * b.k - x * k); w.y -= share * (q.y * b.k - y * k); w.z += share * (q.z * b.k - z * k);
  }
  return w;
}
for (const c of CRAFT) { c.nearBody = PL.find(p => p.n === c.near); c.stops = Object.fromEntries(c.visits.map(v => [v.planet, PL.find(p => p.n === v.planet)])); }
/* Real position in AU of anything that can be selected, on any day */
export function realAt(b, d) {
  if (b.at) return { x: b.at.x / 64, y: -b.at.y / 64, z: b.at.z / 64 };
  if (b === SUN) return SUN.au;
  if (b.craft) return craftAt(b, d);
  if (b.host) { const p = planetAt(b.host, d), q = moonPosition(b.n, d), k = b.ak / AU_KM; return { x: p.x + q.x * k, y: p.y + q.y * k, z: p.z + q.z * k }; }
  return planetAt(b.n, d);
}
/* selected, or one end of a measurement */
export const chosen = b => S.sel === b || !!(S.sel && S.sel.ends && S.sel.ends.includes(b));
export const orbitPt = (b, E) => toWorld(b, orbitPoint(b.q, E));
/* real distances in AU, whatever the map scale */
export const sunAU = b => distance(b.au, SUN.au);
export const gapAU = (a, b) => distance(a.au, b.au);
