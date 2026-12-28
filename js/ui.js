/* Panels, buttons and readouts. */
import { S, cam, tgt, applyScale, solve, moonOffset, MAXZ, sunAU, gapAU, realAt, day, reduced } from './state.js';
import { PL, SUN, HALLEY } from './bodies.js';
import { AU_KM, LIGHT_AU_PER_DAY, distance } from './ephemeris.js';
import { flying } from './craft.js';
import { ROCKETS } from './transfer.js';
import { clock, goLive } from './clock.js';
import { inLineup } from './places.js';
import { home, flyTo, insets, phone, face } from './camera.js';
import { fitTrue, centerTrue } from './lineup.js';
import { link } from './share.js';
import { setSound, sounding } from './sound.js';
import { photosWork, trouble, hasPhoto } from './photo.js';

export const $ = id => document.getElementById(id);
const panel = $('panel'), openPanel = $('openPanel'), ctrl = $('ctrl'), ctrlBtn = $('ctrlBtn'), chips = $('chips'), tbar = $('tbar');
const EARTH = PL.find(p => p.n === 'Earth');

/* ---- text ---- */
/* world px from the sun -> AU. Compressed mode is sqrt out to the heliopause (120 AU), while the
   Oort cloud (2000 AU) and beyond are always linear, so bridge the gap between the two. */
function pxToAU(px) { const R = px / 64, k = Math.sqrt(120); if (S.dist === 'true' || R >= 2000) return R; return R < k ? R * R : 120 + (R - k) * 1880 / (2000 - k); }
export function auToPx(au) { const k = Math.sqrt(120); if (S.dist === 'true' || au >= 2000) return au * 64; return 64 * (au < 120 ? Math.sqrt(au) : k + (au - 120) * (2000 - k) / 1880); }
export function viewAU() { const c = Math.hypot(cam.x, cam.y, cam.h), h = S.W / 2 / cam.z; return h > c ? pxToAU(c + h) + pxToAU(h - c) : pxToAU(c + h) - pxToAU(c - h); }
export function fmtDist(au) {
  if (au < .01) return Number((au * AU_KM).toPrecision(2)).toLocaleString() + ' km';
  if (au < 1) return Number((au * AU_KM / 1e6).toPrecision(2)) + ' million km';
  if (au < 2e4) return (au < 10 ? au.toFixed(1) : Math.round(au).toLocaleString()) + ' AU';
  const ly = au / 63241;
  return ly < 10 ? ly.toFixed(1) + ' ly' : ly < 2e4 ? Math.round(ly).toLocaleString() + ' ly' : ly < 1e6 ? (Math.round(ly / 1000) * 1000).toLocaleString() + ' ly' : (ly / 1e6).toFixed(1) + ' million ly';
}
export function lightTime(s) {
  if (s < 90) return s.toFixed(1) + ' s'; if (s < 3600) { const r = Math.round(s); return Math.floor(r / 60) + ' min ' + r % 60 + ' s'; } const m = Math.round(s / 60);
  if (m < 2880) return Math.floor(m / 60) + ' h ' + m % 60 + ' min'; const y = s / 31557600;
  return y < 1 ? Math.round(m / 1440) + ' days' : y < 100 ? y.toFixed(1) + ' years' : y < 1e6 ? Number(y.toPrecision(3)).toLocaleString() + ' years' : (y / 1e6).toFixed(1) + ' million years';
}
const tiltWord = d => { return d === 0 ? 'north' : d < 90 ? 'above' : d === 90 ? 'edge-on' : d === 180 ? 'south' : 'below'; };
const sizeWord = () => S.unified ? 'unified' : S.sizeS === 1 ? 'true ratio' : S.sizeS === 0 ? 'exaggerated' : Math.round(S.sizeS * 100) + '% true';
export function updHud() {
  if (S.mode !== 'map') return;
  let s = '<span class="scale">' + (S.dist === 'true' ? 'true distance' : 'compressed \u221aAU') + (S.unified ? ' \u00b7 unified' : '') + ' \u00b7 view \u2248 ' + fmtDist(viewAU()) + '<br></span>';
  const p = S.sel;
  if (p && p.pair) s += '<b>' + p.n + '</b>';
  else if (p && p.n && p !== SUN && !p.region) {
    s += '<b>' + p.n + '</b> \u00b7 ';
    if (p.ly) s += (p.ly < 1e6 ? p.ly.toLocaleString() : p.ly / 1e6 + ' million') + ' light-years away';
    else if (p.craft && !flying(p, day)) s += 'launches ' + p.launched;
    else if (p.near) s += (Math.round(gapAU(p, p.nearBody) * AU_KM / 1000) * 1000).toLocaleString() + ' km from ' + p.near;
    else if (p.host) { const o = moonOffset(p); s += (Math.round(Math.hypot(o.x, o.y, o.z) / p.a * p.ak / 1000) * 1000).toLocaleString() + ' km from ' + p.host; }
    else s += sunAU(p).toFixed(2) + ' AU from sun' + (p === EARTH ? '' : '<br>' + gapAU(p, EARTH).toFixed(2) + ' AU from Earth');
  }
  showAngles();
  $('hud').innerHTML = s;
  for (const [el, fn] of live) { const t = fn(); if (el.textContent !== t) el.textContent = t; }
}

/* ---- fact panel ---- */
export function openFacts(o) { panel.classList.toggle('hidden', !o); openPanel.classList.toggle('show', !o); if (o && phone()) setCtrl(false); insets(); }
/* what other parts of the page add: extra buttons on fact cards, and what to do with the next thing picked */
/* compare, enterCompare: Compare mode. open: show a view from a link. */
/* leave: something else needs the panel, so close Launch a probe. aim: it decides what picking does. frame: what Reset does. */
export const hooks = { leave: null, aim: null, frame: null, actions: () => [], pick: null, compare: null, enterCompare: null, open: null, tours: () => [] };
let live = []; /* numbers on the open card that keep changing */
/* title, text and stats are our own strings, never anything from a link or an input. A stat can be a function, to keep it up to date. */
export function card({ title, tag = '', text, stats, actions = [] }, open = true) {
  if (open && hooks.leave) hooks.leave();
  panel.innerHTML = '<button class="x" aria-label="Close panel">\u2715</button><h2>' + title + '<small>' + tag + '</small></h2><p>' + text + '</p>'
    + (stats.length ? '<div class="stats">' + stats.map(kv => '<div class="stat"><span>' + kv[0] + '</span><b>' + (typeof kv[1] === 'function' ? kv[1]() : kv[1]) + '</b></div>').join('') + '</div>' : '') + '<div class="acts"></div>';
  const cells = panel.querySelectorAll('.stat b'); live = stats.map((kv, i) => [cells[i], kv[1]]).filter(x => typeof x[1] === 'function');
  panel.scrollTop = 0;
  panel.querySelector('.x').onclick = () => openFacts(false);
  for (const [label, fn] of actions) { const b = document.createElement('button'); b.textContent = label; b.onclick = fn; panel.lastChild.append(b); }
  openFacts(open);
}
function craftStats(p) {
  const au = () => gapAU(p, EARTH), up = fn => () => flying(p, day) ? fn() : 'not launched yet', km = v => v < .1 ? (Math.round(v * AU_KM / 1000) * 1000).toLocaleString() + ' km' : v.toFixed(2) + ' AU';
  return [...p.f, ['From Earth', up(() => km(au()))], ['From the sun', up(() => km(sunAU(p)))], ['Radio signal takes', up(() => lightTime(au() / LIGHT_AU_PER_DAY * 86400))],
    ['Speed', up(() => (distance(realAt(p, day + .01), realAt(p, day - .01)) / .02 * AU_KM / 86400).toFixed(1) + ' km/s')]];
}
const showFacts = p => card({ title: p.n, tag: p.tag, text: p.desc, stats: p.craft ? craftStats(p) : p.f, actions: hooks.actions(p) });
const showOverview = open => card({
  title: 'The solar system',
  text: 'Everything here is where it really is at the time shown below. Click any planet to fly to it, or search for a moon, spacecraft, star or galaxy. Drag the speed slider to set everything moving, or tap the date to jump to any day. Distances are compressed so the whole map fits; \u201cTrue distance\u201d in Controls shows how empty it really is.',
  stats: [['Age', '4.6 billion yr'], ['Planets', '8 + 6 dwarfs'], ['Known moons', '450+'], ['Belt asteroids', '1.3 million+'], ['Spacecraft', '7, in Controls'], ['Light, sun\u2192Eris', '9.4 hours']],
  actions: hooks.tours()
}, open);
openPanel.onclick = () => panel.childElementCount ? openFacts(true) : showOverview(true);

/* ---- choosing a body ---- */
const chipEls = [SUN, ...PL.flatMap(p => p === EARTH ? [p, ...p.moons] : [p]), HALLEY].map(p => {
  const b = document.createElement('button'); b.className = 'chip' + (p === HALLEY ? ' noLineup' : p.host ? ' onlyCompare' : p.n in ROCKETS ? ' goal' : ''); b.textContent = p.n; b.onclick = () => select(p); chips.append(b);
  return { p, el: b };
});
export function mark(p) {
  S.sel = p;
  for (const c of chipEls) {
    const on = c.p === p; c.el.classList.toggle('active', on);
    if (on && c.el.offsetWidth) chips.scrollTo({ left: c.el.offsetLeft - chips.offsetLeft - (chips.clientWidth - c.el.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' });
  }
}
/* highlight everything being compared */
export function markMany(list) { for (const c of chipEls) c.el.classList.toggle('active', list.includes(c.p)); }
export function peek(p) { mark(p); showFacts(p); }
export function select(p) {
  if (hooks.pick) { hooks.pick(p); return; }
  if (hooks.aim && hooks.aim(p)) return;
  if (S.mode === 'compare') { hooks.compare(p); return; }
  if (p.craft) {
    if (!flying(p, clock.d)) { goLive(); solve(clock.d); toast(p.n + ' hadn\u2019t launched yet, so this is today'); }
  }
  if (p.zone) setZone(true);
  if (S.moonsOf && S.moonsOf !== p) S.moonsOf = null;
  if (S.mode === 'true' && !inLineup(p)) setMode('map', p);
  if (p.trueDist) setScale('true', S.unified);
  peek(p); if (S.mode === 'map') flyTo(p); else centerTrue(p);
}
/* flat: also look straight down again */
export function reset(flat = true) { if (hooks.frame && hooks.frame()) return; mark(null); S.guest = S.moonsOf = null; S.flown = null; S.follow = false; if (flat) face(0, 0); showOverview(!phone()); home(); }

/* ---- controls ---- */
export function setCtrl(o) { ctrl.classList.toggle('hidden', !o); ctrlBtn.classList.toggle('on', o); ctrlBtn.setAttribute('aria-expanded', o); if (o && phone()) openFacts(false); insets(); }
ctrlBtn.onclick = () => setCtrl(ctrl.classList.contains('hidden'));

export function setMode(m, next) {
  const was = S.mode; S.mode = m; document.body.classList.toggle('lineup', m !== 'map'); document.body.classList.toggle('compare', m === 'compare');
  if (m === 'compare') hooks.enterCompare(); else if (was === 'compare') mark(S.sel);
  insets();
  $('mapTab').classList.toggle('on', m === 'map'); $('lineupTab').classList.toggle('on', m === 'true'); $('compareTab').classList.toggle('on', m === 'compare');
  if (m === 'true') fitTrue(); else if (m === 'map' && !next && S.sel && S.sel !== S.flown) flyTo(S.sel);
  updHud();
}
const pick = m => { setMode(m); if (phone()) setCtrl(false); };
$('mapTab').onclick = () => pick('map');
$('lineupTab').onclick = () => pick('true');
$('compareTab').onclick = () => pick('compare');

/* phones have no room for a second row of buttons, so the view switch and Share live in Controls there.
   Everywhere else the Controls button sits on the left under the title, right above the menu it opens. */
const narrow = window.matchMedia('(max-width:640px)'), views = $('views'), shareBtn = $('shareBtn'), header = document.querySelector('header'), sliders = document.querySelector('.sliders'), scales = $('uniBtn').parentNode;
function arrange() {
  if (narrow.matches) { ctrl.prepend(views); $('last').append(shareBtn); header.append(ctrlBtn); scales.after(sliders); }
  else { $('searchBtn').before(views); header.append(shareBtn); header.after(ctrlBtn); ctrl.prepend(sliders); }
  insets(); more();
}
/* the menu scrolls on a phone: fade its last line while there is more below */
function more() { ctrl.classList.toggle('more', ctrl.scrollHeight - ctrl.scrollTop - ctrl.clientHeight > 8); }
ctrl.addEventListener('scroll', more, { passive: true }); new ResizeObserver(more).observe(ctrl);
narrow.addEventListener('change', arrange); arrange();

/* the only way to change scale: unified always implies true distances */
export function setScale(dist, uni) {
  if (dist === S.dist && uni === S.unified) return;
  S.dist = dist; S.unified = uni; applyScale();
  $('compTab').classList.toggle('on', dist === 'compressed'); $('trueDistTab').classList.toggle('on', dist === 'true'); $('uniBtn').classList.toggle('on', uni);
  $('size').disabled = uni; $('sizeOut').textContent = sizeWord();
  tgt.z = Math.min(tgt.z, MAXZ()); if (!(S.follow && S.sel)) home(); updHud();
}
$('uniBtn').onclick = () => setScale('true', !S.unified);
$('compTab').onclick = () => setScale('compressed', false);
$('trueDistTab').onclick = () => setScale('true', S.unified);

export function setCraft(on) { S.craft = on; if (!on) S.guest = null; $('craftBtn').classList.toggle('on', on); $('craftBtn').setAttribute('aria-pressed', on); }
export function setMoons(on) { S.moons = on; S.moonsOf = null; $('moonsBtn').classList.toggle('on', on); $('moonsBtn').setAttribute('aria-pressed', on); }
/* switched on by hand: move so they can be seen, or say how to */
export function toggleMoons() {
  setMoons(!S.moons); const p = S.sel && (S.sel.moons ? S.sel : S.sel.planet); if (S.mode !== 'map') return;
  if (S.moons && !p) toast('Moons on. Pick a planet to see them.'); else if (p) { if (S.moons && phone()) setCtrl(false); if (S.follow && S.sel.moons) flyTo(S.sel); }
}
$('moonsBtn').onclick = toggleMoons;
export function setZone(on) { S.zone = on; $('zoneBtn').classList.toggle('on', on); $('zoneBtn').setAttribute('aria-pressed', on); }
export function setReal(on) {
  if (on && !photosWork()) { toast('This browser can\u2019t show realistic planets.'); on = false; }
  S.real = on; $('realBtn').classList.toggle('on', on); $('realBtn').setAttribute('aria-pressed', on); $('credit').hidden = !on;
}
trouble.say = () => toast('Couldn\u2019t load the planet pictures. Check your connection.');
/* switched on by hand: show something for it */
export function toggleReal() {
  setReal(!S.real); if (!S.real || S.mode !== 'map') return;
  if (!hasPhoto(S.sel)) toast('Now pick a planet to see it up close.'); else if (S.sel.vr * cam.z < 40) { if (phone()) setCtrl(false); flyTo(S.sel); }
}
$('realBtn').onclick = toggleReal;
export function toggleSound() {
  const on = setSound(!sounding()); $('soundBtn').classList.toggle('on', on); $('soundBtn').setAttribute('aria-pressed', on);
  if (on) toast('Sound on. Zoom to change it.');
}
$('soundBtn').onclick = toggleSound;
$('craftBtn').onclick = () => setCraft(!S.craft);
$('zoneBtn').onclick = () => setZone(!S.zone);

let angles = -1;
/* keep the slider in step with tilting by hand */
function showAngles() {
  const t = Math.round(S.tilt); if (t === angles) return; angles = t;
  if (+$('tilt').value !== t) $('tilt').value = t;
  tbar.style.setProperty('--at', t / 180); tbar.setAttribute('aria-valuenow', t); tbar.setAttribute('aria-valuetext', $('tsay').textContent = t + '\u00b0 ' + tiltWord(t));
  $('tiltOut').textContent = t + '\u00b0 ' + tiltWord(t);
}
export function exaggerate(v) { S.sizeS = 1 - v / 100; applyScale(); $('size').value = v; $('sizeOut').textContent = sizeWord(); }
/* Phones have it upright on the right, under the zoom bar: from above at the top, from below at the bottom. */
const tiltTo = v => { S.tilt = Math.min(180, Math.max(0, v)); showAngles(); };
{
  const to = e => { const r = tbar.getBoundingClientRect(), v = (e.clientY - r.top) / r.height * 180; tiltTo(Math.abs(v - 90) < 3 ? 90 : v); }, hold = on => tbar.classList.toggle('held', on); /* edge-on is easy to land on */
  tbar.addEventListener('pointerdown', e => { tbar.setPointerCapture(e.pointerId); hold(true); to(e); });
  tbar.addEventListener('pointermove', e => { if (tbar.classList.contains('held')) to(e); });
  for (const t of ['pointerup', 'pointercancel']) tbar.addEventListener(t, () => hold(false));
  tbar.addEventListener('keydown', e => { const d = { ArrowUp: -5, ArrowDown: 5, PageUp: -30, PageDown: 30 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); tiltTo(S.tilt + d); });
}
$('tilt').addEventListener('input', e => { S.tilt = +e.target.value; showAngles(); });
$('size').addEventListener('input', e => exaggerate(+e.target.value));
$('resetBtn').onclick = () => { if (S.mode === 'true') fitTrue(); else reset(); };

/* hide everything but space */
export function setZen(o) { document.body.classList.toggle('zen', o); insets(); }
$('zenBtn').onclick = () => setZen(true);
$('unzen').onclick = () => setZen(false);
export const showKeys = () => card({
  title: 'Keyboard shortcuts', text: 'You can also drag to move, right-drag to turn, and scroll to zoom.',
  stats: [['Search', '/'], ['Play or pause', 'Space'], ['Slower, faster', '[ \u2003 ]'], ['Back to live', 'L'], ['Zoom', '+ \u2003 \u2212'], ['Turn and tilt', 'Arrow keys'], ['View from the top', 'T'], ['Planets, Mercury to Pluto', '1 to 9'], ['Sun', '0'], ['Unified scale', 'U'], ['Measure a distance', 'M'], ['Spacecraft', 'C'], ['Moons', 'O'], ['Habitable zone', 'Z'], ['Realistic planets', 'P'], ['Guided tours', 'G'], ['Compare worlds', 'V'], ['Launch a probe', 'B'], ['Save a picture', 'I'], ['Sound', 'S'], ['Hide everything', 'H'], ['Reset', 'R']]
});
$('keysBtn').onclick = showKeys;

/* ---- sharing ---- */
let toastTimer;
export function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600); }
export async function share(url) {
  if (phone() && navigator.share) { try { await navigator.share({ title: document.title, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch { window.prompt('Copy this link', url); }
}
$('shareBtn').onclick = () => share(link());
