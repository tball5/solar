/* Keyboard shortcuts. The list people see is showKeys() in ui.js. */
import { S, tgt } from './state.js';
import { PL, SUN } from './bodies.js';
import { orbit, face, setZoom, grab } from './camera.js';
import { togglePlay, nudgeSpeed, goLive } from './clock.js';
import { $, select, reset, setScale, setZen, setCraft, setZone, showKeys } from './ui.js';
import { openSearch } from './search.js';
import { startMeasure, stopPicking } from './measure.js';

const PLANETS = PL.filter(p => p.kind === 'Planet' || p.n === 'Pluto'); /* 1 to 9: Mercury to Pluto */
const zoom = f => { grab(); setZoom(tgt.z * f, S.VX, S.VY); };
const MAP = {
  '[': () => nudgeSpeed(-1), ']': () => nudgeSpeed(1), l: goLive, '+': () => zoom(1.6), '=': () => zoom(1.6), '-': () => zoom(1 / 1.6),
  ArrowLeft: () => orbit(6, 0), ArrowRight: () => orbit(-6, 0), ArrowUp: () => orbit(0, 5), ArrowDown: () => orbit(0, -5),
  t: () => face(0, 0), u: () => setScale('true', !S.unified), ' ': togglePlay, c: () => setCraft(!S.craft), z: () => setZone(!S.zone)
};
const ANY = { r: () => S.mode === 'true' ? $('resetBtn').click() : reset(), h: () => setZen(!document.body.classList.contains('zen')), '/': openSearch, '?': showKeys, 0: () => select(SUN), m: () => startMeasure(S.sel), Escape: () => stopPicking() || setZen(false) };
PLANETS.forEach((p, k) => { ANY[k + 1] = () => select(p); });
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
  const el = e.target;
  if (el.matches('input, textarea, select')) { if (el.type !== 'range' || e.key.startsWith('Arrow')) return; }
  if (e.key === ' ' && el.matches('button')) return; /* space presses the focused button */
  if (e.key.startsWith('Arrow') && el.matches('#ruler, #zbar')) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, fn = ANY[k] || (S.mode === 'map' && MAP[k]);
  if (fn) { e.preventDefault(); fn(); }
});
