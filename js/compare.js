/* Compare mode: two to four worlds side by side, at their real sizes, spinning and tilted as they really do. */
import { S, ctx } from './state.js';
import { PLACES } from './places.js';
import { drawStars } from './deep.js';
import { globe } from './globe.js';
import { speedName } from './clock.js';
import { world, comparable, wide, weight, jump, weightText, heightText, spinText, tiltText, timesEarth, G } from './worlds.js';
import { $, hooks, setMode, select, markMany, toast } from './ui.js';
import { stopPicking } from './measure.js';
import { openSearch } from './search.js';

const MAX = 4, named = n => PLACES.find(p => p.n === n), EARTH = named('Earth');
S.compare = ['Earth', 'Moon', 'Mars', 'Jupiter'].map(named);
let unit = /-(US|LR|MM)$/i.test(navigator.language) ? 'lb' : 'kg', mine = unit === 'lb' ? 150 : 70, turned = 0; /* turned: hours gone by */

/* ---- the table under the globes ---- */
const table = $('cmpTable');
const ROWS = [
  ['Width', p => [wide(p).toLocaleString() + ' km', p === EARTH ? '' : timesEarth(wide(p) / wide(EARTH))]],
  ['One spin', p => { const w = world(p); return [spinText(p), w.host ? 'always facing ' + w.host : p.n === 'Sun' ? 'at its equator' : p === EARTH ? 'sunrise to sunrise: 24' : w.tilt > 90 ? 'backwards' : '']; }],
  ['Tilt', tiltText],
  ['You would weigh', p => { const w = world(p); return [weightText(weight(p, mine), unit), w.g === null ? 'never been weighed' : p === EARTH ? '' : timesEarth(w.g / G)]; }],
  ['You could jump', p => [heightText(world(p).g === null ? null : jump(p), unit), '']]
];
const cell = (tag, text, small) => { const c = document.createElement(tag); c.append(text); if (small) { const s = document.createElement('small'); s.textContent = small; c.append(s); } return c; };
function fill() {
  table.textContent = ''; const list = S.compare, n = list.length, head = table.createTHead().insertRow(), body = table.createTBody();
  for (const p of list) {
    const c = cell('th', ''), b = document.createElement('button'); c.scope = 'col'; b.append(p.n); b.className = 'take'; b.setAttribute('aria-label', 'Take out ' + p.n);
    const x = document.createElement('span'); x.textContent = '\u2715'; b.append(x); b.onclick = () => toggle(p); c.append(b); head.append(c);
  }
  for (const [name, fn] of ROWS) {
    const t = body.insertRow(), h = cell('th', name); h.colSpan = n; h.scope = 'rowgroup'; t.className = 'what'; t.append(h);
    const r = body.insertRow(); for (const p of list) { const [a, b] = fn(p); if (a === 'no surface' || a === 'not known') { const c = cell('td', a, b); c.className = 'none'; r.append(c); } else r.append(cell('td', a, b)); }
  }
  $('cmpAdd').disabled = n >= MAX; markMany(list);
}
export function setCompare(worlds) { S.compare = worlds; if (S.mode === 'compare') fill(); }
export function toggle(p) {
  const list = S.compare;
  if (list.includes(p)) { if (list.length === 1) { toast('Keep at least one. Add another first.'); return; } setCompare(list.filter(q => q !== p)); }
  else if (list.length >= MAX) toast('Four at a time. Take one out first.'); else { const at = p.n === 'Moon' ? list.indexOf(EARTH) + 1 || list.length : list.length; setCompare([...list.slice(0, at), p, ...list.slice(at)]); } /* the moon goes beside Earth */
}
hooks.enterCompare = () => { stopPicking(); fill(); };
/* while comparing, picking a world adds it or takes it out; anything else goes back to the map */
hooks.compare = p => { if (comparable(p)) toggle(p); else { setMode('map', p); select(p); } };
export function compareWith(p) { S.compare = p === EARTH ? [EARTH, named('Mars')] : [EARTH, p]; setMode('compare'); }
const more = hooks.actions; hooks.actions = p => comparable(p) ? [...more(p), [p === EARTH ? 'Compare with Mars' : 'Compare with Earth', () => compareWith(p)]] : more(p);
$('cmpAdd').onclick = openSearch;

/* ---- your weight: stays on this page ---- */
const kilos = $('mine'), swap = $('unit');
const showMine = () => { kilos.value = mine; swap.textContent = unit; swap.setAttribute('aria-label', unit === 'lb' ? 'Pounds. Switch to kilograms' : 'Kilograms. Switch to pounds'); };
kilos.oninput = () => { const v = parseFloat(kilos.value); if (v > 0 && v < 5000) { mine = v; fill(); } };
kilos.onblur = showMine;
swap.onclick = () => { mine = Math.round(unit === 'lb' ? mine / 2.20462 : mine * 2.20462); unit = unit === 'lb' ? 'kg' : 'lb'; showMine(); fill(); };
showMine();

/* ---- how fast they spin here: 10 minutes to 10 days every second ---- */
const SLOW = 1 / 144, SPAN = Math.log(1440), slide = $('spin'), speedAt = v => SLOW * Math.exp(v / 1000 * SPAN);
for (const [n, d] of [['hour', 1 / 24], ['day', 1], ['week', 7]]) { const t = document.createElement('span'); t.textContent = n; t.style.setProperty('--at', Math.log(d / SLOW) / SPAN); $('spinMarks').append(t); }
function showSpin() { const name = speedName(speedAt(+slide.value)); slide.style.setProperty('--at', slide.value / 1000); slide.setAttribute('aria-valuetext', name); $('spinOut').textContent = name; }
slide.oninput = showSpin; slide.value = 340; showSpin();

/* ---- drawing ---- */
export function drawCompare(now, dt) {
  const { W, H, compare: list } = S, box = $('compare'), n = list.length, v = speedAt(+slide.value) * 24, at = box.getBoundingClientRect(), beside = at.left > W * .3; turned += v * dt;
  ctx.fillStyle = '#05070F'; ctx.fillRect(0, 0, W, H); drawStars(now);
  const top = S.headH + 6, bottom = beside ? H - 8 : at.top - 6, x0 = beside ? 14 : at.left + 12, wide0 = beside ? at.left - 28 : at.width - 24, col = wide0 / n, high = bottom - top;
  const both = high > 210, split = both ? top + high * .5 : top, cx = i => x0 + col * (i + .5);
  const note = (t, y) => { ctx.textAlign = 'left'; ctx.font = '11px "Space Grotesk",sans-serif'; ctx.fillStyle = 'rgba(170,180,205,.65)'; ctx.fillText(t, x0, y); };
  if (both) {
    note('Real sizes', top + 14); const y = top + 20 + (split - top - 20) / 2, room = (split - top - 26) / 2;
    const k = Math.min(...list.map(p => Math.min(col * .47 / (p.n === 'Saturn' ? 2.23 : 1), room / (p.n === 'Sun' ? 1.1 : 1)) / wide(p)));
    list.forEach((p, i) => {
      const r = Math.max(wide(p) * k, .7), w = world(p); globe(p, cx(i), y, r, { spin: turned / w.h, tilt: w.tilt, blur: 1, axis: false });
      if (r < 5) { ctx.strokeStyle = 'rgba(242,194,114,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx(i), y, 9, 0, 6.283); ctx.stroke(); }
    });
  }
  note(both ? 'Up close: spin and tilt' : 'Spin and tilt, not to size', split + 14);
  const y = split + 18 + (bottom - split - 18) / 2, R = Math.min(col * .4, (bottom - split - 18) / 2 / 1.36);
  list.forEach((p, i) => { const w = world(p); globe(p, cx(i), y, p.n === 'Saturn' ? Math.min(R, col * .47 / 1.95) : R, { spin: turned / w.h, tilt: w.tilt, blur: Math.min(1, Math.max(0, v / w.h - 1.2)) }); });
}
