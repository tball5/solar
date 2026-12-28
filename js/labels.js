/* Names on the map. Collected while drawing, then written on top, most important first;
   a name that would land on another one, or under the readout or zoom bar, moves below
   its body if there is room there, and is left out if not. */
import { S, ctx } from './state.js';

export const SANS = '11px "Space Grotesk",sans-serif', MONO = '10.5px "IBM Plex Mono",monospace';
let queue = [], covered = [], n = 0;
/* rank: higher wins. below: how much lower the second choice of place is */
export function label(text, x, y, col, rank, { font = SANS, sub, subCol, below = 0 } = {}) { queue.push({ text, x, y, col, rank, font, sub, subCol, below }); }
export function writeLabels() {
  if (n++ % 15 === 0) covered = [...document.querySelectorAll('.foot, .zoomctl button, .zt, .cap')].map(e => e.getBoundingClientRect()).filter(r => r.width).map(r => [r.left, r.top, r.right, r.bottom]);
  if (S.poster) { if (!S.poster.names) { queue = []; return; } covered = [[0, S.H - 62, S.W * .7, S.H]]; n = 0; }
  const taken = covered.slice(); ctx.textAlign = 'center';
  queue.sort((a, b) => b.rank - a.rank);
  for (const l of queue) {
    ctx.font = l.font; const w = ctx.measureText(l.text).width / 2 + 1, at = y => [l.x - w, y - 10, l.x + w, y + (l.sub ? 17 : 3)];
    const hits = b => taken.some(t => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]); let box = at(l.y);
    if (box[2] < 0 || box[0] > S.W || box[3] < 0 || box[1] > S.H) continue;
    if (l.rank < CHOSEN && hits(box)) { if (!l.below || hits(box = at(l.y + l.below))) continue; l.y += l.below; }
    taken.push(box); ctx.fillStyle = l.col; ctx.fillText(l.text, l.x, l.y);
    if (l.sub) { ctx.font = MONO; ctx.fillStyle = l.subCol; ctx.fillText(l.sub, l.x, l.y + 14); }
  }
  queue = [];
}
export const CHOSEN = 1e6; /* rank of whatever is selected: always shown */
