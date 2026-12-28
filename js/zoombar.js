/* The "powers of ten" bar: how much of the universe is on screen, and a handle to change it. */
import { S, cam, tgt, MAXZ } from './state.js';
import { setZoom, grab, MINZ } from './camera.js';
import { $, auToPx, fmtDist, viewAU } from './ui.js';

const bar = $('zbar'), thumb = $('zthumb'), say = $('zsay'), ticks = $('zticks'), LY = 63241;
const MARKS = [[1e-5, '1,500 km'], [.001, '150k km'], [.01, '1.5M km'], [1, '1 AU'], [100, '100 AU'], [LY, '1 ly'], [100 * LY, '100 ly'], [1e5 * LY, '100k ly'], [3e6 * LY, '3M ly']];
/* what you would mostly be looking at, by width of view in AU */
const NAMES = [[1e-4, 'up close'], [.05, 'moons'], [6, 'inner planets'], [110, 'outer planets'], [2000, 'edge of the planets'], [4 * LY, 'Oort cloud'], [100 * LY, 'nearby stars'], [3e4 * LY, 'inside the Milky Way'], [4e5 * LY, 'the Milky Way'], [Infinity, 'nearby galaxies']];

const pos = z => (Math.log(MAXZ()) - Math.log(z)) / (Math.log(MAXZ()) - Math.log(MINZ));
let key = '', last = '', h = 0;
export function drawZoomBar() {
  if (S.mode !== 'map') return;
  const k = [S.W, S.dist, S.unified, bar.clientHeight].join();
  if (k !== key) {
    key = k; h = bar.clientHeight; bar.classList.toggle('tiny', h < (S.W <= 640 ? 70 : 110)); ticks.textContent = ''; let prev = -99;
    for (const [au, label] of MARKS) {
      const y = pos(S.W / 2 / auToPx(au / 2)) * h; if (y < 6 || y > h - 6 || y - prev < 15) continue; prev = y;
      const t = document.createElement('div'); t.className = 'zt'; t.textContent = label; t.style.top = y + 'px'; ticks.append(t);
    }
    last = '';
  }
  const y = (pos(cam.z) * h).toFixed(1); if (y === last) return; last = y;
  const au = viewAU(), text = fmtDist(au) + ' \u00b7 ' + NAMES.find(n => au < n[0])[1];
  thumb.style.top = say.style.top = y + 'px'; say.textContent = text;
  bar.setAttribute('aria-valuenow', Math.round(pos(cam.z) * 100)); bar.setAttribute('aria-valuetext', text);
}
function to(e) {
  const r = bar.getBoundingClientRect(), p = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
  grab(); setZoom(Math.exp(Math.log(MAXZ()) + p * (Math.log(MINZ) - Math.log(MAXZ()))), S.VX, S.VY);
}
let held = false;
bar.addEventListener('pointerdown', e => { if (bar.classList.contains('tiny')) return; bar.setPointerCapture(e.pointerId); held = true; bar.classList.add('held'); to(e); });
bar.addEventListener('pointermove', e => { if (held) to(e); });
for (const t of ['pointerup', 'pointercancel']) bar.addEventListener(t, () => { held = false; bar.classList.remove('held'); });
bar.addEventListener('keydown', e => {
  const f = { ArrowUp: 1.6, ArrowDown: 1 / 1.6, PageUp: 20, PageDown: 1 / 20 }[e.key]; if (!f) return;
  e.preventDefault(); e.stopPropagation(); grab(); setZoom(tgt.z * f, S.VX, S.VY);
});
