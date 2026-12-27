/* Launch a probe: pick a planet, pick a day, and see whether a real rocket would get there. The maths is in transfer.js. */
import { S, tgt, solve } from './state.js';
import { PL } from './bodies.js';
import { clock, goTo } from './clock.js';
import { toMs, position, distance, DMIN, DMAX, AU_KM } from './ephemeris.js';
import { launch, nextWindow, outlook, lineup, halfLap, ROCKETS } from './transfer.js';
import { probe, probeAt } from './probe.js';
import { freeSide, insets, face, phone } from './camera.js';
import { $, hooks, mark, setMode, setScale, setCraft, setZone, setCtrl, setZen, openFacts, exaggerate } from './ui.js';
import { stopPicking } from './measure.js';
import { link } from './share.js';

const box = $('launch'), slide = $('leave'), chart = $('need'), go = $('goBtn'), best = $('bestBtn'), EARTH = PL.find(p => p.n === 'Earth');
const DAY_NAME = { year: 'numeric', month: 'short', day: 'numeric' }, day = d => new Date(toMs(d)).toLocaleDateString(undefined, DAY_NAME);
const far = au => { const km = au * AU_KM; return km < 1e6 ? (Math.round(km / 1e4) * 1e4).toLocaleString() + ' km' : km < 1e9 ? Math.round(km / 1e6) + ' million km' : (km / 1e9).toFixed(1) + ' billion km'; };
const howLong = d => d < 700 ? Math.round(d) + ' days' : (d / 365.25).toFixed(1) + ' years';
/* where: 'ready' to choose a day, 'flying', or 'done' */
let on = false, where = 'ready', to = null, from = 0, span = 1, curve = [], saved = null, chosenDay = 0;
export const launching = () => on;

const picks = Object.keys(ROCKETS).map(n => { const p = PL.find(q => q.n === n), b = document.createElement('button'); b.className = 'chip'; b.textContent = n; b.onclick = () => aimAt(p); $('targets').append(b); return { p, b }; });

export function openLaunch(p) {
  if (!on) {
    stopPicking(); setZen(false); saved = { hash: link(), clock: { ...clock }, facts: !$('panel').classList.contains('hidden'), ctrl: !$('ctrl').classList.contains('hidden') };
    if (S.mode !== 'map') setMode('map', true); setCtrl(false); setCraft(false); setZone(false); exaggerate(0); setScale('compressed', false); mark(null); S.guest = null; S.flown = null; S.follow = false; face(0, 0);
    on = true; document.body.classList.add('launching'); box.classList.remove('hidden'); insets();
  }
  aimAt(p && ROCKETS[p.n] ? p : PL.find(q => q.n === 'Mars'), true);
}
export function closeLaunch(back = true) {
  if (!on) return; on = false; probe.flight = null; probe.off = false; document.body.classList.remove('launching'); box.classList.add('hidden');
  if (back) { hooks.open(saved.hash); if (!saved.clock.live) Object.assign(clock, saved.clock); openFacts(saved.facts && !phone()); if (saved.ctrl && !phone()) setCtrl(true); }
  insets();
}
/* tapping a planet on the map picks it */
export function tapped(p) { if (where !== 'flying' && ROCKETS[p.n] && p !== to) aimAt(p); }

/* first: start from the date on the map, otherwise keep the day already chosen */
function aimAt(p, first) {
  const at = first || !chosenDay ? saved.clock.d : chosenDay; to = p; span = lineup(p.n) * 1.15;
  from = Math.max(DMIN + 1, Math.min(at, DMAX - span - 3.4 * halfLap(p.n)));
  curve = outlook(p.n, from, span, 80);
  for (const c of picks) { c.b.classList.toggle('active', c.p === p); if (c.p === p) $('targets').scrollTo({ left: c.b.offsetLeft - ($('targets').clientWidth - c.b.offsetWidth) / 2 }); }
  slide.max = Math.round(span); slide.value = 0; ready(from);
  /* both orbits in view */
  mark(null); S.follow = false; S.interacted = true; Object.assign(tgt, { x: 0, y: 0, h: 0, z: freeSide() * .43 / Math.max(EARTH.apx, p.apx) });
}
const slot = d => Math.min(1, Math.max(0, (d - from) / span));
function ready(d) {
  where = 'ready'; chosenDay = d; goTo(d); solve(d); slide.style.setProperty('--at', slot(d)); slide.value = Math.round(d - from);
  probe.off = false; probe.flight = { ...launch(to.n, d, ROCKETS[to.n]), planet: to, earth: EARTH }; const f = probe.flight; probe.note = to.n + ' on ' + day(d + f.days);
  slide.setAttribute('aria-valuetext', day(d) + (f.hit ? ', reaches ' : ', falls short of ') + to.n);
  $('leaveOut').textContent = day(d);
  say(f.hit ? `Good day to go. You\u2019d reach ${to.n} on ${day(d + f.days)}, after ${howLong(f.days)}.`
    : `Not enough push today. ${to.n} won\u2019t be in the right place, so you\u2019d miss it by about ${far(f.miss)}.`, f.hit);
  draw(); buttons();
}
function say(t, good) { const el = $('launchSay'); el.textContent = t; el.classList.toggle('good', !!good); }
function buttons() {
  box.dataset.where = where; go.textContent = where === 'ready' ? 'Launch' : where === 'flying' ? (clock.playing ? 'Pause' : 'Keep going') : 'Launch again';
  best.textContent = where === 'ready' ? 'Find a good day' : 'Back to launch day'; slide.disabled = where !== 'ready';
}
slide.addEventListener('input', () => ready(from + +slide.value));
best.onclick = () => {
  if (where !== 'ready') { ready(probe.flight.from); return; }
  let d = nextWindow(to.n, from); if (Math.abs(d - chosenDay) < 1) d = Math.min(from + span, d); ready(Math.min(d, from + span));
};
function blastOff() { const f = probe.flight; goTo(f.from); probe.off = true; where = 'flying'; Object.assign(clock, { v: f.days / 14, playing: true, live: false }); buttons(); }
export function pressGo() { if (where === 'flying') { clock.playing = !clock.playing; buttons(); } else blastOff(); }
go.onclick = pressGo; $('launchEnd').onclick = () => closeLaunch(); $('launchBtn').onclick = () => openLaunch(S.sel);

/* every frame, once the clock has moved on */
export function launchTick() {
  if (!on || where !== 'flying') return;
  const f = probe.flight, t = clock.d - f.from;
  if (t < f.days) { say(`${day(clock.d)}. Day ${Math.floor(t).toLocaleString()} of ${Math.round(f.days).toLocaleString()}. ${to.n} is ${far(distance(probeAt(clock.d), position(to.n, clock.d)))} away.`); return; }
  goTo(f.from + f.days); where = 'done';
  say(f.hit ? `You made it! Your probe reached ${to.n} on ${day(clock.d)}, after ${howLong(f.days)}.` : `Missed. The closest your probe got to ${to.n} was ${far(f.miss)}. Try a day in the green.`, f.hit); buttons();
}

/* how much push each day needs, lined up with the slider under it. Lower is better, and green days are within reach. */
function draw() {
  const w = chart.clientWidth, h = chart.clientHeight, dpr = window.devicePixelRatio || 1; if (!w) return;
  chart.width = w * dpr; chart.height = h * dpr; const c = chart.getContext('2d'), has = ROCKETS[to.n], low = Math.min(...curve.map(p => p.dv)), top = has + (has - low) * .5 + has * .7;
  const pad = 13, X = d => pad + slot(d) * (w - 2 * pad), Y = v => 5 + (h - 9) * (1 - Math.min(1, Math.max(0, (v - low * .92) / (top - low * .92)))); c.scale(dpr, dpr);
  const area = () => { c.beginPath(); c.moveTo(X(curve[0].d), h); for (const p of curve) c.lineTo(X(p.d), Y(p.dv)); c.lineTo(X(curve[80].d), h); c.closePath(); };
  /* the good days, from top to bottom */
  c.fillStyle = 'rgba(110,200,140,.24)'; c.beginPath(); for (let i = 0; i < 80; i++) {
    const a = curve[i], b = curve[i + 1]; let x0 = X(a.d), x1 = X(b.d); if (a.dv > has && b.dv > has) continue; const k = (has - a.dv) / (b.dv - a.dv);
    if (a.dv > has) x0 += (x1 - x0) * k; else if (b.dv > has) x1 = x0 + (x1 - x0) * k; c.rect(x0, 0, x1 - x0 + .3, h);
  }
  c.fill();
  area(); c.fillStyle = 'rgba(150,170,215,.12)'; c.fill();
  c.strokeStyle = 'rgba(190,205,235,.8)'; c.lineWidth = 1.4; c.beginPath(); curve.forEach((p, i) => i ? c.lineTo(X(p.d), Y(p.dv)) : c.moveTo(X(p.d), Y(p.dv))); c.stroke();
  c.strokeStyle = 'rgba(242,194,114,.9)'; c.beginPath(); c.moveTo(X(chosenDay), 0); c.lineTo(X(chosenDay), h); c.stroke();
}
new ResizeObserver(() => { if (on) draw(); }).observe(chart);
