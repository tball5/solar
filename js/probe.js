/* Draws the probe from Launch a probe: its path, where it is, and where the planet will be when it gets there. */
import { cam, ctx, bodyPos } from './state.js';
import { clock } from './clock.js';
import { w2s } from './camera.js';
import { label, CHOSEN } from './labels.js';
import { position } from './ephemeris.js';
import { coast } from './transfer.js';

const AMBER = '242,194,114', len = p => Math.hypot(p.x, p.y, p.z);
/* flight: from launch() in transfer.js, plus the planet it is for. off: it has left. */
export const probe = { flight: null, off: false, note: '' };
export const probeAt = d => coast(probe.flight.r, probe.flight.v, d - probe.flight.from);
/* Compressed mode scales each planet's orbit by its own amount, so the path slides from Earth's scale to the planet's:
   it starts on Earth and ends on the planet, exactly where they are drawn. */
function placer(f) {
  const a = Math.log(len(f.r)), b = Math.log(len(position(f.planet.n, f.from + f.days))), k0 = Math.log(f.earth.k), k1 = Math.log(f.planet.k);
  return p => { const k = Math.exp(k0 + (k1 - k0) * (Math.log(len(p)) - a) / (b - a)); return w2s(p.x * k, -p.y * k, p.z * k); };
}
export function drawProbe() {
  const f = probe.flight; if (!f) return;
  /* a probe that arrives stays with the planet; one that misses keeps coasting */
  const put = placer(f), gone = clock.d - f.from, there = probe.off && f.hit && gone >= f.days, now = Math.max(0, f.hit ? Math.min(f.days, gone) : gone);
  const line = (from, to) => { const N = Math.round(Math.min(700, Math.max(160, (to - from) / 6))); ctx.beginPath(); for (let i = 0; i <= N; i++) { const s = put(coast(f.r, f.v, from + (to - from) * i / N)); i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); } ctx.stroke(); };
  ctx.lineWidth = 1.4;
  if (probe.off && now > 0) { ctx.strokeStyle = `rgba(${AMBER},.95)`; line(Math.max(0, now - 2 * f.days), now); }
  if (!probe.off || now < f.days) {
    ctx.setLineDash([3, 5]); ctx.strokeStyle = `rgba(${AMBER},${f.hit ? .6 : .35})`; line(probe.off ? now : 0, f.days);
    /* where the planet will be by then */
    const q = position(f.planet.n, f.from + f.days), k = f.planet.k, g = w2s(q.x * k, -q.y * k, q.z * k), r = Math.max(f.planet.vr * cam.z, 4) + 4;
    ctx.strokeStyle = `rgba(${AMBER},.8)`; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.arc(g.x, g.y, r, 0, 6.283); ctx.stroke(); ctx.setLineDash([]); label(probe.note, g.x, g.y - r - 7, `rgba(${AMBER},.95)`, CHOSEN, { below: 2 * r + 24 });
  }
  if (!probe.off) return;
  const w = there && bodyPos(f.planet), s = w ? w2s(w.x, w.y, w.z) : put(coast(f.r, f.v, now)); ctx.fillStyle = `rgba(${AMBER},.18)`; ctx.beginPath(); ctx.arc(s.x, s.y, 9, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#FFF3DC'; ctx.beginPath(); ctx.arc(s.x, s.y, 3, 0, 6.283); ctx.fill();
  if (!there) label('Your probe', s.x, s.y - 14, '#FFF3DC', CHOSEN);
}
