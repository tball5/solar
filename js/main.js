/* Start-up, pointer input and the frame loop. */
import { S, cam, tgt, cv, ctx, applyScale, solve, bodyPos } from './state.js';
import { SUN, ALLB } from './bodies.js';
import { clock, stepClock, goTo, goLive } from './clock.js';
import { insets, snapView, snapCam, setZoom, pan, stepCamera, stepView, w2s, phone, flyTo, freeSide } from './camera.js';
import { genStars } from './deep.js';
import { drawMap } from './draw.js';
import { tc, trueHits, fitTrue, setZoomT, panTrue, stepTrue, drawTrue } from './lineup.js';
import { $, updHud, select, peek, reset, mark, setCtrl, setMode, setScale, tilt, exaggerate } from './ui.js';
import { updTime, drawRuler, birthday } from './timebar.js';
import { parseLink } from './share.js';

const main = document.querySelector('main');

function resize() {
  S.dpr = window.devicePixelRatio || 1; S.W = main.clientWidth; S.H = main.clientHeight;
  cv.width = S.W * S.dpr; cv.height = S.H * S.dpr; genStars(); insets(); snapView();
  if (!S.interacted && !S.sel) cam.z = tgt.z;
  if (S.mode === 'true') fitTrue();
}

/* ---- pointer ---- */
const ptrs = new Map(); let moved = 0, pinchD = 0;
const zoomBy = (f, x, y) => S.mode === 'map' ? setZoom(tgt.z * f, x, y) : setZoomT(tc.z * f, x, y);
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.offsetX, y: e.offsetY }); if (ptrs.size === 1) moved = 0; pinchD = 0; cv.style.cursor = 'grabbing'; });
cv.addEventListener('pointermove', e => {
  const pt = ptrs.get(e.pointerId); if (!pt) return;
  const dx = e.offsetX - pt.x, dy = e.offsetY - pt.y; pt.x = e.offsetX; pt.y = e.offsetY;
  if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinchD) zoomBy(d / pinchD, (a.x + b.x) / 2, (a.y + b.y) / 2);
    pinchD = d; moved = 99;
  } else if (ptrs.size === 1) { moved += Math.abs(dx) + Math.abs(dy); if (moved > 4) (S.mode === 'map' ? pan : panTrue)(dx, dy); }
});
cv.addEventListener('pointerup', e => { if (!ptrs.delete(e.pointerId)) return; pinchD = 0; cv.style.cursor = 'grab'; if (moved < 5) click(e.offsetX, e.offsetY); moved = 99; });
cv.addEventListener('pointercancel', e => ptrs.delete(e.pointerId));
cv.addEventListener('wheel', e => { e.preventDefault(); zoomBy(Math.exp(-e.deltaY * .0013), e.offsetX, e.offsetY); }, { passive: false });
$('zin').onclick = () => zoomBy(1.6, S.VX, S.VY);
$('zout').onclick = () => zoomBy(1 / 1.6, S.VX, S.VY);
function click(mx, my) {
  if (S.mode === 'true') { const h = trueHits.find(h => Math.hypot(mx - h.x, my - h.y) < h.r + 8); if (h) peek(h.p); return; }
  let best = null, bd = 1e9;
  for (const p of [...ALLB, SUN]) {
    const w = bodyPos(p), s = w2s(w.x, w.y, w.z), d = Math.hypot(mx - s.x, my - s.y);
    if (d < Math.max(p.vr * cam.z, p === SUN ? 14 : 13) && d < bd && !(best && p === SUN)) { bd = d; best = p; }
  }
  if (best) select(best);
}

/* ---- opening a shared link ---- */
function openLink() {
  const o = parseLink(location.hash); if (!o) return;
  setScale(o.dist, o.unified); tilt(o.tilt); exaggerate(o.exaggerate);
  if (!(o.birthday && birthday(o.birthday, true))) {
    if (o.d !== undefined) goTo(o.d); else goLive();
    solve(clock.d); setMode('map');
    if (o.body) { select(o.body); if (o.at) S.follow = false; } else { mark(null); S.follow = false; }
    if (o.span) { S.interacted = true; if (o.at) [tgt.x, tgt.y, tgt.h] = o.at; setZoom(freeSide() / o.span, S.VX, S.VY); }
    if (o.size) { setMode('true'); if (o.body) select(o.body); }
  }
  snapView(); snapCam();
}
window.addEventListener('hashchange', openLink);

/* ---- go ---- */
let last = performance.now(), tick = 0;
function frame(now) {
  const dt = Math.min(Math.max(now - last, 0) / 1000, .1), ez = 1 - Math.pow(.88, dt * 60); last = now; /* same easing at any frame rate */
  if (S.mode === 'map') { stepClock(dt); solve(clock.d); stepCamera(ez); } else stepTrue(ez);
  stepView(ez);
  ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
  if (S.mode === 'map') { drawMap(now); drawRuler(ez); updTime(); } else drawTrue(now);
  if (++tick % 6 === 0) updHud();
  requestAnimationFrame(frame);
}
applyScale(); solve(clock.d);
setCtrl(innerWidth > 900 && innerHeight > 560); reset();
new ResizeObserver(resize).observe(main);
for (const el of [document.querySelector('header'), $('dock')]) new ResizeObserver(() => { insets(); }).observe(el);
resize(); openLink();
requestAnimationFrame(frame);
