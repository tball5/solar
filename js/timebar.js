/* The time bar: live, play, reverse, speed, the date ruler, and the date picker with its moments and birthdays. */
import { S, solve, gapAU, sunAU } from './state.js';
import { PL } from './bodies.js';
import { PLACES } from './places.js';
import { STOPS, clock, date, today, goLive, goTo, scrub, togglePlay, setSpeed, sliderAt, rulerScale, speedName, reverse } from './clock.js';
import { toDays, toMs, moonPosition, AU_KM, LIGHT_AU_PER_DAY, DMIN, DMAX } from './ephemeris.js';
import { flyTo, freeSide, insets, phone } from './camera.js';
import { $, hooks, card, mark, reset, setMode, setScale, setCtrl, lightTime, share } from './ui.js';
import { link } from './share.js';
import { MOMENTS } from './moments.js';

const travel = $('travel'), ruler = $('ruler'), rx = ruler.getContext('2d');
const ICON = { play: 'M4 2.5v11l9-5.5z', pause: 'M4 2.5h3v11H4zM9 2.5h3v11H9z' };
const fmtDay = d => d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
const longDay = d => d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });

/* ---- buttons ---- */
$('liveBtn').onclick = goLive;
$('playBtn').onclick = togglePlay;
$('revBtn').onclick = reverse;
const speed = $('speed');
speed.oninput = () => setSpeed(speed.value / 1000);
for (const s of STOPS) if (s.n) { const t = document.createElement('span'); t.textContent = s.n; t.style.setProperty('--at', s.at); $('marks').append(t); }

let shown = '';
function set(id, text) { const el = $(id); if (el.textContent !== text) el.textContent = text; }
export function updTime() {
  const d = date(), key = [clock.live, clock.playing, clock.dir, clock.v].join();
  set('dateOut', fmtDay(d)); set('timeOut', clock.playing && clock.v > 1.5 ? '' : d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })); /* a blur at high speed */
  if (key !== shown) {
    shown = key;
    $('liveBtn').classList.toggle('on', clock.live); $('liveBtn').setAttribute('aria-pressed', clock.live);
    $('playBtn').setAttribute('aria-label', clock.playing ? 'Pause' : 'Play'); $('playIcon').setAttribute('d', clock.playing ? ICON.pause : ICON.play);
    $('revBtn').classList.toggle('on', clock.dir < 0); $('revBtn').setAttribute('aria-pressed', clock.dir < 0);
    const at = sliderAt(clock.v), name = speedName(clock.v), v = Math.round(at * 1000);
    if (+speed.value !== v) speed.value = v; speed.style.setProperty('--at', at); speed.setAttribute('aria-valuetext', name); set('rateOut', name);
  }
}

/* ---- ruler: drag it to move through time; its scale follows the speed ---- */
const at = (y, m = 0, d = 1, h = 0) => { const t = new Date(2000, m, d, h); t.setFullYear(y, m, d); return t; };
const every = n => ({ days: 365.25 * n, floor: t => at(Math.floor(t.getFullYear() / n) * n), next: t => at(t.getFullYear() + n), label: t => String(t.getFullYear()) });
const UNITS = [
  { days: 1 / 24, floor: t => new Date(Math.floor(t / 36e5) * 36e5), next: t => new Date(+t + 36e5) },
  { days: 1, floor: t => at(t.getFullYear(), t.getMonth(), t.getDate()), next: t => at(t.getFullYear(), t.getMonth(), t.getDate() + 1), label: t => t.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) },
  { days: 30.44, floor: t => at(t.getFullYear(), t.getMonth()), next: t => at(t.getFullYear(), t.getMonth() + 1), label: t => t.toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) },
  every(1), every(10), every(100)
];
let perPx = STOPS[0].perPx;
export function drawRuler(ez) {
  const w = ruler.clientWidth, h = ruler.clientHeight, dpr = S.dpr; if (!w || !h) return;
  if (ruler.width !== Math.round(w * dpr)) { ruler.width = Math.round(w * dpr); ruler.height = Math.round(h * dpr); }
  perPx *= Math.pow(rulerScale(clock.v) / perPx, ez);
  rx.setTransform(dpr, 0, 0, dpr, 0, 0); rx.clearRect(0, 0, w, h);
  const X = d => w / 2 + (d - clock.d) / perPx, left = clock.d - w / 2 * perPx, right = clock.d + w / 2 * perPx;
  const i = Math.max(0, UNITS.findIndex(u => u.days / perPx >= 6));
  const ticks = (u, len, col, label) => {
    rx.strokeStyle = col; rx.lineWidth = 1; rx.beginPath();
    for (let t = u.floor(new Date(toMs(left - u.days))), n = 0; n < 400 && toDays(+t) <= right + 60 * perPx; t = u.next(t), n++) {
      const x = X(toDays(+t)); rx.moveTo(x, h); rx.lineTo(x, h - len); if (label) rx.fillText(u.label(t), x, h - len - 4);
    }
    rx.stroke();
  };
  rx.textAlign = 'center'; rx.font = '10px "IBM Plex Mono",monospace'; rx.fillStyle = 'rgba(170,180,205,.75)';
  const roomy = !!UNITS[i].label && UNITS[i].days / perPx >= 84; /* enough space to name every small tick */
  ticks(UNITS[i], 5, 'rgba(150,170,215,.35)', roomy); if (UNITS[i + 1]) ticks(UNITS[i + 1], 9, 'rgba(180,195,230,.7)', !roomy);
  const n = X(today()); if (!clock.live && n > 0 && n < w) { rx.fillStyle = '#6FA0E8'; rx.beginPath(); rx.arc(n, h - 3, 2.5, 0, 6.283); rx.fill(); }
  rx.fillStyle = '#F2C272'; rx.fillRect(w / 2 - .75, h - 14, 1.5, 14);
}
let dragX = null;
ruler.addEventListener('pointerdown', e => { ruler.setPointerCapture(e.pointerId); dragX = e.clientX; });
ruler.addEventListener('pointermove', e => { if (dragX === null || e.clientX === dragX) return; clock.playing = false; scrub((dragX - e.clientX) * perPx); dragX = e.clientX; });
for (const t of ['pointerup', 'pointercancel']) ruler.addEventListener(t, () => { dragX = null; });
ruler.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1, PageDown: -10, PageUp: 10 }[e.key]; if (k) { e.preventDefault(); clock.playing = false; scrub(k * 10 * perPx); } });

/* ---- date picker ---- */
const iso = d => { const t = new Date(d); return [String(t.getFullYear()).padStart(4, '0'), t.getMonth() + 1, t.getDate()].map(v => String(v).padStart(2, '0')).join('-'); };
/* noon, local time, so the date reads the same wherever it is opened; null if it isn't a real date we cover */
function parseDay(s) {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s); if (!m) return null;
  const t = at(+m[1], m[2] - 1, +m[3], 12); return t.getMonth() === m[2] - 1 && toDays(+t) >= DMIN && toDays(+t) <= DMAX ? t : null;
}
function setTravel(o) {
  if (!o && travel.contains(document.activeElement)) $('dateBtn').focus(); /* so shortcuts work again */
  travel.classList.toggle('hidden', !o); $('dateBtn').classList.toggle('on', o); $('dateBtn').setAttribute('aria-expanded', o);
  if (o) { $('goDate').value = iso(date()); $('bday').max = iso(new Date()); $('travelMsg').textContent = ''; if (phone()) setCtrl(false); }
}
$('dateBtn').onclick = () => setTravel(travel.classList.contains('hidden'));
document.addEventListener('pointerdown', e => { if (!travel.classList.contains('hidden') && !travel.contains(e.target) && !$('dateBtn').contains(e.target)) setTravel(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') setTravel(false); });
$('goForm').onsubmit = e => {
  e.preventDefault(); const t = parseDay($('goDate').value);
  if (!t) { $('travelMsg').textContent = 'Pick a date between 1600 and 2599.'; return; }
  goTo(toDays(+t)); setTravel(false);
};
$('bdayForm').onsubmit = e => { e.preventDefault(); if (birthday($('bday').value)) setTravel(false); else $('travelMsg').textContent = 'Pick a birthday that has already happened.'; };

let was = null; /* the scale someone was using before a moment changed it */
const scaleBack = () => { if (was) setScale(...was); was = null; };
const backToday = ['Back to today', () => { scaleBack(); goLive(); solve(clock.d); reset(false); }];
const light = au => lightTime(au / LIGHT_AU_PER_DAY * 86400);
for (const m of MOMENTS) {
  const b = document.createElement('button'); b.type = 'button'; b.append(m.n);
  const s = document.createElement('span'); s.textContent = fmtDay(new Date(m.at)); b.append(s);
  b.onclick = () => { setTravel(false); visit(m); }; $('moments').append(b);
}
export function visit(m) {
  if (hooks.leave) hooks.leave();
  if (S.mode !== 'map') setMode('map', true);
  const body = PLACES.find(b => b.n === m.body) || null, earth = PL[2], stats = [];
  goTo(toDays(Date.parse(m.at))); solve(clock.d);
  for (const f of m.facts || []) {
    let au, who;
    if (f === 'moon') { const q = moonPosition('Moon', clock.d); au = Math.hypot(q.x, q.y, q.z) * 384400 / AU_KM; who = 'Earth to the moon'; }
    else if (f === 'sun') { au = sunAU(body); who = 'Sun to ' + body.n; } else { au = gapAU(earth, body); who = 'Earth to ' + body.n; }
    stats.push([who, au < .01 ? (Math.round(au * AU_KM / 1000) * 1000).toLocaleString() + ' km' : au.toFixed(2) + ' AU'], ['Light takes', light(au)]);
  }
  if (!body) reset(false);
  S.guest = PLACES.find(b => b.craft && b.n === m.craft) || null; S.moonsOf = body && body.moons ? body : null;
  card({ title: m.n, tag: fmtDay(date()), text: m.text, stats, actions: [backToday] });
  if (!body) return;
  if (m.au || m.unified) { was = was || [S.dist, S.unified]; setScale('true', !!m.unified); } else scaleBack();
  mark(body); flyTo(body, m.au ? freeSide() / 2 / (m.au * 64) : m.unified && freeSide() / (m.unified * body.vr));
}

/* ---- birthdays: the date stays on this page unless someone copies the link ---- */
export function birthday(day, shared) {
  const t = parseDay(day), now = Date.now(); if (!t || +t > now + 432e5) return false;
  if (hooks.leave) hooks.leave();
  const years = Math.max(0, now - t) / 864e5 / 365.25636, km = years * 939.9e6;
  if (S.mode !== 'map') setMode('map', true);
  goTo(toDays(+t)); solve(clock.d); reset(false);
  const far = km < 1e9 ? Math.round(km / 1e6) + ' million' : (km / 1e9).toFixed(1) + ' billion';
  card({
    title: shared ? 'A birthday sky' : 'Your birthday sky', tag: fmtDay(t),
    text: (shared ? `This is where the planets were on ${longDay(t)}. Earth has gone` : `This is where the planets were on ${longDay(t)}, the day you were born. You have ridden Earth`) + ` ${years.toFixed(1)} times around the sun since, about ${far} km. Here is that age in other planets\u2019 years.`,
    stats: PL.filter(p => ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus'].includes(p.n)).map(p => ['Age on ' + p.n, (years / p.per).toFixed(years / p.per < 10 ? 2 : 1)]),
    actions: [['Share this sky (link includes the date)', () => share(link(day))], backToday]
  });
  return true;
}
