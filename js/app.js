/* Makes the page installable, and able to open with no signal. sw.js does the storing. */
import { $, card } from './ui.js';

const btn = $('installBtn'), installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let offer = null; btn.hidden = installed;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; });
window.addEventListener('appinstalled', () => { btn.hidden = true; });
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
btn.onclick = async () => {
  if (offer) { const o = offer; offer = null; await o.prompt(); return; }
  card({
    title: 'Install the map', text: 'It gets its own icon, fills the screen, and opens even with no signal. ' + (apple
      ? 'Tap your browser\u2019s Share button, then \u201cAdd to Home Screen\u201d.' : 'Open your browser\u2019s menu and look for \u201cInstall\u201d or \u201cAdd to Home Screen\u201d.'), stats: []
  });
};
if ('serviceWorker' in navigator && window.isSecureContext) {
  const keep = () => navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => r.active.postMessage('keep')).catch(() => {}); /* without it the page still works online */
  if (document.readyState === 'complete') keep(); else window.addEventListener('load', keep);
}
