/* Getting from Earth to another planet: which path meets it, and how hard a push that takes. Pure maths, no page access.
   Vectors are heliocentric, in AU and AU per day, as in ephemeris.js. */
import { ORBITS, position, distance, AU_KM } from './ephemeris.js';

const MU = 2.959122083e-4; /* the sun's pull, AU^3 per day^2 */
const KMS = AU_KM / 86400; /* AU per day -> km/s */
/* leaving from 200 km up, where a craft already circles at 7.8 km/s */
const EARTH_MU = 398600.4, LOW = 6578, CIRCLE = Math.sqrt(EARTH_MU / LOW), ESCAPE2 = 2 * EARTH_MU / LOW;

const add = (a, b, k = 1) => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k }), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z, len = a => Math.sqrt(dot(a, a));
const mul = (a, k) => ({ x: a.x * k, y: a.y * k, z: a.z * k });
export const velocity = (name, d) => mul(add(position(name, d + .25), position(name, d - .25), -1), 2);
/* leftover speed after escaping Earth (km/s) <-> the push from low orbit that gives it */
export const push = left => Math.sqrt(left * left + ESCAPE2) - CIRCLE;
export const leftover = dv => Math.sqrt(Math.max(0, (dv + CIRCLE) ** 2 - ESCAPE2));

/* Stumpff functions */
const C = z => z > 1e-6 ? (1 - Math.cos(Math.sqrt(z))) / z : z < -1e-6 ? (Math.cosh(Math.sqrt(-z)) - 1) / -z : .5 - z / 24;
const Q = z => { if (z > 1e-6) { const s = Math.sqrt(z); return (s - Math.sin(s)) / s ** 3; } if (z < -1e-6) { const s = Math.sqrt(-z); return (Math.sinh(s) - s) / s ** 3; } return 1 / 6 - z / 120; };

/* Lambert's problem: the velocity that takes you from r1 to r2 in t days, going round the sun the same way as the planets. */
export function lambert(r1, r2, t) {
  const a = len(r1), b = len(r2), up = r1.x * r2.y - r1.y * r2.x; let turn = Math.acos(Math.max(-1, Math.min(1, dot(r1, r2) / a / b))); if (up < 0) turn = 2 * Math.PI - turn;
  const A = Math.sin(turn) * Math.sqrt(a * b / (1 - Math.cos(turn))); if (Math.abs(A) < 1e-9) return null;
  const y = z => a + b + A * (z * Q(z) - 1) / Math.sqrt(C(z)), time = z => { const v = y(z); return v < 0 ? -1 : (Math.pow(v / C(z), 1.5) * Q(z) + A * Math.sqrt(v)) / Math.sqrt(MU); };
  let lo = -60, hi = 4 * Math.PI ** 2 - 1e-6; /* the trip gets longer as z grows, up to one full lap */
  for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (time(m) < t) lo = m; else hi = m; }
  const v = y((lo + hi) / 2); if (!(v > 0)) return null;
  const f = 1 - v / a, g = A * Math.sqrt(v / MU); return mul(add(r2, r1, -f), 1 / g);
}

/* Where something coasting from r0 at v0 is t days later. */
export function coast(r0, v0, t) {
  const r = len(r0), vr = dot(r0, v0) / r, al = 2 / r - dot(v0, v0) / MU, m = Math.sqrt(MU); let x = m * Math.abs(al) * t;
  if (al <= 0) x = m * t / r; /* leaving for good */
  for (let k = 0; k < 60; k++) {
    const z = al * x * x, c = C(z), s = Q(z), f = r * vr / m * x * x * c + (1 - al * r) * x ** 3 * s + r * x - m * t, df = r * vr / m * x * (1 - z * s) + (1 - al * r) * x * x * c + r, step = f / df;
    x -= step; if (Math.abs(step) < 1e-10) break;
  }
  const z = al * x * x; return add(mul(r0, 1 - x * x / r * C(z)), v0, t - x ** 3 / m * Q(z));
}

/* A half-lap trip, in days: the classic cheapest route */
export const halfLap = name => Math.PI * Math.sqrt(((1 + ORBITS[name].el[0]) / 2) ** 3 / MU);
/* How often Earth and the planet line up the same way, in days */
export const lineup = name => { const y = Math.pow(ORBITS[name].el[0], 1.5) * 365.256; return 1 / Math.abs(1 / 365.256 - 1 / y); };

/* The gentlest way there if you leave on day d: { dv: push in km/s, days, v: velocity on leaving, left: speed beyond Earth's }. */
export function trip(name, d, steps = 44) {
  const r1 = position('Earth', d), ve = velocity('Earth', d), T = halfLap(name);
  const cost = t => { const v = lambert(r1, position(name, d + t), t); return v ? len(add(v, ve, -1)) : 99; };
  let best = 99, at = T; const w = 1.05 / steps; for (let k = 0; k <= steps; k++) { const t = T * (.4 + w * k), c = cost(t); if (c < best) { best = c; at = t; } }
  let lo = at - T * w, hi = at + T * w; for (let k = 0; k < 16; k++) { const a = lo + (hi - lo) * .382, b = lo + (hi - lo) * .618; if (cost(a) < cost(b)) hi = b; else lo = a; }
  if (cost((lo + hi) / 2) < best) at = (lo + hi) / 2;
  const v = lambert(r1, position(name, d + at), at) || ve, left = len(add(v, ve, -1)) * KMS; return { dv: push(left), days: at, v, left };
}

/* What really happens with a rocket that can give `has` km/s. With enough, it goes where trip() says. Without, it burns everything
   it has in the same direction, falls short, and passes the planet at some distance.
   -> { from, r, v, days, hit, miss (AU), dv } where days is the arrival or the closest pass. */
export function launch(name, d, has) {
  const r = position('Earth', d), plan = trip(name, d); if (plan.dv <= has) return { from: d, r, v: plan.v, days: plan.days, hit: true, miss: 0, dv: plan.dv };
  const ve = velocity('Earth', d), v = add(ve, add(plan.v, ve, -1), leftover(has) / plan.left), gap = t => distance(coast(r, v, t), position(name, d + t));
  let miss = 1e9, at = 0; const end = plan.days * 1.6; for (let k = 20; k <= 400; k++) { const g = gap(end * k / 400); if (g < miss) { miss = g; at = end * k / 400; } }
  return { from: d, r, v, days: at, hit: false, miss, dv: has };
}

/* The push needed on each of n + 1 evenly spaced days. */
export const outlook = (name, d, days, n) => Array.from({ length: n + 1 }, (_, i) => { const at = d + days * i / n; return { d: at, dv: trip(name, at, 26).dv }; });
/* The next best day to leave: the first real dip at or after d. */
export function nextWindow(name, d) {
  const span = lineup(name), n = 90, s = outlook(name, d, span * 1.15, n), low = Math.min(...s.map(p => p.dv)); let i = s.findIndex((p, k) => p.dv < low * 1.06 && (k === n || s[k + 1].dv >= p.dv) && (k > 0 || s[1].dv > p.dv)); if (i < 0) i = s.findIndex(p => p.dv === low);
  let lo = s[Math.max(0, i - 1)].d, hi = s[Math.min(n, i + 1)].d; for (let k = 0; k < 14; k++) { const a = lo + (hi - lo) * .382, b = lo + (hi - lo) * .618; if (trip(name, a).dv < trip(name, b).dv) hi = b; else lo = a; }
  return (lo + hi) / 2;
}

/* What the game's rockets can give, in km/s: just enough for each planet's best days, whatever the year. */
export const ROCKETS = { Mercury: 7, Venus: 3.9, Mars: 4, Jupiter: 7.1, Saturn: 8.3, Uranus: 8.7, Neptune: 9.2 };
