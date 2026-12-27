/* Launch a probe: pick a planet, pick a day, and see whether a real rocket would get there. It runs on the ordinary map, and
   the ordinary time bar runs the trip: the day you leave is always the day on the bar. The maths is in transfer.js. */
import { S, tgt } from './state.js';
import { PL } from './bodies.js';
import { clock, rate } from './clock.js';
import { toMs, position, distance, DMIN, DMAX, AU_KM } from './ephemeris.js';
import { launch, nextWindow, outlook, lineup, ROCKETS } from './transfer.js';
import { probe, probeAt } from './probe.js';
import { freeSide, flyTo, insets, face, grab, phone } from './camera.js';
import { $, hooks, mark, markMany, setMode, setCtrl, setZen, openFacts, toast } from './ui.js';
import { stopPicking } from './measure.js';

const box = $('launch'), slide = $('leave'), chart = $('need'), go = $('goBtn'), best = $('bestBtn'), EARTH = PL.find(p => p.n === 'Earth');
const day = d => new Date(toMs(d)).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
const far = au => { const km = au * AU_KM; return km < 1e6 ? (Math.round(km / 1e4) * 1e4).toLocaleString() + ' km' : km < 1e9 ? Math.round(km / 1e6) + ' million km' : (km / 1e9).toFixed(1) + ' billion km'; };
const howLong = d => d < 700 ? Math.round(d) + ' days' : (d / 365.25).toFixed(1) + ' years';
/* where: 'ready' to choose a day, 'flying', or 'done'. from and span: the days on the chart. */
let on = false, where = '', to = PL.find(p => p.n === 'Mars'), from = 0, span = 1, curve = [], seen = 0, checked = 0;
export const launching = () => on;

export function openLaunch(p) {
  if (on) { closeLaunch(); return; }
  stopPicking(); setZen(false); if (S.mode !== 'map') setMode('map', true); if (phone()) { setCtrl(false); openFacts(false); }
  on = true; document.body.classList.add('launching'); box.classList.remove('hidden'); $('launchBtn').classList.add('on'); $('launchBtn').setAttribute('aria-pressed', true);
  probe.off = false; insets(); aimAt(p && ROCKETS[p.n] ? p : to);
}
export function closeLaunch() {
  if (!on) return; on = false; where = ''; probe.flight = null; probe.off = false; document.body.classList.remove('launching', 'aiming'); box.classList.add('hidden'); $('launchBtn').classList.remove('on'); $('launchBtn').setAttribute('aria-pressed', false);
  mark(S.sel); insets();
}
hooks.leave = closeLaunch;
/* picking something: where to go while you are choosing, or what to watch once it has left. Anything else ends the launch. */
hooks.aim = p => {
  if (!on) return false;
  if (where === 'ready') { if (ROCKETS[p.n]) aimAt(p); else toast(p === EARTH ? 'You\u2019re leaving from Earth. Pick another planet.' : 'Your probe can go to any of the planets at the top.'); return true; }
  if (!PL.includes(p) && !p.host && p.n !== 'Sun') return false;
  mark(p); flyTo(p); return true;
};
/* both orbits in view, however the map is turned and scaled */
function frame() { grab(); S.follow = false; S.flown = null; S.interacted = true; Object.assign(tgt, { x: 0, y: 0, h: 0, z: freeSide() * .43 / Math.max(EARTH.apx, to.apx) }); }
hooks.frame = () => { if (on) { face(0, 0); mark(null); if (where === 'ready') markMany([to]); frame(); } return on; };

function aimAt(p) { to = p; mark(null); markMany([p]); chartFrom(clock.d); ready(); frame(); }
function chartFrom(d) { span = lineup(to.n) * 1.15; from = Math.max(DMIN, d); curve = outlook(to.n, from, span, 80); slide.max = Math.round(span); }
const slot = d => Math.min(1, Math.max(0, (d - from) / span));
/* work out the trip for the day on the time bar */
function ready() {
  const d = seen = clock.d; where = 'ready'; if (d < from || d > from + span) chartFrom(d);
  slide.style.setProperty('--at', slot(d)); slide.value = Math.round(d - from); $('leaveOut').textContent = day(d);
  const f = probe.flight = { ...launch(to.n, d, ROCKETS[to.n]), planet: to, earth: EARTH }, late = d + f.days > DMAX; probe.off = false; probe.note = to.n + ' on ' + day(d + f.days);
  slide.setAttribute('aria-valuetext', day(d) + (f.hit ? ', reaches ' : ', falls short of ') + to.n); go.disabled = late;
  if (late) say('This map ends in 2599, before your probe would get there. Pick an earlier day.');
  else say(f.hit ? `Good day to go. You\u2019d reach ${to.n} on ${day(d + f.days)}, after ${howLong(f.days)}.` : `Not enough push today. ${to.n} won\u2019t be in the right place, so you\u2019d miss it by about ${far(f.miss)}.`, f.hit);
  draw(); buttons();
}
function say(t, good) { const el = $('launchSay'); if (el.textContent !== t) el.textContent = t; el.classList.toggle('good', !!good); }
function buttons() {
  if (box.dataset.where === where) return; box.dataset.where = where; document.body.classList.toggle('aiming', where === 'ready');
  best.textContent = where === 'ready' ? 'Find a good day' : where === 'flying' ? 'Back to launch day' : 'Plan another launch'; $('launchHint').textContent = where === 'ready' ? 'Pick a planet above' : 'to ' + to.n; insets();
}
/* choosing a day holds time still but keeps your speed */
function pickDay(d) { Object.assign(clock, { d: Math.min(DMAX, Math.max(DMIN, d)), live: false, playing: false, dir: 1 }); ready(); }
slide.addEventListener('input', () => pickDay(from + +slide.value));
best.onclick = () => { if (where !== 'ready') { const d = probe.flight.from; mark(null); markMany([to]); frame(); pickDay(d); } else pickDay(Math.min(nextWindow(to.n, from), from + span)); };
/* sets off at a speed that takes about 14 seconds. After that the speed is yours. */
go.onclick = () => { probe.off = true; where = 'flying'; mark(null); Object.assign(clock, { v: probe.flight.days / 14, playing: true, live: false, dir: 1 }); buttons(); };
$('launchEnd').onclick = closeLaunch; $('launchBtn').onclick = () => openLaunch(S.sel);

/* every frame, once the clock has moved on */
export function launchTick(now) {
  if (!on) return;
  if (where === 'ready') { /* the time bar moved the day */
    if (Math.abs(clock.d - seen) < .02) return;
    if (Math.abs(rate()) > span / 6) { seen = clock.d; probe.flight = null; go.disabled = true; $('leaveOut').textContent = day(clock.d); say('Pause or slow down to pick a day.'); return; }
    if (now - checked > (clock.playing && !clock.live ? 150 : 0)) { checked = now; ready(); } return;
  }
  const f = probe.flight, t = clock.d - f.from;
  if (t < f.days) {
    where = 'flying'; buttons(); say(t < -.5 ? `Your probe leaves on ${day(f.from)}.` : `Day ${Math.max(0, Math.floor(t)).toLocaleString()} of ${Math.round(f.days).toLocaleString()}. ${to.n} is ${far(distance(probeAt(Math.max(clock.d, f.from)), position(to.n, clock.d)))} away.`); return;
  }
  if (where === 'flying') { clock.d = f.from + f.days + 1e-6; clock.playing = false; where = 'done'; buttons(); } /* stop to look, whatever the speed */
  say(f.hit ? `You made it! Your probe reached ${to.n} on ${day(f.from + f.days)}, after ${howLong(f.days)}.` : `Missed. The closest your probe got to ${to.n} was ${far(f.miss)}, on ${day(f.from + f.days)}. Try a day in the green.`, f.hit);
}

/* how much push each day needs, lined up with the slider under it. Lower is better, and green days are within reach. */
function draw() {
  const w = chart.clientWidth, h = chart.clientHeight, dpr = window.devicePixelRatio || 1; if (!w) return;
  chart.width = w * dpr; chart.height = h * dpr; const c = chart.getContext('2d'), has = ROCKETS[to.n], low = Math.min(...curve.map(p => p.dv)), top = has + (has - low) * .5 + has * .7;
  const pad = 13, X = d => pad + slot(d) * (w - 2 * pad), Y = v => 5 + (h - 9) * (1 - Math.min(1, Math.max(0, (v - low * .92) / (top - low * .92)))); c.scale(dpr, dpr);
  /* the good days, from top to bottom */
  c.fillStyle = 'rgba(110,200,140,.24)'; c.beginPath(); for (let i = 0; i < 80; i++) {
    const a = curve[i], b = curve[i + 1]; let x0 = X(a.d), x1 = X(b.d); if (a.dv > has && b.dv > has) continue; const k = (has - a.dv) / (b.dv - a.dv);
    if (a.dv > has) x0 += (x1 - x0) * k; else if (b.dv > has) x1 = x0 + (x1 - x0) * k; c.rect(x0, 0, x1 - x0 + .3, h);
  }
  c.fill();
  const curveTo = () => curve.forEach((p, i) => i ? c.lineTo(X(p.d), Y(p.dv)) : c.moveTo(X(p.d), Y(p.dv)));
  c.beginPath(); curveTo(); c.lineTo(X(curve[80].d), h); c.lineTo(X(curve[0].d), h); c.fillStyle = 'rgba(150,170,215,.12)'; c.fill();
  c.strokeStyle = 'rgba(190,205,235,.8)'; c.lineWidth = 1.4; c.beginPath(); curveTo(); c.stroke();
  c.strokeStyle = 'rgba(242,194,114,.9)'; c.beginPath(); c.moveTo(X(clock.d), 0); c.lineTo(X(clock.d), h); c.stroke();
}
new ResizeObserver(() => { if (on && where === 'ready') draw(); }).observe(chart);
