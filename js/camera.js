/* Camera: projection, framing, zooming and following. */
import { S, cam, tgt, MAXZ, maxExt, bodyPos } from './state.js';

const $ = id => document.getElementById(id), main = document.querySelector('main'), header = document.querySelector('header');
let inT = 0, inB = 0, midX = 0;

export const phone = () => window.matchMedia('(max-width:640px)').matches;
export const freeH = () => Math.max(140, inB - inT);
export const freeSide = () => Math.min(S.W, freeH());
export const fitZ = () => Math.max(.03, freeSide() * .95 / (2 * maxExt()));

/* world -> screen */
export const w2s = (x, y, z) => ({ x: (x - cam.x) * cam.z + S.VX, y: ((y - cam.y) * S.cosT - ((z || 0) - cam.h) * S.sinT) * cam.z + S.VY });
const ctSafe = () => (S.cosT < 0 ? -1 : 1) * Math.max(Math.abs(S.cosT), .08);

/* Recompute the uncovered area. Call after anything floating opens, closes or resizes. */
export function insets() {
  const dock = $('dock'), panel = $('panel'), ctrl = $('ctrl'), { W, H } = S;
  inT = S.headH = header.offsetHeight; inB = dock.offsetHeight ? dock.offsetTop : H;
  main.style.setProperty('--top', inT + 'px'); main.style.setProperty('--dock', H - inB + 'px');
  midX = (H <= 500 && panel.offsetWidth ? panel.offsetLeft : W) / 2;
  if (phone()) { if (ctrl.offsetHeight) inT = ctrl.offsetTop + ctrl.offsetHeight; if (panel.offsetHeight) inB = panel.offsetTop; }
  if (!S.interacted && !S.sel) tgt.z = fitZ();
}
export function snapView() { S.VX = midX; S.VY = (inT + inB) / 2; }
export function snapCam() { Object.assign(cam, tgt); }

export function home() { S.interacted = false; tgt.x = 0; tgt.y = 0; tgt.h = 0; tgt.z = fitZ(); }
export function flyTo(p, zoom) {
  S.flown = p; S.follow = true; S.interacted = true;
  const at = bodyPos(p); tgt.x = at.x; tgt.y = at.y; tgt.h = at.z;
  if (zoom) { tgt.z = Math.min(zoom, MAXZ()); return; }
  let z = p.n === 'Halley' && !S.unified ? 40 : Math.min(110 / Math.max(p.vr, 1e-9), S.unified ? 45000 : 260);
  if (p.moons) z = Math.min(z, Math.max(freeSide() / 2 - 50, 40) / Math.max(...p.moons.map(m => m.a)));
  tgt.z = z;
}
/* zoom about a screen point, or about the followed body */
export function setZoom(nz, mx, my) {
  nz = Math.min(MAXZ(), Math.max(2e-11, nz)); S.interacted = true;
  if (!S.follow) {
    const ct = ctSafe(), dx = mx - S.VX, dy = (my - S.VY) / ct;
    tgt.x += dx / tgt.z - dx / nz; tgt.y += dy / tgt.z - dy / nz;
  }
  tgt.z = nz;
}
export function pan(dx, dy) {
  S.follow = false; S.interacted = true;
  cam.x -= dx / cam.z; cam.y -= dy / (cam.z * ctSafe());
  tgt.x = cam.x; tgt.y = cam.y; tgt.h = cam.h;
}
/* ez: how much of the remaining gap to close this frame */
export function stepCamera(ez) {
  if (S.follow && S.sel) { /* move with the followed body, so easing only has to close the remaining gap */
    const p = bodyPos(S.sel);
    cam.x += p.x - tgt.x; cam.y += p.y - tgt.y; cam.h += p.z - tgt.h;
    tgt.x = p.x; tgt.y = p.y; tgt.h = p.z;
  }
  cam.x += (tgt.x - cam.x) * ez; cam.y += (tgt.y - cam.y) * ez; cam.h += (tgt.h - cam.h) * ez;
  cam.z *= Math.pow(tgt.z / cam.z, ez);
}
export function stepView(ez) { S.VX += (midX - S.VX) * ez; S.VY += ((inT + inB) / 2 - S.VY) * ez; }
