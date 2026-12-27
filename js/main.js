/* Start-up, pointer input and the frame loop. */
import { S, cam, tgt, cv, ctx, applyScale, solve, bodyPos } from './state.js';
import { SUN, ALLB } from './bodies.js';
import { clock, stepClock, goTo, goLive } from './clock.js';
import { insets, snapView, snapCam, setZoom, pan, orbit, face, grab, stepCamera, stepView, w2s, freeSide } from './camera.js';
import { genStars, deepHits } from './deep.js';
import { drawMap, moonHits } from './draw.js';
import { craftHits } from './craftmap.js';
import { measure, stopPicking } from './measure.js';
import { tc, trueHits, fitTrue, setZoomT, panTrue, stepTrue, drawTrue } from './lineup.js';
import { $, updHud, select, peek, reset, mark, setCtrl, setMode, setScale, setCraft, setZone, exaggerate } from './ui.js';
import { updTime, drawRuler, birthday } from './timebar.js';
import { parseLink } from './share.js';
import { drawZoomBar } from './zoombar.js';
import './search.js';
import './keys.js';

const main = document.querySelector('main');

function resize() {
  S.dpr = window.devicePixelRatio || 1; S.W = main.clientWidth; S.H = main.clientHeight;
  cv.width = S.W * S.dpr; cv.height = S.H * S.dpr; genStars(); insets(); snapView();
  if (!S.interacted && !S.sel) cam.z = tgt.z;
  if (S.mode === 'true') fitTrue();
}

/* ---- pointer ---- */
/* One finger or the left button moves the map. The right button, or shift, turns it.
   Two fingers pinch to zoom and twist to turn; dragged together they turn and tilt. */
const ptrs = new Map(); let moved = 0, turning = false, two = null;
const inMap = () => S.mode === 'map';
const zoomBy = (f, x, y) => { if (inMap()) { grab(); setZoom(tgt.z * f, x, y); } else setZoomT(tc.z * f, x, y); };
function pair() { const [a, b] = [...ptrs.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI }; }
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
  if (ptrs.size === 1) { moved = 0; turning = inMap() && (e.button === 2 || e.shiftKey); }
  two = ptrs.size === 2 ? { ...pair(), start: pair(), does: null } : null; cv.style.cursor = turning ? 'move' : 'grabbing';
});
cv.addEventListener('pointermove', e => {
  const pt = ptrs.get(e.pointerId); if (!pt) return;
  const dx = e.offsetX - pt.x, dy = e.offsetY - pt.y; pt.x = e.offsetX; pt.y = e.offsetY;
  if (two) {
    const q = pair(), s = two.start, twist = a => a - 360 * Math.round(a / 360); moved = 99;
    /* the first clear movement decides what this gesture does, so a pinch never tips the map by accident */
    if (!two.does) {
      if (Math.abs(q.d - s.d) > 14 || Math.abs(twist(q.a - s.a)) > 10) two.does = 'pinch';
      else if (inMap() && Math.hypot(q.x - s.x, q.y - s.y) > 14) two.does = 'turn';
    }
    if (two.does === 'pinch' && two.d) { zoomBy(q.d / two.d, q.x, q.y); if (inMap()) orbit(twist(q.a - two.a), 0); }
    if (two.does === 'turn') orbit((two.x - q.x) * .35, (two.y - q.y) * .35);
    if (two.does) Object.assign(two, q);
  } else if (ptrs.size === 1) {
    moved += Math.abs(dx) + Math.abs(dy); if (moved <= 4) return;
    if (turning) orbit(-dx * .3, -dy * .3); else (inMap() ? pan : panTrue)(dx, dy);
  }
});
cv.addEventListener('pointerup', e => { if (!ptrs.delete(e.pointerId)) return; two = null; cv.style.cursor = 'grab'; if (moved < 5 && !turning) click(e.offsetX, e.offsetY); moved = 99; });
cv.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); two = null; });
cv.addEventListener('wheel', e => { e.preventDefault(); zoomBy(Math.exp(-e.deltaY * .0013), e.offsetX, e.offsetY); }, { passive: false });
$('zin').onclick = () => zoomBy(1.6, S.VX, S.VY);
$('zout').onclick = () => zoomBy(1 / 1.6, S.VX, S.VY);
function click(mx, my) {
  if (S.mode === 'true') { const h = trueHits.find(h => Math.hypot(mx - h.x, my - h.y) < h.r + 8); if (h) peek(h.p); return; }
  let best = null, bd = 1e9;
  /* spacecraft, moons and far-off things first: they are small, and only listed when they are easy to see */
  for (const h of [...craftHits, ...moonHits, ...deepHits]) { const d = Math.hypot(mx - h.x, my - h.y); if (d < h.r + 4 && d < bd) { bd = d; best = h.p; } }
  if (best) { select(best); return; }
  for (const p of [...ALLB, SUN]) {
    const w = bodyPos(p), s = w2s(w.x, w.y, w.z), d = Math.hypot(mx - s.x, my - s.y);
    if (d < Math.max(p.vr * cam.z, p === SUN ? 14 : 13) && d < bd && !(best && p === SUN)) { bd = d; best = p; }
  }
  if (best) select(best);
}

/* ---- opening a shared link ---- */
function openLink() {
  const o = parseLink(location.hash); if (!o) return;
  stopPicking(); setScale(o.dist, o.unified); exaggerate(o.exaggerate); setCraft(o.craft); setZone(o.zone);
  if (!(o.birthday && birthday(o.birthday, true))) {
    if (o.d !== undefined) goTo(o.d); else goLive();
    solve(clock.d); setMode('map');
    if (o.measure) { measure(...o.measure); if (o.at) S.follow = false; } else if (o.body) { select(o.body); if (o.at) S.follow = false; } else { mark(null); S.follow = false; }
    if (o.span) { S.interacted = true; if (o.at) [tgt.x, tgt.y, tgt.h] = o.at; setZoom(freeSide() / o.span, S.VX, S.VY); }
    if (o.size) { setMode('true'); if (o.body) select(o.body); }
  }
  face(o.turn, o.tilt); snapView(); snapCam();
}
window.addEventListener('hashchange', openLink);

/* ---- go ---- */
let last = performance.now(), tick = 0;
function frame(now) {
  const dt = Math.min(Math.max(now - last, 0) / 1000, .1), ez = 1 - Math.pow(.88, dt * 60); last = now; /* same easing at any frame rate */
  if (S.mode === 'map') { stepClock(dt); solve(clock.d); stepCamera(dt, ez); } else stepTrue(ez);
  stepView(ez);
  ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
  if (S.mode === 'map') { drawMap(now, dt); drawRuler(ez); updTime(); } else drawTrue(now);
  if (++tick % 6 === 0) updHud();
  drawZoomBar();
  requestAnimationFrame(frame);
}
applyScale(); solve(clock.d);
setCtrl(innerWidth > 900 && innerHeight > 560); reset();
new ResizeObserver(resize).observe(main);
for (const el of [document.querySelector('header'), $('dock')]) new ResizeObserver(() => { insets(); }).observe(el);
resize(); openLink();
requestAnimationFrame(frame);
