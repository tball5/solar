/* Keyboard shortcuts. The list people see is showKeys() in ui.js. */
import { S, tgt } from './state.js';
import { PL, SUN } from './bodies.js';
import { orbit, face, setZoom, grab } from './camera.js';
import { togglePlay, nudgeSpeed, goLive } from './clock.js';
import { $, select, reset, setMode, setScale, setZen, setCraft, setZone, toggleReal, showKeys, toggleSound } from './ui.js';
import { openSearch } from './search.js';
import { startMeasure, stopPicking } from './measure.js';
import { launching, openLaunch, closeLaunch, pressGo } from './launch.js';
import { posing, openPoster, closePoster } from './poster.js';
import { touring, toggleTour, stepTour, end, openTours } from './tour.js';

const PLANETS = PL.filter(p => p.kind === 'Planet' || p.n === 'Pluto'); /* 1 to 9: Mercury to Pluto */
const zoom = f => { grab(); setZoom(tgt.z * f, S.VX, S.VY); };
const MAP = {
  '[': () => nudgeSpeed(-1), ']': () => nudgeSpeed(1), l: goLive, '+': () => zoom(1.6), '=': () => zoom(1.6), '-': () => zoom(1 / 1.6),
  ArrowLeft: () => orbit(6, 0), ArrowRight: () => orbit(-6, 0), ArrowUp: () => orbit(0, 5), ArrowDown: () => orbit(0, -5),
  t: () => face(0, 0), u: () => setScale('true', !S.unified), ' ': togglePlay, c: () => setCraft(!S.craft), z: () => setZone(!S.zone)
};
const ANY = { b: () => openLaunch(S.sel), i: openPoster, s: toggleSound, r: () => S.mode === 'true' ? $('resetBtn').click() : S.mode === 'map' && reset(), g: openTours, p: toggleReal, v: () => setMode(S.mode === 'compare' ? 'map' : 'compare'), h: () => setZen(!document.body.classList.contains('zen')), '/': openSearch, '?': showKeys, 0: () => select(SUN), m: () => startMeasure(S.sel), Escape: () => stopPicking() || setZen(false) };
PLANETS.forEach((p, k) => { ANY[k + 1] = () => select(p); });
const TOUR = { ' ': toggleTour, ArrowRight: () => stepTour(1), ArrowLeft: () => stepTour(-1), Escape: () => end(true) };
document.addEventListener('keydown', e => {
  if (posing()) { if (e.key === 'Escape') { e.preventDefault(); closePoster(); } return; }
  if (launching()) { if (e.key === 'Escape') closeLaunch(); else if (e.key === ' ' && !e.target.matches('button')) { e.preventDefault(); pressGo(); } return; }
  if (touring()) { /* only the tour's own keys */
    const fn = !e.metaKey && !e.ctrlKey && !e.altKey && !(e.key === ' ' && e.target.matches('button')) && TOUR[e.key]; if (fn) { e.preventDefault(); fn(); } return;
  }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
  const el = e.target;
  if (el.matches('input, textarea, select')) { if (el.type !== 'range' || e.key.startsWith('Arrow')) return; }
  if (e.key === ' ' && el.matches('button')) return; /* space presses the focused button */
  if (e.key.startsWith('Arrow') && el.matches('#ruler, #zbar')) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, fn = ANY[k] || (S.mode === 'map' && MAP[k]);
  if (fn) { e.preventDefault(); fn(); }
});
