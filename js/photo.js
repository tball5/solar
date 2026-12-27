/* Realistic planets: real maps wrapped around a globe, lit from the sun's true direction. This only paints the globe itself;
   orbits, names and everything else stay as they are, drawn on top. Pictures are fetched the first time a planet is big enough to need them. */
import { S, ctx } from './state.js';

/* map: its picture. flat: how squashed it is, pole to pole. kind: 0 rock, 1 gas, 2 Earth. air: colour of its rim, and how strong. */
const LOOK = {
  Mercury: { map: 'mercury.webp', kind: 0 }, Venus: { map: 'venus.webp', kind: 1, air: [1, .9, .7, .25] },
  Earth: { map: 'earth.webp', extra: ['earth-night.webp', 'earth-clouds.webp'], kind: 2, flat: .9966, air: [.35, .62, 1, 1] }, Moon: { map: 'moon.webp', kind: 0 },
  Mars: { map: 'mars.webp', kind: 0, flat: .9941, air: [.95, .7, .5, .22] }, Jupiter: { map: 'jupiter.webp', kind: 1, flat: .9351 },
  Saturn: { map: 'saturn.webp', extra: [null, null, 'saturn-rings.png'], kind: 1, flat: .902, rings: true },
  Uranus: { map: 'uranus.webp', kind: 1, flat: .9771, air: [.6, .9, .95, .2] }, Neptune: { map: 'neptune.webp', kind: 1, flat: .9829, air: [.4, .55, 1, .25] }
};
export const hasPhoto = p => !!p && p.n in LOOK;
const SMALL = 4, REACH = 2.3; /* below this radius the plain dot does as well; rings reach this many radii */

const VERT = `#version 300 es
void main(){vec2 q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(q,0.,1.);}`;
/* Axes: x right, y down, z toward us. N, P, E: the planet's north, longitude 0 and longitude 90 east. L: toward the sun. */
const FRAG = `#version 300 es
precision highp float;
uniform vec3 N,P,E,L; uniform vec4 at,air; uniform float flatness,blur,scale; uniform int kind; uniform bool ringed;
uniform sampler2D map,night,clouds,ring; out vec4 o;
const float PI=3.14159265,IN=1.2388,OUT=2.2694;
vec3 body(vec3 v){return vec3(dot(v,P),dot(v,E),dot(v,N)/flatness);}
/* when it spins too fast to follow, smear the map along the way it turns */
vec4 wrap(sampler2D t,vec2 u,vec2 gx,vec2 gy){if(blur<=0.)return textureGrad(t,u,gx,gy);vec4 c=vec4(0.);for(int i=0;i<16;i++)c+=textureGrad(t,u+vec2((float(i)-7.5)/16.*blur,0.),gx+vec2(blur/16.,0.),gy);return c/16.;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,at.w-gl_FragCoord.y)*scale+at.xy; vec3 O=body(vec3(p,0.)),D=body(vec3(0.,0.,1.));
  float a=dot(D,D),b=dot(O,D),disc=b*b-a*(dot(O,O)-1.),cover=clamp(disc/max(fwidth(disc),1e-9)+.5,0.,1.),t=(-b+sqrt(max(disc,0.)))/a;
  vec3 h=O+t*D; h/=max(length(h),1e-6); vec3 m=normalize(vec3(h.xy,h.z/flatness)),n=m.x*P+m.y*E+m.z*N,v=vec3(p,t);
  vec2 u=vec2(atan(h.y,h.x)/(2.*PI)+.5,.5-asin(clamp(h.z,-1.,1.))/PI),w=vec2(fract(u.x+.5),u.y);
  /* across the date line the map jumps from one edge to the other: measure its stretch on the copy that doesn't */
  vec2 gx=dFdx(u),gy=dFdy(u); if(fwidth(w.x)<fwidth(u.x)){gx=dFdx(w);gy=dFdy(w);}
  float mu=dot(n,L),sun=max(mu,0.),q=-dot(vec3(p,0.),N)/(abs(N.z)<1e-4?1e-4:N.z); vec3 R=vec3(p,q); float rr=length(R),ru=(rr-IN)/(OUT-IN); vec4 rc=texture(ring,vec2(ru,.5)); float rw=max(fwidth(rr),1e-9);
  vec3 c=wrap(map,u,gx,gy).rgb;
  if(kind==2){
    float sea=smoothstep(.02,.14,c.b-max(c.r,c.g)); c=mix(c,c*vec3(.45,.6,.72),sea);
    float cl=wrap(clouds,u,gx,gy).r; vec2 s=vec2(dot(L,m.x*E-m.y*P),-dot(L,N))*.0022; float sh=wrap(clouds,u+s,gx,gy).r;
    vec3 hv=normalize(L+vec3(0.,0.,1.)); float glint=pow(max(dot(n,hv),0.),110.)*sea*.32*(1.-cl);
    c=mix(c*(1.-.35*sh),vec3(.97),cl*.92); c=c*pow(sun,.75)*1.12+vec3(1.,.93,.8)*glint*step(0.,mu);
    c*=mix(vec3(1.,.72,.52),vec3(1.),smoothstep(0.,.28,mu)); vec3 li=wrap(night,u,gx,gy).rgb; c+=max(li-.05,0.)*vec3(1.9,1.6,1.15)*(1.-smoothstep(-.16,.06,mu))*(1.-.7*cl); c+=vec3(.012,.018,.034);
  }else if(kind==1)c*=pow(sun,.85)*mix(.72,1.08,sqrt(max(n.z,0.)))+.05; else c*=pow(sun,.62)*1.12+.05;
  /* the rings' shadow: follow the light back from here to the ring plane. A low sun squeezes it, so blur to match */
  float ln=dot(L,N),k=-dot(v,N)/(abs(ln)<1e-4?1e-4:ln),d=length(v+k*L),fd=fwidth(d);
  if(ringed&&k>0.&&d>IN-fd&&d<OUT+fd)c*=1.-.82*textureLod(ring,vec2((d-IN)/(OUT-IN),.5),clamp(log2(fd*994.),1.,8.)).a*clamp((OUT-d)/fd+.5,0.,1.)*clamp((d-IN)/fd+.5,0.,1.);
  float rim=pow(1.-max(n.z,0.),2.6); c+=air.rgb*air.a*rim*.75*smoothstep(-.18,.5,mu);
  o=vec4(clamp(c,0.,1.),1.)*cover;
  if(air.a>.5){float r=length(p),g=exp(-max(r-.997,0.)/.011)*.8*smoothstep(-.25,.45,dot(vec3(p/max(r,1e-6),0.),L)); vec3 gl=air.rgb*g; o+=vec4(gl,g*.7)*(1.-cover);}
  if(ringed&&rr>IN-rw&&rr<OUT+rw){
    vec3 A=body(R),B=body(L); float aa=dot(B,B),bb=dot(A,B),dd=bb*bb-aa*(dot(A,A)-1.); float dark=bb<0.?smoothstep(0.,.05,dd):0.;
    /* seen from the side the sun lights, or by what filters through from the other */
    float lit=sign(dot(L,N))==sign(N.z)?1.7:mix(1.15,.42,rc.a); vec3 col=rc.rgb*vec3(1.05,.98,.86)*lit*(1.-.93*dark); vec4 rg=vec4(min(col,1.),1.)*rc.a*clamp((OUT-rr)/rw+.5,0.,1.)*clamp((rr-IN)/rw+.5,0.,1.);
    if(cover<=0.||q>t)o=rg+o*(1.-rg.a); else o=o+rg*(1.-o.a);
  }
}`;

let gl = null, view = null, prog = null, uni = {}, tries = 0; const pics = new Map();
function begin() {
  if (gl || tries > 2) return !!gl; tries++;
  if (!view) {
    view = document.createElement('canvas');
    view.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; last = ''; pics.clear(); tries = 9; });
    view.addEventListener('webglcontextrestored', () => { tries = 0; });
  }
  const g = view.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, preserveDrawingBuffer: true }); if (!g) return false;
  const pr = g.createProgram();
  for (const [type, src] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]]) { const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) console.warn(g.getShaderInfoLog(s)); g.attachShader(pr, s); }
  g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) return false;
  g.useProgram(pr); g.bindVertexArray(g.createVertexArray()); uni = {};
  for (const k of ['N', 'P', 'E', 'L', 'at', 'air', 'flatness', 'blur', 'scale', 'kind', 'ringed']) uni[k] = g.getUniformLocation(pr, k);
  ['map', 'night', 'clouds', 'ring'].forEach((k, i) => g.uniform1i(g.getUniformLocation(pr, k), i));
  gl = g; prog = pr; return true;
}
export const photosWork = () => begin();
/* called when a picture can't be fetched */
export const trouble = { say: null };

function picture(name) {
  let p = pics.get(name); if (p) return p;
  p = { tex: null, at: 0, bad: false }; pics.set(name, p); const g = gl, img = new Image();
  img.onload = () => {
    if (g !== gl) return; const most = g.getParameter(g.MAX_TEXTURE_SIZE); let src = img;
    if (img.width > most) { src = document.createElement('canvas'); src.width = most; src.height = img.height * most / img.width; src.getContext('2d').drawImage(img, 0, 0, src.width, src.height); }
    const t = g.createTexture(), strip = name.endsWith('.png'), any = g.getExtension('EXT_texture_filter_anisotropic'); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, strip ? g.CLAMP_TO_EDGE : g.REPEAT); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    if (any && !strip) g.texParameterf(g.TEXTURE_2D, any.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    p.tex = t; p.at = performance.now();
  };
  img.onerror = () => { p.bad = true; if (trouble.say) trouble.say(); setTimeout(() => { if (pics.get(name) === p) pics.delete(name); }, 20000); }; /* then try again */
  img.src = new URL('../img/' + name, import.meta.url).href; return p;
}
/* How much of the realistic planet to show, 0 to 1. Compare mode always shows it; it fades in once its pictures have arrived. */
export function realness(p, r) {
  const k = LOOK[p.n]; if (!S.real && S.mode !== 'compare' || !k || r < SMALL || !begin()) return 0;
  let at = 0; for (const n of [k.map, ...(k.extra || [])]) if (n) { const q = picture(n); if (!q.tex) at = Infinity; else at = Math.max(at, q.at); }
  return Math.min(1, Math.max(0, (performance.now() - at) / 450)) || 0;
}
/* On a device that can't keep up, paint fewer pixels: 1 is full sharpness. */
let sharp = 1, before = 0, usual = 16;
function pace() {
  const now = performance.now(), gap = now - before; if (gap < 4) return; before = now; if (gap > 1000) return; /* another planet in the same frame, or a pause */
  usual += (Math.min(gap, 200) - usual) * .06; if (usual > 40 && sharp > .4) { sharp *= .7; usual = 25; }
}
let last = ''; /* what the canvas already holds */
/* Paint it at x, y. axes: { pole, prime, east } and light, as {x, y, d} with d toward us. */
export function paint(p, x, y, r, axes, light, { alpha = 1, blur = 0 } = {}) {
  const k = LOOK[p.n], g = gl, reach = r * (k.rings ? REACH : 1.08) + 2, d = S.poster ? S.dpr : Math.min(S.dpr, 2) * sharp; if (!S.poster) pace();
  /* only the part on screen, so a planet can be far bigger than the window */
  const x0 = Math.max(0, Math.floor(x - reach)), y0 = Math.max(0, Math.floor(y - reach)), x1 = Math.min(S.W, Math.ceil(x + reach)), y1 = Math.min(S.H, Math.ceil(y + reach)); if (x1 <= x0 || y1 <= y0) return;
  const w = Math.ceil((x1 - x0) * d), h = Math.ceil((y1 - y0) * d); if (view.width < w || view.height < h) { view.width = Math.max(w, view.width); view.height = Math.max(h, view.height); last = ''; }
  const near = (v, k) => Math.round(v * k), at = v => { const l = Math.hypot(v.x, v.y, v.d) || 1; return [v.x / l, v.y / l, v.d / l]; }, v3 = (n, v) => g.uniform3f(uni[n], ...at(v));
  /* a planet close up hardly changes from one frame to the next: keep the picture until it would look different */
  const now = [p.n, w, h, near(x - x0, 16), near(y - y0, 16), near(r, 16), near(blur, 50), ...[axes.pole, axes.prime, light].flatMap(at).map(v => near(v, 3000))].join();
  if (now !== last) { last = now;
  g.viewport(0, 0, w, h); v3('N', axes.pole); v3('P', axes.prime); v3('E', axes.east); v3('L', light);
  g.uniform4f(uni.at, (x0 - x) / r, (y0 - y) / r, 0, h); g.uniform1f(uni.scale, 1 / d / r); g.uniform4fv(uni.air, k.air || [0, 0, 0, 0]);
  g.uniform1f(uni.flatness, k.flat || 1); g.uniform1f(uni.blur, blur); g.uniform1i(uni.kind, k.kind); g.uniform1i(uni.ringed, k.rings ? 1 : 0);
  const map = picture(k.map).tex; [0, 1, 2, 3].forEach(i => { const n = i && k.extra && k.extra[i - 1]; g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, n ? picture(n).tex : map); });
  g.disable(g.BLEND); g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.TRIANGLES, 0, 3); }
  ctx.save(); ctx.globalAlpha *= alpha; ctx.drawImage(view, 0, view.height - h, w, h, x0, y0, w / d, h / d); ctx.restore();
}
/* The axes of a globe standing `tilt` degrees over and turned by `spin` radians, seen from a little north of its equator. */
const B = 12 * Math.PI / 180;
export function posed(tilt, spin) {
  const c = Math.cos(tilt * Math.PI / 180), s = Math.sin(tilt * Math.PI / 180), over = (x, y, d) => ({ x: x * c - y * s, y: x * s + y * c, d }), a = Math.cos(spin), b = Math.sin(spin), sB = Math.sin(B), cB = Math.cos(B);
  return { pole: over(0, -cB, sB), prime: over(b, a * sB, a * cB), east: over(a, -b * sB, -b * cB) };
}
export const SIDE = { x: -.86, y: -.12, d: .5 }; /* light for worlds shown off the map */
