/* Save a picture: draws the view again at 4K, without the buttons, and adds a caption. */
import { S, cam, cv, ctx } from './state.js';
import { date } from './clock.js';
import { freeSide, phone } from './camera.js';
import { drawMap } from './draw.js';
import { drawTrue, tc } from './lineup.js';
import { $, toast, fmtDist, viewAU, setZen } from './ui.js';

const box = $('poster'), SHORT = 540; /* the short side in the page's own px: 4 times that is 4K */
let tall = false, names = true, open = false, busy = false;
export const posing = () => open;

/* Draws on the page's own canvas, then copies it. The browser only shows a canvas once the script is done, so nobody sees it happen. */
function shot(scale) {
  const W = tall ? SHORT : SHORT * 16 / 9, H = tall ? SHORT * 16 / 9 : SHORT, old = { ...S }, z = cam.z, t = { ...tc }, wide = S.W, side = freeSide(), size = [cv.width, cv.height], rect = ctx.fillRect;
  const out = document.createElement('canvas');
  try {
    Object.assign(S, { W, H, dpr: scale, VX: W / 2, VY: H * .47, headH: 0, poster: { names, W, H } });
    if (!names) { if (S.sel && S.sel.craft) S.guest = S.sel; S.sel = null; }
    cv.width = Math.round(W * scale); cv.height = Math.round(H * scale); cam.z = z * SHORT / side; tc.z = t.z * W / wide; ctx.setTransform(scale, 0, 0, scale, 0, 0);
    /* stars are small squares on screen: round at this size */
    ctx.fillRect = (x, y, w, h) => { if (w > 4) rect.call(ctx, x, y, w, h); else { ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, w * .56, 0, 6.283); ctx.fill(); } };
    if (S.mode === 'map') drawMap(performance.now(), 0); else drawTrue(performance.now()); caption(W, H, old.sel);
    out.width = cv.width; out.height = cv.height; out.getContext('2d').drawImage(cv, 0, 0);
  } finally { delete ctx.fillRect; Object.assign(S, old, { poster: null }); cam.z = z; Object.assign(tc, t); [cv.width, cv.height] = size; }
  return out;
}
const title = sel => S.mode === 'true' ? 'True size' : sel && sel.pair ? sel.n : sel && sel.n ? sel.n : 'The solar system';
function caption(W, H, sel) {
  const y = H - 26, x = S.mode === 'true' ? W - 26 : 26, /* the sun fills the left of the size line-up */ g = ctx.createLinearGradient(0, H - 90, 0, H); g.addColorStop(0, 'rgba(5,7,15,0)'); g.addColorStop(1, 'rgba(5,7,15,.9)'); ctx.fillStyle = g; ctx.fillRect(0, H - 90, W, 90);
  const day = date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }), mono = s => `${s}px "IBM Plex Mono",monospace`;
  ctx.textAlign = x > 26 ? 'right' : 'left'; ctx.fillStyle = '#E9EDF6'; ctx.font = '600 17px "Space Grotesk",sans-serif'; if ('letterSpacing' in ctx) ctx.letterSpacing = '2.4px'; ctx.fillText(title(sel).toUpperCase(), x, y - 15); if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  ctx.fillStyle = '#8B94AB'; ctx.font = mono(9.5); ctx.fillText(S.mode === 'true' ? 'sizes at true ratio, distances not to scale' : day + (S.unified || !sel ? ' \u00b7 ' + fmtDist(viewAU()) + ' across' : '') + /* only where planets and distances share a scale */
     (S.dist === 'true' ? '' : ' \u00b7 distances compressed'), x, y + 1);
  /* the pictures' license asks for this */
  if (S.real) { ctx.font = mono(6.5); ctx.fillStyle = 'rgba(139,148,171,.75)'; ctx.fillText('Planet pictures: Solar System Scope, CC BY 4.0. Moon: NASA.', x, y + 13); }
}

function preview() {
  $('shape').textContent = ''; for (const [t, n] of [[true, 'Tall'], [false, 'Wide']]) { const b = document.createElement('button'); b.textContent = n; b.classList.toggle('on', t === tall); b.setAttribute('aria-pressed', t === tall); b.onclick = () => { tall = t; preview(); }; $('shape').append(b); }
  $('namesBtn').classList.toggle('on', names); $('namesBtn').setAttribute('aria-pressed', names);
  const c = shot(1.5); $('proof').src = c.toDataURL('image/jpeg', .9); $('posterSize').textContent = (tall ? '2160 \u00d7 3840' : '3840 \u00d7 2160') + ' pixels'; c.width = 0;
}
export function openPoster() {
  if (open) return; if (S.mode === 'compare') { toast('Open the map first, then save a picture'); return; }
  open = true; tall = S.H > S.W; setZen(false); box.classList.remove('hidden'); preview(); $('saveBtn').focus({ preventScroll: true });
}
export function closePoster() { if (!open) return false; open = false; box.classList.add('hidden'); $('proof').removeAttribute('src'); return true; }
async function save() {
  if (busy) return; busy = true; $('saveBtn').textContent = 'Drawing\u2026'; await new Promise(r => setTimeout(r, 40)); /* let the button show it */
  try {
    const c = shot(4), blob = await new Promise(r => c.toBlob(r, 'image/png')); c.width = 0; if (!blob) throw 0;
    const name = title(S.sel).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + date().toISOString().slice(0, 10) + '.png', file = new File([blob], name, { type: 'image/png' });
    /* on a phone the share sheet can save straight to photos */
    if (phone() && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); closePoster(); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); closePoster(); toast('Picture saved');
  } catch { toast('This device couldn\u2019t make a picture that big.'); } finally { busy = false; $('saveBtn').textContent = 'Save picture'; }
}
$('saveBtn').onclick = save; $('posterEnd').onclick = closePoster; $('namesBtn').onclick = () => { names = !names; preview(); }; $('posterBtn').onclick = openPoster;
box.addEventListener('pointerdown', e => { if (e.target === box) closePoster(); });
