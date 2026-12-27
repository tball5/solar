import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url), read = f => readFileSync(new URL(f, root), 'utf8'), dir = d => readdirSync(new URL(d, root)).map(f => d + f);
const list = [...read('sw.js').match(/const FILES = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
test('every file the page needs is saved for offline use', () => {
  const need = ['./', ...dir('js/'), ...dir('css/'), ...dir('fonts/').filter(f => f.endsWith('.woff2'))]; assert.deepEqual([...list].sort(), need.sort());
});
test('nothing is loaded from another site', () => {
  for (const f of ['index.html', 'css/style.css']) assert.doesNotMatch(read(f), /(?:src|href|url)\s*[=(]\s*["']?https?:[^"')]*\.(?:css|js|woff2?|png|webp|jpg)|<link[^>]+https?:/);
});
test('the install details point at real files', () => {
  const m = JSON.parse(read('manifest.webmanifest')); for (const i of m.icons) assert.ok(existsSync(new URL(i.src, root)), i.src);
  for (const [, f] of read('index.html').matchAll(/<(?:link|script)[^>]+(?:href|src)="([^"]+)"/g)) assert.ok(existsSync(new URL(f, root)), f);
});
