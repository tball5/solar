/* The map's clock. clock.d is days since J2000 (see ephemeris.js). Live means it follows the real clock. */
import { toDays, toMs, DMIN, DMAX } from './ephemeris.js';

/* The speed slider: at is how far along it (0 to 1), v is days per second there, and perPx is how many days one
   pixel of the date ruler covers. Between stops both grow smoothly, with the most room where planets move nicely. */
export const STOPS = [
  { at: 0, v: 1 / 86400, perPx: 1 / 192 },
  { at: .1, v: 1 / 24, perPx: 1 / 192 },
  { at: .26, v: 1, perPx: .1, n: 'day' },
  { at: .48, v: 7, perPx: .35, n: 'week' },
  { at: .67, v: 30.4375, perPx: 2, n: 'month' },
  { at: .88, v: 365.25, perPx: 15, n: 'year' },
  { at: 1, v: 3652.5, perPx: 120 }
];
const SLOWEST = STOPS[0].v, FASTEST = STOPS[STOPS.length - 1].v, DAY = 1;
function between(from, x, to) {
  const i = Math.max(1, STOPS.findIndex((s, k) => k && from(s) >= x)), a = STOPS[i - 1], b = STOPS[i], k = (x - from(a)) / (from(b) - from(a));
  return to(a) + (to(b) - to(a)) * k;
}
export const speedAt = at => at >= 1 ? FASTEST : at <= 0 ? SLOWEST : Math.exp(between(s => s.at, at, s => Math.log(s.v)));
export const sliderAt = v => v >= FASTEST ? 1 : v <= SLOWEST ? 0 : between(s => Math.log(s.v), Math.log(v), s => s.at);
export const rulerScale = v => Math.exp(between(s => Math.log(s.v), Math.log(Math.min(FASTEST, Math.max(SLOWEST, v))), s => Math.log(s.perPx)));
export function speedName(v) {
  if (v < 1.5 / 86400) return 'real time';
  const [n, w] = v < 1 / 1440 ? [v * 86400, 'sec'] : v < 1 / 24 ? [v * 1440, 'min'] : v < .99 ? [v * 24, 'hour'] : v < 30 ? [v, 'day'] : v < 365 ? [v / 30.4375, 'month'] : [v / 365.25, 'year'];
  const r = n < 9.95 ? Math.round(n * 10) / 10 : Math.round(n);
  return r + ' ' + w + (r === 1 || n > 0 && w.length === 3 && w !== 'day' ? '' : 's') + '/s';
}
const nowD = () => toDays(Date.now());
export const clock = { d: nowD(), live: true, playing: true, dir: 1, v: SLOWEST };

export const rate = () => clock.playing ? clock.dir * clock.v : 0;
export const today = nowD;
export const date = () => new Date(toMs(clock.d));
const clamp = d => Math.min(DMAX, Math.max(DMIN, d));

export function goLive() { Object.assign(clock, { d: nowD(), live: true, playing: true, dir: 1, v: SLOWEST }); }
/* jump to a moment and hold there; pressing play then runs at a day a second */
export function goTo(d) { Object.assign(clock, { d: clamp(d), live: false, playing: false, dir: 1, v: DAY }); }
export function scrub(days) { clock.d = clamp(clock.d + days); if (clock.live) leaveLive(false); }
function leaveLive(playing) { clock.live = false; clock.playing = playing; clock.v = Math.max(clock.v, DAY); }
export function togglePlay() { if (clock.live) leaveLive(false); else clock.playing = !clock.playing; }
/* at: 0 to 1 along the slider. Moving it always sets time running, so the effect shows at once */
export function setSpeed(at) { clock.live = false; clock.playing = true; clock.v = speedAt(at); }
export const nudgeSpeed = n => setSpeed(sliderAt(clock.v) + n * .04);
export function reverse() { if (clock.live) leaveLive(true); clock.dir *= -1; }
export function stepClock(dt) {
  if (clock.live) { clock.d = nowD(); return; }
  const d = clock.d + rate() * dt; clock.d = clamp(d);
  if (clock.d !== d) clock.playing = false; /* ran off the end of the data */
}
