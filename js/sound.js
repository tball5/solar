/* An optional, quiet hum made on the spot, so there is nothing to download. Close to a planet it is bright and airy; out among the galaxies it is low and dark. */
import { S, cam } from './state.js';

let ac = null, out, filter, voices = [], on = false, resting = 0;
/* note: times the lowest one. near: how much louder it gets close in; far: out in the galaxies */
const NOTES = [{ note: 1, far: .34, near: .2 }, { note: 1.5, far: .2, near: .18 }, { note: 2, far: .12, near: .2 }, { note: 3, far: .03, near: .13 }, { note: 4.5, far: 0, near: .06 }, { note: 6, far: 0, near: .045 }];
function build() {
  ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0; filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.Q.value = .4; filter.frequency.value = 500;
  const echo = ac.createDelay(2), back = ac.createGain(); echo.delayTime.value = .61; back.gain.value = .42; filter.connect(out); filter.connect(echo); echo.connect(back); back.connect(echo); back.connect(out); out.connect(ac.destination);
  voices = NOTES.map((n, i) => {
    const level = ac.createGain(), swell = ac.createGain(), slow = ac.createOscillator(), depth = ac.createGain(); level.gain.value = 0; swell.gain.value = .75; depth.gain.value = .25; slow.frequency.value = .031 + i * .017; slow.connect(depth); depth.connect(swell.gain); slow.start();
    const pair = [-1, 1].map(side => { const o = ac.createOscillator(); o.type = i < 3 ? 'triangle' : 'sine'; o.detune.value = side * (3 + i); o.connect(level); o.start(); return o; }); level.connect(swell); swell.connect(filter); return { n, level, pair };
  });
}
/* 0 among the galaxies, 1 beside a moon */
const closeness = () => S.mode === 'map' ? Math.min(1, Math.max(0, (Math.log10(cam.z) + 10) / 15)) : .75;
function tune(quick) {
  const u = closeness(), t = ac.currentTime, soon = quick ? .05 : .5; filter.frequency.setTargetAtTime(320 * Math.pow(9, u), t, soon);
  for (const { n, level, pair } of voices) { level.gain.setTargetAtTime(n.far + (n.near - n.far) * u, t, soon); for (const o of pair) o.frequency.setTargetAtTime(73.4 * Math.pow(2, u) * n.note, t, soon); }
}
export function setSound(want) {
  if (want && !ac) { try { build(); } catch { return false; } }
  on = want; clearTimeout(resting); if (!ac) return on;
  if (on) { ac.resume(); tune(true); } else resting = setTimeout(() => ac.suspend(), 1500);
  out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(on ? .22 : 0, ac.currentTime, on ? .9 : .3); return on;
}
export const sounding = () => on;
export const output = () => out; /* for checking how loud it is */
let n = 0; export function soundTick() { if (on && ++n % 12 === 0) tune(); }
/* quiet when the page is out of sight */
document.addEventListener('visibilitychange', () => { if (ac && on) document.hidden ? ac.suspend() : ac.resume(); });
