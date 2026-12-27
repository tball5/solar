/* A spinning, tilted globe: bands, spots and faint lines of longitude, so the spin shows on every world. */
import { ctx } from './state.js';
import { drawSun, shade, rings } from './art.js';
import { realness, paint, posed, SIDE } from './photo.js';

const RAD = Math.PI / 180, B = 12 * RAD, cB = Math.cos(B), sB = Math.sin(B); /* we look from a little north of the equator */
const LAND = 'rgba(104,138,80,.95)', ICE = 'rgba(238,243,248,.88)', DRY = 'rgba(176,152,98,.95)';
/* bands: latitude from, to, colour. spots: latitude, longitude, half height and half width in degrees, colour. */
const LOOK = {
  Earth: { spots: [[55, 95, 20, 48, LAND], [35, 105, 16, 24, LAND], [22, 78, 13, 8, LAND], [50, 25, 12, 26, LAND], [22, 12, 13, 24, DRY], [-6, 24, 24, 13, LAND], [25, 45, 10, 11, DRY], [50, -102, 18, 28, LAND], [32, -98, 12, 15, LAND], [16, -92, 7, 7, LAND], [-6, -60, 14, 16, LAND], [-30, -66, 20, 7, LAND], [-25, 134, 11, 19, DRY], [72, -42, 10, 18, ICE]], bands: [[78, 90, ICE], [-90, -70, ICE]] },
  Mars: { spots: [[5, 70, 14, 11, 'rgba(70,38,26,.5)'], [-25, 20, 9, 40, 'rgba(70,38,26,.35)'], [-30, -80, 10, 30, 'rgba(70,38,26,.35)'], [45, 160, 10, 40, 'rgba(70,38,26,.25)'], [18, -134, 7, 7, 'rgba(235,190,150,.5)'], [-42, 70, 9, 12, 'rgba(235,190,150,.45)']], bands: [[82, 90, ICE], [-90, -84, ICE]] },
  Jupiter: { bands: [[50, 90, 'rgba(110,95,90,.35)'], [22, 32, 'rgba(125,88,58,.4)'], [7, 18, 'rgba(140,84,52,.5)'], [-6, 6, 'rgba(245,232,210,.35)'], [-20, -8, 'rgba(140,84,52,.5)'], [-38, -29, 'rgba(125,88,58,.32)'], [-90, -52, 'rgba(110,95,90,.35)']], spots: [[-22, 0, 7, 13, 'rgba(178,74,46,.85)'], [-33, 90, 4, 5, 'rgba(245,235,220,.6)'], [14, -120, 3, 9, 'rgba(90,58,42,.5)'], [-33, 130, 3, 4, 'rgba(245,235,220,.6)']] },
  Saturn: { bands: [[60, 90, 'rgba(140,120,85,.4)'], [28, 40, 'rgba(150,125,85,.3)'], [4, 14, 'rgba(240,225,185,.3)'], [-22, -8, 'rgba(150,125,85,.35)'], [-90, -50, 'rgba(140,120,85,.35)']], spots: [[38, 40, 4, 9, 'rgba(250,240,215,.45)']] },
  Uranus: { bands: [[45, 90, 'rgba(235,250,252,.28)'], [-30, -10, 'rgba(90,150,165,.18)']], spots: [[28, 10, 4, 8, 'rgba(240,252,255,.45)']] },
  Neptune: { bands: [[-50, -30, 'rgba(30,45,120,.3)'], [15, 30, 'rgba(130,160,240,.18)']], spots: [[-20, 0, 7, 15, 'rgba(25,38,105,.65)'], [-32, 4, 3, 13, 'rgba(225,235,255,.55)'], [30, 140, 3, 16, 'rgba(225,235,255,.4)']] },
  Venus: { bands: [[25, 45, 'rgba(250,238,215,.25)'], [-15, 5, 'rgba(165,125,80,.2)'], [-55, -35, 'rgba(250,238,215,.22)']], spots: [[12, 30, 9, 45, 'rgba(250,240,220,.22)'], [-25, 170, 8, 50, 'rgba(160,120,75,.22)']] },
  Pluto: { spots: [[20, 170, 20, 16, 'rgba(240,228,212,.85)'], [22, 200, 15, 13, 'rgba(240,228,212,.8)'], [-6, 110, 11, 45, 'rgba(70,42,32,.6)'], [-4, 0, 10, 35, 'rgba(70,42,32,.45)']] },
  Io: { spots: [[-10, 0, 9, 9, 'rgba(150,60,30,.55)'], [20, 60, 6, 7, 'rgba(70,50,30,.6)'], [-20, 130, 7, 8, 'rgba(70,50,30,.6)'], [10, -110, 6, 6, 'rgba(70,50,30,.6)'], [40, -50, 8, 14, 'rgba(250,240,190,.5)']] },
  Iapetus: { spots: [[0, -90, 45, 75, 'rgba(38,28,22,.8)']] },
  Titan: { bands: [[50, 90, 'rgba(110,80,40,.25)']], spots: [[-8, 60, 9, 40, 'rgba(110,80,40,.3)'], [10, -120, 10, 30, 'rgba(110,80,40,.22)']] },
  Sun: { spots: [[14, 20, 2.5, 4, 'rgba(120,60,10,.6)'], [-17, 150, 2, 3, 'rgba(120,60,10,.55)'], [19, -100, 2, 3.5, 'rgba(120,60,10,.55)']] }
};
/* everything else gets craters, always the same ones for the same world */
function craters(name) {
  let s = 7; for (const c of name) s = (s * 31 + c.charCodeAt(0)) % 2147483647;
  const r = () => (s = s * 48271 % 2147483647) / 2147483647;
  return { spots: Array.from({ length: 26 }, (_, i) => { const a = 3 + 11 * r() ** 2; return [Math.asin(r() * 1.8 - .9) / RAD, r() * 360, a, a, i % 4 ? `rgba(20,16,14,${.14 + r() * .16})` : 'rgba(255,255,255,.16)']; }) };
}
const look = p => LOOK[p.n] || (LOOK[p.n] = craters(p.n));

/* latitude and longitude (radians, 0 facing us) -> flat position on a unit disc; d > 0 is the near side */
function on(lat, lon) { const c = Math.cos(lat), y = Math.sin(lat), z = c * Math.cos(lon); return { x: c * Math.sin(lon), y: -(y * cB - z * sB), d: z * cB + y * sB }; }
function patch([lat, lon, h, w, col], r, spin) {
  const a = lat * RAD, b = lon * RAD + spin; if (on(a, b).d < -.55) return; let seen = false; const pts = [];
  for (let k = 0; k < 22; k++) {
    const t = k / 22 * 6.2832, la = Math.max(-1.55, Math.min(1.55, a + h * RAD * Math.sin(t))), q = on(la, b + w * RAD * Math.cos(t) / Math.max(.35, Math.cos(a)));
    if (q.d > 0) seen = true; else { const l = Math.hypot(q.x, q.y) || 1; q.x /= l; q.y /= l; } pts.push(q);
  }
  if (!seen) return; ctx.fillStyle = col; ctx.beginPath(); for (const q of pts) ctx.lineTo(q.x * r, q.y * r); ctx.fill();
}
function band([from, to, col], r) {
  ctx.fillStyle = col; ctx.beginPath(); const N = 24, line = (la, k) => { const q = on(la * RAD, (k / N - .5) * 2 * Math.PI * .999); ctx.lineTo(q.x * r, q.y * r); };
  /* the part of a circle of latitude we can see, or all of it near the pole facing us */
  const arc = (la, back) => { const c = Math.tan(la * RAD) * sB / cB, w = c >= 1 ? Math.PI : c <= -1 ? 0 : Math.acos(-c); for (let k = 0; k <= N; k++) { const q = on(la * RAD, w * (2 * (back ? N - k : k) / N - 1)); ctx.lineTo(q.x * r, q.y * r); } };
  if (to >= 90) arc(from); else if (from <= -90) { arc(to); ctx.lineTo(r * 1.2, r * 1.2); ctx.lineTo(-r * 1.2, r * 1.2); } else { arc(from); arc(to, true); }
  if (to >= 90) { ctx.lineTo(r * 1.2, -r * 1.2); ctx.lineTo(-r * 1.2, -r * 1.2); }
  ctx.fill();
}
/* spin: how far round it has turned, in turns. tilt: degrees, or null. blur: 0 sharp, 1 spinning too fast to see. */
export function globe(p, x, y, r, { spin = 0, tilt = null, blur = 0, axis = true } = {}) {
  const a = (spin % 1) * 2 * Math.PI, L = look(p), sun = p.n === 'Sun', o = { x: 0, y: 0 }, saturn = p.n === 'Saturn';
  ctx.save(); ctx.translate(x, y); ctx.rotate((tilt || 0) * RAD);
  if (axis && tilt !== null) { ctx.strokeStyle = 'rgba(242,194,114,.75)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -r * 1.3); ctx.lineTo(0, r * 1.3); ctx.stroke(); }
  const real = realness(p, r);
  if (real < 1) {
  if (saturn) rings(o, r, Math.PI, 2 * Math.PI, sB);
  if (sun) drawSun(o, r); else { ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill(); }
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.clip();
  for (const b of L.bands || []) band(b, r);
  if (blur < 1) {
    ctx.globalAlpha = 1 - blur; for (const s of L.spots) patch(s, r, a);
    if (r > 14) {
      ctx.strokeStyle = sun ? 'rgba(120,70,20,.28)' : 'rgba(255,255,255,.17)'; ctx.lineWidth = 1;
      for (let m = 0; m < 12; m++) { ctx.beginPath(); let pen = false; for (let k = -9; k <= 9; k++) { const q = on(k * 10 * RAD, m * Math.PI / 6 + a); if (q.d < 0) { pen = false; continue; } if (pen) ctx.lineTo(q.x * r, q.y * r); else ctx.moveTo(q.x * r, q.y * r); pen = true; } ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  }
  if (real) { ctx.save(); ctx.rotate(-(tilt || 0) * RAD); ctx.translate(-x, -y); paint(p, x, y, r, posed(tilt || 0, a), SIDE, { alpha: real, blur }); ctx.restore(); }
  if (axis && tilt !== null) { ctx.strokeStyle = 'rgba(242,194,114,.9)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -r * 1.3); ctx.lineTo(0, -r * cB); ctx.stroke(); ctx.fillStyle = '#F2C272'; ctx.beginPath(); ctx.arc(0, -r * 1.3, 2.2, 0, 6.283); ctx.fill(); } /* the dot marks north */
  ctx.restore();
  if (real === 1) return;
  if (!sun && r > 2) shade({ x, y }, r, 0);
  if (saturn) { ctx.save(); ctx.globalAlpha = 1 - real; ctx.translate(x, y); ctx.rotate((tilt || 0) * RAD); rings(o, r, 0, Math.PI, sB); ctx.restore(); }
}
