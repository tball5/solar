/* Camera: projection, framing, flights, zooming, turning and following. */
import { hasPhoto } from './photo.js';
import { S, cam, tgt, setView, MAXZ, maxExt, bodyPos, reduced } from './state.js';

const $ = id => document.getElementById(id), main = document.querySelector('main'), header = document.querySelector('header');
let inT = 0, inB = 0, midX = 0;

export const phone = () => window.matchMedia('(max-width:640px)').matches;
export const freeH = () => Math.max(140, inB - inT);
export const freeSide = () => Math.min(2 * midX || S.W, freeH());
export const fitZ = () => Math.max(.03, freeSide() * .95 / (2 * maxExt()));
export const MINZ = 2e-11;

/* ---- projection ---- */
/* world direction -> view direction: x right, y down the screen, d toward the viewer */
export function turn(x, y, z) {
  const a = x * S.cosY - y * S.sinY, b = x * S.sinY + y * S.cosY;
  return { x: a, y: b * S.cosT - z * S.sinT, d: b * S.sinT + z * S.cosT };
}
export function w2s(x, y, z) { const q = turn(x - cam.x, y - cam.y, z - cam.h); return { x: q.x * cam.z + S.VX, y: q.y * cam.z + S.VY }; }
/* Move a camera so it looks at a point (dx,dy) world units away on screen. Slides along the plane of the
   planets, or, when that is nearly edge-on, along the screen itself. */
function slide(c, dx, dy) {
  let b = 0;
  if (Math.abs(S.cosT) >= .3) b = dy / S.cosT; else { b = dy * S.cosT; c.h -= dy * S.sinT; }
  c.x += dx * S.cosY + b * S.sinY; c.y += b * S.cosY - dx * S.sinY;
}

/* ---- framing ---- */
/* Recompute the uncovered area. Call after anything floating opens, closes or resizes. */
export function insets() {
  const dock = $('dock'), panel = $('panel'), ctrl = $('ctrl'), { W, H } = S, set = (k, v) => main.style.setProperty(k, v + 'px');
  inT = S.headH = header.offsetHeight; inB = dock.offsetHeight ? dock.offsetTop : H;
  const tour = $('tour'); if (tour.offsetHeight) inB = tour.offsetTop;
  const go = $('launch'); if (go.offsetHeight) { inT = 0; if (H > 500) inB = go.offsetTop; }
  const cmp = $('compare'); if (cmp.offsetHeight && cmp.offsetTop > H * .3) inB = cmp.offsetTop;
  const under = H - inB;
  set('--top', inT); set('--dock', under);
  midX = (H <= 500 && !phone() && panel.offsetWidth ? panel.offsetLeft : W) / 2;
  if (go.offsetHeight && H <= 500) midX = go.offsetLeft / 2;
  let zb = dock.offsetHeight && (W + dock.offsetWidth) / 2 > W - 90 ? under + 8 : 14;
  if (phone()) { if (panel.offsetHeight) { inB = panel.offsetTop; zb = H - inB + 8; } if (ctrl.offsetHeight) inT = ctrl.offsetTop + ctrl.offsetHeight; }
  set('--zoomb', zb);
  if (!S.interacted && !S.sel && !flight) tgt.z = fitZ();
}
export function snapView() { S.VX = midX; S.VY = (inT + inB) / 2; setView(S.tilt, S.yaw); }
export function snapCam() { flight = null; Object.assign(cam, tgt); }

/* ---- flights: pull back, cross, and close in, in one smooth move (van Wijk & Nuij's zoom-and-pan path) ---- */
let flight = null;
const RHO = 1.35;
function fly() {
  const dx = tgt.x - cam.x, dy = tgt.y - cam.y, dh = tgt.h - cam.h, u1 = Math.hypot(dx, dy, dh), w0 = freeSide() / cam.z, w1 = freeSide() / tgt.z, r2 = RHO * RHO;
  const f = { x: cam.x, y: cam.y, h: cam.h, w0, w1, u1, t: 0 };
  if (u1 < 1e-6 * Math.max(w0, w1)) { f.u1 = 0; f.S = Math.abs(Math.log(w1 / w0)) / RHO; }
  else {
    const b0 = (w1 * w1 - w0 * w0 + r2 * r2 * u1 * u1) / (2 * w0 * r2 * u1), b1 = (w1 * w1 - w0 * w0 - r2 * r2 * u1 * u1) / (2 * w1 * r2 * u1);
    f.r0 = -Math.asinh(b0); f.S = (-Math.asinh(b1) - f.r0) / RHO;
  }
  f.dur = S.pace * Math.min(4.5, Math.max(.5, f.S * .42));
  flight = reduced || !(f.S > 1e-3) || !isFinite(f.S) ? null : f;
  if (reduced) Object.assign(cam, tgt);
}
function stepFlight(dt) {
  const f = flight; f.t = Math.min(1, f.t + dt / f.dur);
  if (f.t >= 1) { flight = null; Object.assign(cam, tgt); return; }
  const k = f.t * f.t * (3 - 2 * f.t), s = k * f.S * RHO; let w, part;
  if (!f.u1) { w = f.w0 * Math.pow(f.w1 / f.w0, k); part = k; }
  else { const c = Math.cosh(s + f.r0); w = f.w0 * Math.cosh(f.r0) / c; part = Math.min(1, f.w0 / (RHO * RHO) * Math.sinh(s) / c / f.u1); }
  /* the target may be moving, so always measure the way to where it is now */
  cam.x = f.x + (tgt.x - f.x) * part; cam.y = f.y + (tgt.y - f.y) * part; cam.h = f.h + (tgt.h - f.h) * part;
  cam.z = freeSide() / w;
}
/* hand control back at once when someone grabs the map mid-flight */
export const hands = { on: null }; /* called whenever someone moves the map themselves */
export function grab() { if (hands.on) hands.on(); if (!flight) return; flight = null; tgt.z = cam.z; if (!S.follow) Object.assign(tgt, cam); }

export function home() { S.interacted = false; Object.assign(tgt, { x: 0, y: 0, h: 0, z: fitZ() }); fly(); }
export function flyTo(p, zoom) {
  S.flown = p; S.follow = true; S.interacted = true;
  const at = bodyPos(p); let z = zoom;
  if (!z && p.span) z = freeSide() / p.span;
  if (!z && p.craft) { /* wide enough to reach back to the sun, or to Earth for one that stays there */
    const o = p.near ? bodyPos(p.nearBody) : { x: 0, y: 0, z: 0 }; z = freeSide() / Math.max(2.6 * Math.hypot(at.x - o.x, at.y - o.y, at.z - o.z), 1e-6);
  }
  if (!z && S.real && hasPhoto(p)) z = freeSide() * (p.n === 'Saturn' ? .19 : .3) / p.vr; /* realistic planets are worth seeing up close */
  if (!z) {
    z = p.n === 'Halley' && !S.unified ? 40 : Math.min(110 / Math.max(p.vr, 1e-9), MAXZ() * .9);
    if (p.moons) z = Math.min(z, Math.max(freeSide() / 2 - 50, 40) / Math.max(...p.moons.filter(m => !m.far).map(m => m.a)));
  }
  Object.assign(tgt, { x: at.x, y: at.y, h: at.z, z: Math.min(z, MAXZ()) }); fly();
}

/* ---- hands on ---- */
/* zoom about a screen point, or about the followed body */
export function setZoom(nz, mx, my) {
  /* stop once the followed body fills the screen, before the view ends up inside it */
  const full = S.follow && S.sel && S.sel.vr ? 1.6 * freeSide() / S.sel.vr : Infinity;
  nz = Math.min(MAXZ(), Math.max(full, tgt.z), Math.max(MINZ, nz)); S.interacted = true;
  if (!S.follow) { const k = 1 / tgt.z - 1 / nz; slide(tgt, (mx - S.VX) * k, (my - S.VY) * k); }
  tgt.z = nz;
}
export function pan(dx, dy) {
  grab(); S.follow = false; S.interacted = true;
  slide(cam, -dx / cam.z, -dy / cam.z); tgt.x = cam.x; tgt.y = cam.y; tgt.h = cam.h;
}
/* turn the view by degrees */
export function orbit(yaw, tilt) { if (hands.on) hands.on(); S.yaw += yaw; S.tilt = Math.min(180, Math.max(0, S.tilt + tilt)); }
/* set an absolute heading, going the short way round */
export function face(yaw, tilt) { S.yaw = yaw + 360 * Math.round((S.yaw - yaw) / 360); S.tilt = tilt; }

/* ---- every frame. ez: how much of the remaining gap to close ---- */
export function stepCamera(dt, ez) {
  if (S.follow && S.sel) { /* move with the followed body, so easing only has to close the remaining gap */
    const p = bodyPos(S.sel);
    if (!flight) { cam.x += p.x - tgt.x; cam.y += p.y - tgt.y; cam.h += p.z - tgt.h; }
    tgt.x = p.x; tgt.y = p.y; tgt.h = p.z;
  }
  if (flight) { stepFlight(dt); return; }
  cam.x += (tgt.x - cam.x) * ez; cam.y += (tgt.y - cam.y) * ez; cam.h += (tgt.h - cam.h) * ez;
  cam.z *= Math.pow(tgt.z / cam.z, ez);
}
export function stepView(ez) {
  S.VX += (midX - S.VX) * ez; S.VY += ((inT + inB) / 2 - S.VY) * ez;
  const dt = S.tilt - S.vt, dy = S.yaw - S.vy, k = Math.min(1, ez * 1.8);
  if (dt || dy) Math.abs(dt) + Math.abs(dy) < .01 ? setView(S.tilt, S.yaw) : setView(S.vt + dt * k, S.vy + dy * k);
}
