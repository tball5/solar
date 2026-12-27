/* Spacecraft on the map: their paths and markers. */
import { S, cam, ctx, bodyPos, chosen, craftWorld, day } from './state.js';
import { CRAFT, flying } from './craft.js';
import { w2s } from './camera.js';
import { label, CHOSEN } from './labels.js';

const MINT = '143,224,196';
/* spacecraft that can be clicked this frame */
export let craftHits = [];
const shown = c => S.craft || c === S.guest || chosen(c);

/* points along each long path in world px, worked out once per scale */
const cache = new Map(); let key = '';
function points(c) {
  const k = S.dist + S.unified; if (k !== key) { key = k; cache.clear(); }
  if (!cache.has(c)) {
    const list = []; c.rows.forEach((r, i) => { const n = c.rows[i + 1]; for (let j = 0; j < (n ? 4 : 1); j++) { const t = n ? r[0] + (n[0] - r[0]) * j / 4 : r[0]; list.push({ t, w: craftWorld(c, t) }); } });
    cache.set(c, list);
  }
  return cache.get(c);
}
/* a line through the points, split further wherever a straight piece would visibly cut the corner */
function trace(pts, at) {
  const { W, H } = S, scr = w => w2s(w.x, w.y, w.z); let pen = false;
  function piece(t0, a, t1, b, n) {
    const m = 40 + Math.hypot(b.x - a.x, b.y - a.y) / 2;
    if (Math.max(a.x, b.x) < -m || Math.min(a.x, b.x) > W + m || Math.max(a.y, b.y) < -m || Math.min(a.y, b.y) > H + m) { pen = false; return; }
    if (n < 16 && Math.hypot(b.x - a.x, b.y - a.y) > 5) { const t = (t0 + t1) / 2, p = scr(at(t)); if (Math.hypot(p.x - (a.x + b.x) / 2, p.y - (a.y + b.y) / 2) > .3) { piece(t0, a, t, p, n + 1); piece(t, p, t1, b, n + 1); return; } }
    if (!pen) ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); pen = true;
  }
  ctx.beginPath(); let a = null, ta = 0;
  for (const { t, w } of pts) { const b = scr(w); if (a) piece(ta, a, t, b, 0); a = b; ta = t; }
  ctx.stroke();
}
const span = (from, to, step, at) => { const n = Math.max(1, Math.ceil((to - from) / step)); return Array.from({ length: n + 1 }, (_, i) => { const t = from + (to - from) * i / n; return { t, w: at(t) }; }); };

/* how far it stands from the sun, or from Earth for one that stays there, in screen px */
function clear(c) { const p = bodyPos(c), o = c.near ? bodyPos(c.nearBody) : { x: 0, y: 0, z: 0 }; return Math.hypot(p.x - o.x, p.y - o.y, p.z - o.z) * cam.z; }

export function drawPaths() {
  for (const c of CRAFT) {
    if (!shown(c) || !flying(c, day) || clear(c) < 14) continue;
    const at = t => craftWorld(c, t), on = chosen(c); ctx.lineWidth = 1;
    const style = a => { ctx.strokeStyle = `rgba(${MINT},${a})`; };
    if (c.loops) { /* one lap around now */
      const half = c.near ? 91 : c.loops / 2; style(on ? .5 : .2); ctx.lineWidth = on ? 1.3 : 1;
      if (c.near) { /* relative to where Earth is now, as moons are drawn */
        const e = bodyPos(c.nearBody), rel = t => { const p = craftWorld(c, t, true); return { x: e.x + p.x, y: e.y + p.y, z: e.z + p.z }; };
        trace(span(Math.max(c.d0, day - half), day + half, 4, rel), rel);
      } else trace(span(Math.max(c.d0, day - half), day + half, 2, at), at);
      continue;
    }
    const all = points(c), now = { t: day, w: at(day) }, past = all.filter(p => p.t < day), next = all.filter(p => p.t > day);
    style(on ? .7 : .28); ctx.lineWidth = on ? 1.4 : 1; trace([...past, now], at);
    if (next.length) { ctx.setLineDash([3, 6]); style(on ? .35 : .12); ctx.lineWidth = 1; trace([now, ...next], at); ctx.setLineDash([]); }
  }
  ctx.lineWidth = 1;
}
export function drawCraft() {
  craftHits = [];
  for (const c of CRAFT) {
    if (!shown(c) || !flying(c, day)) continue;
    const on = chosen(c); if (!on && clear(c) < 14) continue;
    const p = bodyPos(c), s = w2s(p.x, p.y, p.z); if (s.x < -20 || s.x > S.W + 20 || s.y < -20 || s.y > S.H + 20) continue;
    const r = on ? 5 : 3.6; ctx.fillStyle = '#05070F'; ctx.strokeStyle = `rgb(${MINT})`; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(s.x, s.y - r); ctx.lineTo(s.x + r, s.y); ctx.lineTo(s.x, s.y + r); ctx.lineTo(s.x - r, s.y); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (on) { ctx.strokeStyle = 'rgba(242,194,114,.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(s.x, s.y, r + 6, 0, 6.283); ctx.stroke(); }
    craftHits.push({ p: c, x: s.x, y: s.y, r: 9 });
    label(c.n, s.x, s.y - r - 7, `rgba(${MINT},.9)`, on ? CHOSEN : 8, { below: 2 * r + 24 });
  }
}
