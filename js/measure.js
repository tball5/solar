/* The ruler: the real distance between any two things, and a pulse of light sent across it. */
import { S, ctx, bodyPos, realAt, day, reduced } from './state.js';
import { PL } from './bodies.js';
import { AU_KM, LIGHT_AU_PER_DAY, distance } from './ephemeris.js';
import { w2s, flyTo, phone } from './camera.js';
import { label, MONO, CHOSEN } from './labels.js';
import { $, hooks, card, mark, setMode, setCraft, fmtDist, lightTime, toast, openFacts } from './ui.js';

const EARTH = PL.find(p => p.n === 'Earth');
export const measurable = p => !!p && !p.region && !p.wide && !p.pair;
const the = n => ['Moon', 'Sun', 'Webb telescope'].includes(n) ? 'the ' + n.replace(/^[MS]/, c => c.toLowerCase()) : n;
const cap = s => s[0].toUpperCase() + s.slice(1);

/* ---- choosing two things ---- */
let from = null;
export function startMeasure(p) {
  if (S.mode === 'true') setMode('map', true);
  from = measurable(p) ? p : EARTH; pulse = null;
  $('pickMsg').textContent = `From ${the(from.n)} to\u2026 pick anything on the map, or search.`; $('pick').classList.remove('hidden');
  if (phone()) openFacts(false);
  hooks.pick = q => {
    if (!measurable(q) || q === from) { toast(q === from ? 'Pick something else to measure to' : 'That one is a whole region, so pick a single thing'); return; }
    const a = from; stopPicking(); measure(a, q);
  };
}
export function stopPicking() { const was = !!from; from = null; hooks.pick = null; $('pick').classList.add('hidden'); return was; }
$('pickStop').onclick = stopPicking;
hooks.actions = p => measurable(p) ? [['Measure a distance from here', () => startMeasure(p)]] : [];

/* ---- the measurement: something the camera can follow, like any body ---- */
export function measure(a, b) {
  pulse = null; if (a.craft || b.craft) setCraft(true);
  const pair = {
    n: `${cap(the(a.n))} to ${the(b.n)}`, pair: true, ends: [a, b],
    get at() { const p = bodyPos(a), q = bodyPos(b); return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, z: (p.z + q.z) / 2 }; },
    get span() { const p = bodyPos(a), q = bodyPos(b); return Math.max(1.5 * Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z), 3 * Math.max(a.vr || 0, b.vr || 0), 1e-6); }
  };
  mark(pair); show(pair); flyTo(pair);
}
export const gap = (pair, d = day) => distance(realAt(pair.ends[0], d), realAt(pair.ends[1], d));
const seconds = pair => gap(pair) / LIGHT_AU_PER_DAY * 86400;
/* km/s, positive when they are moving apart */
function speed(pair) { const h = .01; return (gap(pair, day + h) - gap(pair, day - h)) / (2 * h) * AU_KM / 86400; }
function km(au) { const k = au * AU_KM; return k < 1e6 ? (Math.round(k / 100) * 100).toLocaleString() + ' km' : k < 1e9 ? (k / 1e6).toFixed(1) + ' million km' : k < 1e12 ? (k / 1e9).toFixed(2) + ' billion km' : (k / 1e12).toLocaleString(undefined, { maximumSignificantDigits: 3 }) + ' trillion km'; }
function times(n) { const [k, w] = n < 1e6 ? [1, ''] : n < 1e9 ? [1e6, ' million'] : n < 1e12 ? [1e9, ' billion'] : [1e12, ' trillion']; return Number((n / k).toPrecision(2)).toLocaleString() + w; }
function show(pair) {
  const far = pair.ends.some(p => p.ly), s = seconds(pair), stats = [['Distance', () => far ? fmtDist(gap(pair)) : gap(pair) < .01 ? km(gap(pair)) : gap(pair).toFixed(3) + ' AU'], ['Light takes', () => lightTime(seconds(pair))]];
  if (!far && gap(pair) >= .01) stats.push(['In km', () => km(gap(pair))]);
  if (!far) stats.push(['Right now', () => { const v = speed(pair); return Math.abs(v) < .05 ? 'holding steady' : (v < 0 ? 'closing at ' : 'parting at ') + Math.abs(v).toFixed(1) + ' km/s'; }]);
  stats.push(['Light pulse', () => pulse ? pulse.done ? 'arrived after ' + lightTime(pulse.T) : pulse.real ? 'at its real speed' : times(pulse.T / pulse.secs) + '\u00d7 real speed' : 'not sent yet']);
  const actions = [['Send a pulse of light', () => send(pair, false)]];
  if (s > QUICK && s < 5400) actions.push(['At real speed', () => send(pair, true)]);
  actions.push(['Measure something else', () => startMeasure(pair.ends[0])]);
  card({ title: pair.n, text: 'This is the real distance at the time shown below' + (far || S.unified || S.dist === 'true' ? '.' : ', even though the map squeezes it to fit.') + ' Nothing can cross it faster than light.', stats, actions });
}

/* ---- the pulse: real speed for short hops, sped up for long ones ---- */
const QUICK = 8; let pulse = null;
function send(pair, real) {
  const T = seconds(pair); real = real || T <= QUICK;
  pulse = { pair, T, real, secs: real ? T : 6 + 1.1 * Math.log10(T / QUICK), t: 0, done: false, after: 0 };
  if (phone()) openFacts(false);
}
/* called every frame, on top of the map and under the names */
export function drawMeasure(dt) {
  const pair = S.sel; if (!pair || !pair.pair) { pulse = null; return; }
  const [a, b] = pair.ends.map(p => { const w = bodyPos(p); return w2s(w.x, w.y, w.z); }), L = Math.hypot(b.x - a.x, b.y - a.y);
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(242,194,114,.16)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  ctx.strokeStyle = 'rgba(242,194,114,.85)'; ctx.lineWidth = 1.2; ctx.setLineDash([5, 6]); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
  const text = gap(pair) < .01 ? km(gap(pair)) : fmtDist(gap(pair));
  /* beside the line, so it stays readable at any angle */
  if (L > 40) label(text, (a.x + b.x) / 2 + (Math.abs(b.y - a.y) > Math.abs(b.x - a.x) ? 52 : 0), (a.y + b.y) / 2 - (Math.abs(b.y - a.y) > Math.abs(b.x - a.x) ? -4 : 12), 'rgb(242,194,114)', CHOSEN - 1, { font: MONO, below: 28 });
  if (pulse && pulse.pair === pair) {
    pulse.t = Math.min(1, pulse.t + dt / pulse.secs);
    const at = k => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }), p = at(pulse.t);
    if (!pulse.done) {
      const q = at(Math.max(0, pulse.t - Math.min(.25, 90 / Math.max(L, 1)))), g = ctx.createLinearGradient(q.x, q.y, p.x, p.y); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.95)');
      ctx.strokeStyle = g; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      const h = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 16); h.addColorStop(0, 'rgba(255,255,255,1)'); h.addColorStop(.25, 'rgba(255,240,205,.8)'); h.addColorStop(1, 'rgba(255,220,150,0)');
      ctx.fillStyle = h; ctx.beginPath(); ctx.arc(p.x, p.y, 16, 0, 6.283); ctx.fill();
      label(lightTime(pulse.t * pulse.T), p.x, p.y + 30, '#fff', CHOSEN, { font: MONO });
      if (pulse.t >= 1) pulse.done = true;
    } else if ((pulse.after += dt) < 1.2 && !reduced) { ctx.strokeStyle = `rgba(255,240,205,${.8 * (1 - pulse.after / 1.2)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y, 8 + pulse.after * 34, 0, 6.283); ctx.stroke(); }
  }
  ctx.restore();
}
