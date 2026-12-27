/* A view as a link. Everything sits after the #, which browsers never send to a server. */
import { S, cam, tgt } from './state.js';
import { byId } from './places.js';
import { measurable } from './measure.js';
import { comparable } from './worlds.js';
import { clock } from './clock.js';
import { toDays, toMs } from './ephemeris.js';
import { freeSide } from './camera.js';

const num = v => String(Number(v.toPrecision(7)));
/* birthday: 'YYYY-MM-DD', only passed when someone chooses to share their birthday */
export function link(birthday) {
  const p = new URLSearchParams();
  if (birthday) p.set('birthday', birthday);
  else if (S.mode === 'compare') return location.origin + location.pathname + '#compare=' + S.compare.map(p => p.id).join(',') + (S.real ? '&look=real' : '');
  else {
    if (!clock.live) p.set('t', new Date(toMs(clock.d)).toISOString().slice(0, 16) + 'Z');
    if (S.sel && S.sel.pair) p.set('measure', S.sel.ends.map(b => b.id).join(',')); else if (S.sel) p.set('body', S.sel.id);
    if (S.mode === 'true') p.set('view', 'size');
    /* the span of world that fits the short side, so it frames the same on any screen */
    if (S.interacted) { p.set('span', num(freeSide() / tgt.z)); if (!S.follow) p.set('at', [cam.x, cam.y, cam.h].map(num).join(',')); }
  }
  if (S.unified) p.set('scale', 'unified'); else if (S.dist === 'true') p.set('scale', 'true');
  if (Math.round(S.tilt)) p.set('tilt', Math.round(S.tilt));
  const yaw = Math.round((S.yaw % 360 + 360) % 360) % 360; if (yaw) p.set('turn', yaw);
  if (S.sizeS !== 1) p.set('size', Math.round((1 - S.sizeS) * 100));
  if (S.craft) p.set('craft', 'on'); else if (S.guest) p.set('craft', S.guest.id);
  if (S.moons) p.set('moons', 'on'); else if (S.moonsOf) p.set('moons', S.moonsOf.id);
  if (S.zone) p.set('zone', 'on');
  if (S.real) p.set('look', 'real');
  const q = p.toString().replace(/%3A/g, ':').replace(/%2C/g, ',');
  return location.origin + location.pathname + (q ? '#' + q : '');
}
/* Links can be edited by anyone, so only known names and sane numbers get through. */
export function parseLink(hash) {
  const p = new URLSearchParams(hash.replace(/^#/, '')), out = {}, n = (k, lo, hi) => { const v = parseFloat(p.get(k)); return v >= lo && v <= hi ? v : null; };
  if (![...p.keys()].length) return null;
  const t = Date.parse(p.get('t') || ''); if (!isNaN(t)) out.d = toDays(t);
  if (/^\d{4}-\d\d-\d\d$/.test(p.get('birthday') || '')) out.birthday = p.get('birthday');
  out.body = byId(p.get('body'));
  const ends = (p.get('measure') || '').split(',').map(byId); if (ends.length === 2 && ends[0] !== ends[1] && ends.every(measurable)) out.measure = ends;
  const set = [...new Set((p.get('compare') || '').split(',').map(byId))].filter(comparable); if (set.length) out.compare = set.slice(0, 4);
  out.craft = p.get('craft') === 'on'; const guest = byId(p.get('craft')); out.guest = guest && guest.craft ? guest : null; out.zone = p.get('zone') === 'on';
  out.moons = p.get('moons') === 'on'; const host = byId(p.get('moons')); out.moonsOf = host && host.moons ? host : null;
  out.real = p.get('look') === 'real';
  out.size = p.get('view') === 'size';
  out.dist = p.get('scale') === 'true' || p.get('scale') === 'unified' ? 'true' : 'compressed'; out.unified = p.get('scale') === 'unified';
  out.tilt = Math.round(n('tilt', 0, 180) ?? 0); out.turn = Math.round(n('turn', 0, 360) ?? 0); out.exaggerate = Math.round(n('size', 0, 100) ?? 0);
  out.span = n('span', .001, 1e15);
  const at = (p.get('at') || '').split(',').map(Number); out.at = at.length === 3 && at.every(v => Number.isFinite(v) && Math.abs(v) < 1e15) ? at : null;
  return out;
}
