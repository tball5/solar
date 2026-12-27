/* Search: type a name, fly there. */
import { S } from './state.js';
import { PLACES } from './places.js';
import { MOMENTS } from './moments.js';
import { $, select, setZen } from './ui.js';
import { visit } from './timebar.js';
import { TOURS } from './tours.js';
import { start } from './tour.js';
import { openLaunch } from './launch.js';
import { openPoster } from './poster.js';

const box = $('find'), q = $('q'), found = $('found'), none = $('none');
const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u2019']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const ITEMS = [
  ...PLACES.map(p => ({ n: p.n, kind: p.kind === 'Moon' ? 'Moon of ' + p.host : p.kind, go: () => select(p), alias: p.alias })),
  ...MOMENTS.map(m => ({ n: m.n, kind: 'Moment \u00b7 ' + m.at.slice(0, 4), go: () => visit(m), alias: m.at.slice(0, 4) })),
  ...TOURS.map(t => ({ n: t.n, kind: 'Guided tour', go: () => start(t), alias: t.alias })),
  { n: 'Launch a probe', kind: 'Game', go: () => openLaunch(S.sel), alias: 'rocket mission space travel' }, { n: 'Save a picture', kind: 'Tool', go: openPoster, alias: 'poster wallpaper photo print 4k image' }
].map(i => ({ ...i, name: plain(i.n), all: ' ' + plain([i.n, i.alias, i.kind].join(' ')) }));

/* best first: exact name, start of the name, start of any word, anywhere */
function score(i, t) { return i.name === t ? 0 : i.name.startsWith(t) ? 1 : (' ' + i.name).includes(' ' + t) ? 1.5 : i.all.includes(' ' + t) ? 2 : i.all.includes(t) ? 3 : t.split(' ').every(w => i.all.includes(' ' + w)) ? 4 : 9; }
let hits = [], at = 0, back = null;
function show() {
  const t = plain(q.value); hits = t ? ITEMS.map(i => [score(i, t), i]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0]).map(x => x[1]) : ITEMS;
  found.textContent = ''; at = 0;
  hits.forEach((i, k) => {
    const d = document.createElement('div'); d.className = 'hit'; d.id = 'hit' + k; d.setAttribute('role', 'option'); d.append(i.n);
    const s = document.createElement('span'); s.textContent = i.kind; d.append(s); d.onclick = () => pick(k); d.onpointermove = () => { if (at !== k) { at = k; mark(false); } }; found.append(d);
  });
  none.textContent = hits.length ? '' : 'Nothing on this map matches that.'; mark(true);
}
function mark(scroll) {
  [...found.children].forEach((d, k) => d.setAttribute('aria-selected', k === at));
  q.setAttribute('aria-activedescendant', hits.length ? 'hit' + at : ''); if (scroll && found.children[at]) found.children[at].scrollIntoView({ block: 'nearest' });
}
function pick(k) { const i = hits[k]; if (!i) return; close(); i.go(); }
export function openSearch() { setZen(false); back = document.activeElement; box.classList.remove('hidden'); q.value = ''; show(); q.focus(); }
function close() { if (box.classList.contains('hidden')) return; box.classList.add('hidden'); q.blur(); if (back && back !== document.body) back.focus({ preventScroll: true }); }
$('searchBtn').onclick = openSearch;
q.addEventListener('input', show);
q.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (hits.length) at = (at + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; mark(true); }
  else if (e.key === 'Enter') { e.preventDefault(); pick(at); } else if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') close();
  e.stopPropagation();
});
document.addEventListener('pointerdown', e => { if (!box.contains(e.target)) close(); }, true);
