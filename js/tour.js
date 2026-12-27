/* Plays the guided tours. The map flies itself; touch it and the tour waits until you press play. */
import { S, cv, solve, reduced } from './state.js';
import { PLACES, PXLY } from './places.js';
import { clock, goLive, goTo, today, date } from './clock.js';
import { toDays } from './ephemeris.js';
import { flyTo, face, snapView, snapCam, freeSide, insets, hands, phone } from './camera.js';
import { $, card, hooks, mark, peek, openFacts, setMode, setScale, setCraft, setZone, setMoons, setCtrl, setZen, exaggerate } from './ui.js';
import { stopPicking } from './measure.js';
import { link } from './share.js';
import { TOURS } from './tours.js';

const box = $('tour'), bar = $('tourBar'), more = $('tourMore'), named = n => PLACES.find(p => p.n === n);
const CENTRE = { x: 0, y: 0, z: 0 }, ICON = { play: 'M4 2.5v11l9-5.5z', pause: 'M4 2.5h3v11H4zM9 2.5h3v11H9z' };
let T = null, i = 0, left = 0, long = 1, playing = false, ended = false, moved = false, ran = false, stop = null, saved = null, seq = 0;
export const touring = () => !!T;

export function start(t) {
  if (!T) {
    stopPicking(); setZen(false); saved = { hash: link(), moons: S.moons, clock: { ...clock }, facts: !$('panel').classList.contains('hidden'), ctrl: !$('ctrl').classList.contains('hidden') };
    if (S.mode !== 'map') setMode('map', true); setCraft(false); setZone(false); setMoons(true); exaggerate(0);
  }
  T = t; ended = false; playing = !reduced; document.body.classList.add('touring'); box.classList.remove('hidden');
  bar.textContent = ''; for (const s of t.steps) { const d = document.createElement('i'); d.append(document.createElement('b')); bar.append(d); }
  $('tourName').textContent = t.n; S.pace = 1.7; show(0); $('tourPlay').focus({ preventScroll: true });
}
/* back: put the map as it was before the tour. Otherwise stay where the tour is. */
export function end(back) {
  if (!T) return; T = null; seq++; stop = null; S.pace = 1; cv.classList.remove('dim'); document.body.classList.remove('touring'); box.classList.add('hidden');
  if (back) { hooks.open(saved.hash); if (!saved.clock.live) Object.assign(clock, saved.clock); openFacts(saved.facts); if (saved.ctrl) setCtrl(true); }
  else { setMoons(saved.moons); if (PLACES.includes(S.sel)) { peek(S.sel); if (phone()) openFacts(false); } else { mark(null); S.follow = false; openFacts(false); } }
  insets();
}
function show(k) {
  const s = T.steps[i = k], id = ++seq, scale = s.scale || 'compressed', dist = scale === 'compressed' ? 'compressed' : 'true', uni = scale === 'unified', jump = dist !== S.dist || uni !== S.unified;
  ended = moved = false; $('tourText').textContent = s.say; long = left = Math.max(s.say.split(' ').length / 2.5 + 3, (s.secs || 0) + 3);
  $('tourCount').textContent = (k + 1) + ' of ' + T.steps.length; $('tourBack').disabled = !k; buttons();
  if (jump && !reduced) { cv.classList.add('dim'); setTimeout(() => { if (id === seq) { scene(s, dist, uni, true); cv.classList.remove('dim'); } }, 280); } else { cv.classList.remove('dim'); scene(s, dist, uni, jump); }
}
function scene(s, dist, uni, jump) {
  insets(); setScale(dist, uni); stop = null; ran = true;
  if (s.on) goTo(toDays(Date.parse(s.on))); else goLive();
  if (s.to) { stop = s.to === 'now' ? today() : toDays(Date.parse(s.to)); clock.v = (stop - clock.d) / s.secs; clock.playing = true; } else if (s.speed) Object.assign(clock, { live: false, playing: true, v: s.speed });
  if (!playing) clock.playing = clock.live;
  S.guest = s.craft ? named(s.craft) : null; solve(clock.d); face(s.turn || 0, s.tilt || 0); if (jump) snapView(); aim(s, jump);
}
function aim(s, jump) {
  const b = s.at && named(s.at); let to = b, zoom, px = s.span && s.span * (dist() ? 64 : 1);
  if (s.between) { const o = named(s.between).at; to = { n: '', at: { x: (b.at.x + o.x) / 2, y: (b.at.y + o.y) / 2, z: (b.at.z + o.z) / 2 }, ends: [b] }; }
  else if (!b) to = { n: '', at: CENTRE, ends: (s.mark || []).map(named) };
  if (s.radii) px = s.radii * 2 * b.vr; if (px) zoom = freeSide() / px;
  mark(to); if (jump) { if (s.from) flyTo(to, freeSide() / (s.from * 64)); else flyTo(to, zoom); snapCam(); } flyTo(to, zoom);
}
const dist = () => S.dist === 'true';

/* every frame */
export function tourTick(dt) {
  if (!T) return;
  if (stop !== null && clock.d >= stop) { const s = T.steps[i]; if (s.to === 'now') goLive(); else { clock.d = stop; clock.playing = false; } stop = null; }
  const s = T.steps[i], when = s.on ? date().toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : ''; if ($('tourWhen').textContent !== when) $('tourWhen').textContent = when;
  if (playing) { left -= dt; if (left <= 0) { if (i < T.steps.length - 1) show(i + 1); else { ended = true; pause(); } } }
  [...bar.children].forEach((d, k) => { const w = k < i ? 1 : k > i ? 0 : ended ? 1 : 1 - Math.max(0, left) / long; d.firstChild.style.transform = `scaleX(${w.toFixed(3)})`; });
}
function buttons() {
  $('tourIcon').setAttribute('d', playing ? ICON.pause : ICON.play); $('tourPlay').setAttribute('aria-label', playing ? 'Pause' : ended ? 'Play again' : 'Play');
  $('tourNext').disabled = i === T.steps.length - 1; more.textContent = ended ? 'Next tour' : 'Explore from here'; more.classList.toggle('off', playing);
}
function pause() { if (!T || !playing) return; playing = false; if (!ended) { ran = clock.playing; if (!clock.live) clock.playing = false; } buttons(); }
export function toggleTour() {
  if (playing) { pause(); return; }
  playing = true; if (ended) { show(0); return; }
  if (!clock.live && (stop !== null || T.steps[i].speed)) clock.playing = true; if (moved) { moved = false; const s = T.steps[i]; face(s.turn || 0, s.tilt || 0); aim(s, false); } buttons();
}
export const stepTour = n => { const k = i + n; if (T && k >= 0 && k < T.steps.length) show(k); };
/* a hand on the map takes over */
hands.on = () => { if (T) { moved = true; pause(); } };
export const holdTour = pause;
$('tourPlay').onclick = toggleTour; $('tourBack').onclick = () => stepTour(-1); $('tourNext').onclick = () => stepTour(1); $('tourEnd').onclick = () => end(true);
more.onclick = () => ended ? start(TOURS[(TOURS.indexOf(T) + 1) % TOURS.length]) : end(false);

export const openTours = () => {
  if (S.mode !== 'map') setMode('map', true);
  card({ title: 'Guided tours', tag: 'about 90 seconds each', text: 'Sit back while the map flies itself. Touch it at any time to take over.', stats: [], actions: TOURS.map(t => [t.n, () => start(t)]) });
};
$('toursBtn').onclick = openTours;
hooks.tours = () => [['Take a guided tour', openTours]];
