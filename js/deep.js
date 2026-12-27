/* Everything beyond the planets: background stars, Kuiper belt, heliopause, Oort cloud, nearby stars, galaxies.
   Each layer fades in and out by zoom depth, see band(). */
import { S, cam, ctx } from './state.js';
import { w2s, turn } from './camera.js';
import { label, CHOSEN, MONO } from './labels.js';
import { PXLY, GALAXY, STARS, GALAXIES, SGR_A } from './places.js';

const TAU = 2 * Math.PI, rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)];
const lerp = (l, a, b) => Math.min(1, Math.max(0, (l - a) / (b - a)));
/* 0..1: fades in between zoom depths a and b, out between c and d (powers of ten) */
const band = (z, a, b, c, d) => { const l = Math.log10(z); return Math.min(lerp(l, a, b), 1 - lerp(l, c, d)); };

/* ---- backdrop: stars all around, seen in perspective so they turn with the view ---- */
let backdrop = [], shown = [], key = '';
export function genStars() {
  const n = Math.min(16000, Math.round(S.W * S.H / 80)), cols = ['#ffffff', '#ffffff', '#cfe0ff', '#ffe9c9'];
  backdrop = Array.from({ length: n }, () => { const z = rnd() * 2 - 1, t = rnd() * TAU, q = Math.sqrt(1 - z * z); return { x: q * Math.cos(t), y: q * Math.sin(t), z, r: .3 + rnd() * 1.1, a: .12 + rnd() * .7, tw: rnd() * 6, c: pick(cols) }; });
  key = '';
}
export function drawStars(now, fade = 1) {
  const { W, H } = S, k = [W, H, S.vt, S.vy].join();
  if (k !== key) {
    key = k; shown = []; const F = Math.max(W, H) * .8;
    for (const s of backdrop) { const q = turn(s.x, s.y, s.z); if (q.d > -.2) continue; const x = W / 2 - q.x / q.d * F, y = H / 2 - q.y / q.d * F; if (x > 0 && x < W && y > 0 && y < H) shown.push({ s, x, y }); }
  }
  if (fade <= 0) return;
  for (const { s, x, y } of shown) { ctx.globalAlpha = fade * s.a * (.82 + .18 * Math.sin(now / 900 + s.tw)); ctx.fillStyle = s.c; ctx.fillRect(x, y, s.r, s.r); }
  ctx.globalAlpha = 1;
}
/* from outside the galaxy there are no foreground stars left to see */
export const starFade = () => lerp(Math.log10(cam.z), -9.4, -7.6);

/* ---- scattered dots ---- */
const KUIPER = Array.from({ length: 520 }, () => ({ au: 30 + rnd() * 20, th: rnd() * TAU, up: (rnd() - .5) * .35, s: rnd() < .5 ? 1 : 1.6, al: .22 + rnd() * .4 }));
const OORT = Array.from({ length: 1300 }, () => { const r = (2000 + Math.pow(rnd(), 1.15) * 98000) * 64, z = rnd() * 2 - 1, t = rnd() * TAU, q = Math.sqrt(1 - z * z); return { x: r * q * Math.cos(t), y: r * q * Math.sin(t), z: r * z, al: .2 + rnd() * .4 }; });
const GSTARS = Array.from({ length: 1700 }, () => {
  const u = rnd(); let r, a, up = (rnd() - .5) * 1200;
  if (u < .2) { r = Math.pow(rnd(), 2) * 8000; a = rnd() * TAU; up = (rnd() + rnd() - 1) * 4000 * Math.exp(-r / 4000); }
  else if (u < .85) { const th = rnd() * 9.7; r = Math.min(49000, 2600 * Math.exp(.3 * th) * (.88 + rnd() * .24)); a = (rnd() < .5 ? 0 : Math.PI) + th + (rnd() - .5) * .5; }
  else { r = Math.sqrt(rnd()) * 47000; a = rnd() * TAU; }
  const p = Math.cos(a) * r * PXLY, q = Math.sin(a) * r * PXLY, h = up * PXLY, { at, u: U, v: V, up: N } = GALAXY;
  return { x: at.x + U.x * p + V.x * q + N.x * h, y: at.y + U.y * p + V.y * q + N.y * h, z: at.z + U.z * p + V.z * q + N.z * h, s: rnd() < .75 ? 1.2 : 1.9, al: .18 + rnd() * .42, c: pick(['#ffffff', '#cfe0ff', '#ffe9c9', '#ffd9a0']) };
});

const onScreen = (s, m) => s.x > -m && s.x < S.W + m && s.y > -m && s.y < S.H + m;
function glow(R, stops) { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R); for (const [o, c] of stops) g.addColorStop(o, c); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill(); }

/* stars and galaxies that can be clicked this frame */
export let deepHits = [];
export function drawDeep() {
  const { W, H } = S, z = cam.z, sun = w2s(0, 0, 0); deepHits = [];
  const hit = (p, s, r) => deepHits.push({ p, x: s.x, y: s.y, r });

  const ga = band(z, -10.9, -9.9, -7.2, -6);
  if (ga > 0) {
    const c = w2s(GALAXY.at.x, GALAXY.at.y, GALAXY.at.z), R = GALAXY.r * z, u = turn(GALAXY.u.x, GALAXY.u.y, GALAXY.u.z), v = turn(GALAXY.v.x, GALAXY.v.y, GALAXY.v.z);
    if (onScreen(c, R + W)) {
      ctx.save(); ctx.transform(u.x, u.y, v.x, v.y, c.x, c.y);
      glow(R, [[0, `rgba(255,236,205,${.32 * ga})`], [.14, `rgba(228,228,250,${.15 * ga})`], [.65, `rgba(192,200,242,${.05 * ga})`], [1, 'rgba(192,200,242,0)']]); ctx.restore();
      for (const st of GSTARS) { const s = w2s(st.x, st.y, st.z); if (!onScreen(s, 3)) continue; ctx.globalAlpha = st.al * ga; ctx.fillStyle = st.c; ctx.fillRect(s.x, s.y, st.s, st.s); }
      ctx.globalAlpha = 1;
      if (R > 30 && R < H * 3) label('Milky Way', c.x, c.y - R * Math.hypot(u.y, v.y) - 10, `rgba(206,214,232,${.8 * ga})`, 80);
    }
    if (S.sel === SGR_A) { ring(c, 9); label('Sagittarius A*', c.x, c.y - 16, 'rgba(242,194,114,.95)', CHOSEN); }
    if (onScreen(sun, 40)) { ctx.strokeStyle = `rgba(242,194,114,${.85 * ga})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(sun.x, sun.y, 6, 0, TAU); ctx.stroke(); label('You are here \u00b7 Sun', sun.x, sun.y - 13, `rgba(242,194,114,${.85 * ga})`, 90); }
  }
  for (const g of GALAXIES) {
    const s = w2s(g.at.x, g.at.y, g.at.z), R = g.rp * z; if (R < 1.4 || !onScreen(s, R + 220)) continue;
    const al = Math.min(1, (R - 1.2) / 8);
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(g.tl); ctx.scale(1, g.ry);
    glow(R, [[0, `rgba(255,240,216,${.5 * al})`], [.25, `rgba(222,226,250,${.2 * al})`], [1, 'rgba(202,208,246,0)']]); ctx.restore();
    if (R > 6) { hit(g, s, Math.min(R, 60)); label(g.n, s.x, s.y + R * g.ry + 16, `rgba(206,214,232,${.9 * al})`, S.sel === g ? CHOSEN : 50, { sub: g.sub, subCol: `rgba(170,180,205,${.7 * al})` }); }
  }

  const na = band(z, -6.3, -5.6, -4.3, -3.6);
  if (na > 0) {
    for (const st of STARS) {
      const s = w2s(st.at.x, st.at.y, st.at.z); if (!onScreen(s, 80)) continue;
      if (na > .4) hit(st, s, 10);
      ctx.globalAlpha = na; ctx.fillStyle = st.col; ctx.beginPath(); ctx.arc(s.x, s.y, 1.8, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      /* Proxima sits almost on top of Alpha Centauri, so its label goes below */
      const below = st.n.startsWith('Proxima'); if (S.sel === st) ring(s, 7);
      label(st.n + ' \u00b7 ' + st.ly + ' ly', s.x, s.y + (below ? 18 : -11), S.sel === st ? `rgba(242,194,114,${na})` : `rgba(206,214,232,${.85 * na})`, S.sel === st ? CHOSEN : 60 - st.ly, { font: MONO });
    }
    ctx.fillStyle = `rgba(242,194,114,${.9 * na})`; ctx.beginPath(); ctx.arc(sun.x, sun.y, 1.8, 0, TAU); ctx.fill(); label('Sun', sun.x, sun.y - 9, `rgba(242,194,114,${.9 * na})`, 90, { font: MONO });
  }

  const oa = band(z, -6.1, -5.4, -3.9, -3.1);
  if (oa > 0) {
    ctx.fillStyle = '#9FB0CC'; for (const d of OORT) { const s = w2s(d.x, d.y, d.z); if (!onScreen(s, 2)) continue; ctx.globalAlpha = d.al * oa; ctx.fillRect(s.x, s.y, 1.2, 1.2); } ctx.globalAlpha = 1;
    const y = sun.y + 64 * 6e4 * z; if (y > 0 && y < H && 64 * 6e4 * z > 40) label('Oort cloud', sun.x, y, `rgba(159,176,204,${.75 * oa})`, 1, { font: MONO });
  }

  /* planetary region: compressed mode squeezes these with the planets */
  const px = au => S.dist === 'true' ? 64 * au : 64 * Math.sqrt(au), ct = Math.max(Math.abs(S.cosT), .02);
  const ha = band(z, -3.1, -2.5, -1.5, -1);
  if (ha > 0) { const r = px(120) * z; ctx.setLineDash([6, 6]); ctx.strokeStyle = `rgba(150,190,230,${.3 * ha})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(sun.x, sun.y, r, r * ct, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); label('heliopause \u00b7 ~120 AU', sun.x, sun.y - r * ct - 8, `rgba(170,200,230,${.7 * ha})`, 2, { font: MONO }); }
  const ka = band(z, -2.9, -2.3, -1, -.5);
  if (ka > 0) {
    ctx.fillStyle = '#8E9AB5'; for (const k of KUIPER) { const r = px(k.au), s = w2s(r * Math.cos(k.th), r * Math.sin(k.th), r * k.up * Math.sin(k.th + k.up * 40)); if (!onScreen(s, 2)) continue; ctx.globalAlpha = k.al * ka; ctx.fillRect(s.x, s.y, k.s, k.s); } ctx.globalAlpha = 1;
    const l = w2s(Math.cos(2.4) * px(42), Math.sin(2.4) * px(42), 0); if (onScreen(l, 0)) label('Kuiper belt', l.x, l.y, `rgba(142,154,181,${.75 * ka})`, 1, { font: MONO });
  }
}
function ring(s, r) { ctx.strokeStyle = 'rgba(242,194,114,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, TAU); ctx.stroke(); }
