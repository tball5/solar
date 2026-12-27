/* The map's clock. clock.d is days since J2000 (see ephemeris.js). Live means it follows the real clock. */
import { toDays, toMs, DMIN, DMAX } from './ephemeris.js';

/* days per second, slowest first; perPx is how many days one pixel of the date ruler covers */
export const RATES = [
  { v: 1 / 86400, n: 'real time', perPx: 1 / 192 },
  { v: 1 / 24, n: '1 hour/s', perPx: 1 / 192 },
  { v: 1, n: '1 day/s', perPx: .1 },
  { v: 7, n: '1 week/s', perPx: .35 },
  { v: 30.4375, n: '1 month/s', perPx: 2 },
  { v: 365.25, n: '1 year/s', perPx: 15 },
  { v: 3652.5, n: '10 years/s', perPx: 120 }
];
const nowD = () => toDays(Date.now());
export const clock = { d: nowD(), live: true, playing: true, dir: 1, ri: 0 };

export const rate = () => clock.playing ? clock.dir * RATES[clock.ri].v : 0;
export const today = nowD;
export const date = () => new Date(toMs(clock.d));
const clamp = d => Math.min(DMAX, Math.max(DMIN, d));

export function goLive() { Object.assign(clock, { d: nowD(), live: true, playing: true, dir: 1, ri: 0 }); }
/* jump to a moment and hold there; pressing play then runs at a day a second */
export function goTo(d) { Object.assign(clock, { d: clamp(d), live: false, playing: false, dir: 1, ri: 2 }); }
export function scrub(days) { clock.d = clamp(clock.d + days); if (clock.live) leaveLive(false); }
function leaveLive(playing) { clock.live = false; clock.playing = playing; clock.ri = Math.max(clock.ri, 2); }
export function togglePlay() { if (clock.live) leaveLive(false); else clock.playing = !clock.playing; }
export function changeRate(n) { clock.live = false; clock.ri = Math.min(RATES.length - 1, Math.max(0, clock.ri + n)); }
export function reverse() { if (clock.live) leaveLive(true); clock.dir *= -1; }
export function stepClock(dt) {
  if (clock.live) { clock.d = nowD(); return; }
  const d = clock.d + rate() * dt; clock.d = clamp(d);
  if (clock.d !== d) clock.playing = false; /* ran off the end of the data */
}
