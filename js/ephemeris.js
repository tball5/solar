/* Where things really are. Pure maths, no page access, so it runs in the tests too.
   Vectors are heliocentric, in AU, on the J2000 ecliptic: x to the equinox, z north.
   Time is days since J2000 (1 Jan 2000, 12:00). */
export const DAY = 864e5, AU_KM = 149597870.7, LIGHT_AU_PER_DAY = 173.1446;
const J2000 = Date.UTC(2000, 0, 1, 12), CENTURY = 36525, TAU = 2 * Math.PI, RAD = Math.PI / 180;
export const toDays = ms => (ms - J2000) / DAY;
export const toMs = d => J2000 + d * DAY;
/* the orbit data below is good enough to draw across this range */
export const DMIN = toDays(Date.UTC(1600, 0, 1)), DMAX = toDays(Date.UTC(2600, 0, 1));

/* el: a (AU), e, inclination, mean longitude, longitude of perihelion, node (degrees); rate: the same per century.
   Mercury-Neptune: JPL "Approximate Positions of the Planets", table 2a, with table 2b in `fix`.
   The dwarf planets: fitted to JPL Horizons, 1700-2200. */
export const ORBITS = {
  Mercury: { el: [0.38709843, 0.20563661, 7.00559432, 252.25166724, 77.45771895, 48.33961819], rate: [0, 0.00002123, -0.00590158, 149472.67486623, 0.15940013, -0.12214182] },
  Venus: { el: [0.72332102, 0.00676399, 3.39777545, 181.9797085, 131.76755713, 76.67261496], rate: [-0.00000026, -0.00005107, 0.00043494, 58517.8156026, 0.05679648, -0.27274174] },
  Earth: { el: [1.00000018, 0.01673163, -0.00054346, 100.46691572, 102.93005885, -5.11260389], rate: [-0.00000003, -0.00003661, -0.01337178, 35999.37306329, 0.3179526, -0.24123856] },
  Mars: { el: [1.52371243, 0.09336511, 1.85181869, -4.56813164, -23.91744784, 49.71320984], rate: [0.00000097, 0.00009149, -0.00724757, 19140.29934243, 0.45223625, -0.26852431] },
  Ceres: { el: [2.7673123, 0.077830192, 10.594073, 160.74375, 153.0881, 80.557367], rate: [0.000010204853, -0.00041955542, -0.0167978, 7819.4825, 1.698833, -1.4922152] },
  Jupiter: { el: [5.20248019, 0.0485359, 1.29861416, 34.33479152, 14.27495244, 100.29282654], rate: [-0.00002864, 0.00018026, -0.00322699, 3034.90371757, 0.18199196, 0.13024619], fix: [-0.00012452, 0.0606406, -0.35635438, 38.35125] },
  Saturn: { el: [9.54149883, 0.05550825, 2.49424102, 50.07571329, 92.86136063, 113.63998702], rate: [-0.00003065, -0.00032044, 0.00451969, 1222.11494724, 0.54179478, -0.25015002], fix: [0.00025899, -0.13434469, 0.87320147, 38.35125] },
  Uranus: { el: [19.18797948, 0.0468574, 0.77298127, 314.20276625, 172.43404441, 73.96250215], rate: [-0.00020455, -0.0000155, -0.00180155, 428.49512595, 0.09266985, 0.05739699], fix: [0.00058331, -0.97731848, 0.17689245, 7.67025] },
  Neptune: { el: [30.06952752, 0.00895439, 1.7700552, 304.22289287, 46.68158724, 131.78635853], rate: [0.00006447, 0.00000818, 0.000224, 218.46515314, 0.01009938, -0.00606302], fix: [-0.00041348, 0.68346318, -0.10162547, 7.67025] },
  Pluto: { el: [39.48589, 0.24891559, 17.140187, 238.92186, 224.06273, 110.30726], rate: [0.0017243139, 0.00018260763, 0.00032695286, 145.18825, -0.020065506, -0.0076573634] },
  Haumea: { el: [43.102406, 0.19512459, 28.203973, 192.318, 361.90202, 121.94988], rate: [-0.0043747379, -0.00011513603, 0.0016211151, 127.3031, -0.027832431, -0.010174854] },
  Makemake: { el: [45.497338, 0.16039352, 29.001972, 155.61777, 375.49318, 79.445309], rate: [0.0023442387, 0.000091543617, -0.00087550898, 117.38913, 0.042526822, -0.0080218126] },
  Sedna: { el: [505.87815, 0.84937989, 11.928555, 93.272048, 455.68204, 144.40152], rate: [-0.012269617, 0.0000063742572, -0.00001349413, 3.1651383, -0.0012328014, -0.00021534916] },
  Eris: { el: [67.834701, 0.43843195, 43.993323, 21.03924, 187.19921, 35.976496], rate: [-0.0012351719, -0.0000018196054, 0.00064076964, 64.477719, -0.00027105125, 0.00018344444] },
  /* Halley's period changes at every return, so it is timed between its actual perihelion dates. */
  Halley: { el: [17.86, 0.96715, 162.21, 0, 170.7, 58.9], rate: [0, 0, 0, 0, 0, 0],
    perihelia: [[1531, 8, 26], [1607, 10, 27], [1682, 9, 15], [1759, 3, 13], [1835, 11, 16], [1910, 4, 20], [1986, 2, 9.46], [2061, 7, 28.8], [2134, 3, 27], [2209, 2, 3]].map(([y, m, d]) => toDays(Date.UTC(y, m - 1, 1)) + d - 1) }
};

const mod = (x, m) => ((x % m) + m) % m;

/* Orbit shape at time d: a, e, inclination, argument of perihelion, node, mean anomaly (radians). */
export function elements(o, d) {
  const T = d / CENTURY, [a, e, i, L, peri, node] = o.el.map((v, k) => v + o.rate[k] * T);
  let M = L - peri;
  if (o.fix) { const [b, c, s, f] = o.fix; M += b * T * T + c * Math.cos(f * T * RAD) + s * Math.sin(f * T * RAD); }
  if (o.perihelia) {
    const p = o.perihelia; let k = 0;
    while (k < p.length - 2 && d >= p[k + 1]) k++;
    M = 360 * (d - p[k]) / (p[k + 1] - p[k]);
  }
  return { a, e, i: i * RAD, w: (peri - node) * RAD, node: node * RAD, M: mod(M * RAD, TAU) };
}

/* Kepler's equation by Newton's method: mean anomaly -> eccentric anomaly */
export function solveKepler(M, e) {
  let E = e > .8 ? Math.PI : M;
  for (let k = 0; k < 30; k++) { const s = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); E -= s; if (Math.abs(s) < 1e-13) break; }
  return E;
}

/* Point on an orbit at eccentric anomaly E */
export function orbitPoint(q, E) {
  const x = q.a * (Math.cos(E) - q.e), y = q.a * Math.sqrt(1 - q.e * q.e) * Math.sin(E);
  const cw = Math.cos(q.w), sw = Math.sin(q.w), cn = Math.cos(q.node), sn = Math.sin(q.node), ci = Math.cos(q.i);
  const u = x * cw - y * sw, v = x * sw + y * cw;
  return { x: u * cn - v * ci * sn, y: u * sn + v * ci * cn, z: v * Math.sin(q.i) };
}
export function position(name, d) { const q = elements(ORBITS[name], d); return orbitPoint(q, solveKepler(q.M, q.e)); }
export const distance = (p, q) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);

/* Moons, relative to their planet, in units of the moon's mean distance. Degrees and days, fitted to Horizons, 1900-2100.
   i, node: a steady plane, close to the planet's equator, and L, n, peri, dperi: longitude and closest point in it.
   tilt, tnode, dtnode: the moon's own orbit wobbles around that plane. lib: a slow swing back and forth.
   q: Phobos is spiralling in, so it runs ahead. */
export const MOON_ORBITS = {
  Moon: { n: 13.17639647 },
  Phobos: { n: 1128.84475623, L: 174.325, e: 0.01512, peri: 344.76, dperi: 0.435183, i: 26.709, node: 82.906, tilt: 1.075, tnode: 128.29, dtnode: -0.4357895, q: 12.595 },
  Deimos: { n: 285.16188601, L: 217.808, e: 0.00027, peri: 206.29, dperi: 0.017982, i: 25.822, node: 82.821, tilt: 1.791, tnode: 12.86, dtnode: -0.018065 },
  Io: { n: 203.48895829, L: 40.3522, e: 0.00004, peri: 253.96, i: 2.214, node: 337.826 },
  Europa: { n: 101.37472465, L: 235.209, e: 0.00011, peri: 11.95, i: 2.183, node: 337.529 },
  Ganymede: { n: 50.31760726, L: 242.9378, e: 0.00065, peri: 37.27, i: 2.139, node: 337.079 },
  Callisto: { n: 21.57107254, L: 99.5871, e: 0.00575, peri: 11.84, i: 1.984, node: 339.613 },
  Mimas: { n: 381.99449586, L: 120.403, e: 0.01967, peri: 105.64, dperi: 1.000919, i: 28.051, node: 169.527, tilt: 1.573, tnode: 133.02, dtnode: -0.999498, lib: [-43.402, 320.85] },
  Enceladus: { n: 262.73189767, L: 142.305, e: 0.00008, peri: 127.33, dperi: 0.418604, i: 28.051, node: 169.526, tilt: 0.008, tnode: 302.96, dtnode: -0.416916 },
  Tethys: { n: 190.69791108, L: 148.423, e: 0.00014, peri: 264.97, dperi: 0.197971, i: 28.05, node: 169.526, tilt: 1.091, tnode: 219.87, dtnode: -0.197849, lib: [-2.09, 140.82] },
  Dione: { n: 131.53493059, L: 136.949, e: 0.0022, peri: 174.74, dperi: 0.084247, i: 28.046, node: 169.524, tilt: 0.028, tnode: 250.66, dtnode: -0.084187 },
  Rhea: { n: 79.69004598, L: 12.223, e: 0.00013, peri: 187.04, dperi: 0.025197, i: 28.021, node: 169.506, tilt: 0.332, tnode: 310.56, dtnode: -0.027501 },
  Titan: { n: 22.57697363, L: 327.8613, e: 0.02505, peri: 164.23, i: 27.685, node: 169.229 },
  Iapetus: { n: 4.53794998, L: 248.466, e: 0.02841, peri: 39.47, dperi: 0.00028, i: -15.077, node: 329.228, tilt: 3.525, tnode: 124.87, dtnode: -0.000675 },
  Miranda: { n: 254.69066024, L: 323.551, e: 0.00135, peri: 250.51, dperi: 0.055002, i: 97.724, node: 167.642, tilt: 4.426, tnode: 95.8, dtnode: -0.055413 },
  Ariel: { n: 142.8356524, L: 197.961, e: 0.00125, peri: 80.95, dperi: 0.017023, i: 97.738, node: 167.649, tilt: 0.012, tnode: 49.15, dtnode: -0.016069 },
  Umbriel: { n: 86.86887396, L: 246.185, e: 0.00395, peri: 348.06, dperi: 0.007767, i: 97.752, node: 167.654, tilt: 0.085, tnode: 185.52, dtnode: -0.007305 },
  Titania: { n: 41.35141488, L: 276.51, e: 0.00116, peri: 222.56, dperi: 0.002766, i: 97.827, node: 167.684, tilt: 0.066, tnode: 262.35, dtnode: -0.005541 },
  Oberon: { n: 26.73948229, L: 347.508, e: 0.00082, peri: 61.0, dperi: 0.007245, i: 97.844, node: 167.683, tilt: 0.074, tnode: 60.06, dtnode: -0.004137 },
  Triton: { n: 61.26014001, L: 211.75, e: 0.00013, peri: 63.32, dperi: 0.042057, i: 28.126, node: 49.225, tilt: 156.921, tnode: 153.26, dtnode: 0.0014396 },
  Charon: { n: 56.36253038, L: 141.26, e: 0.00016, peri: 352.47, dperi: 0.000007, i: -112.952, node: 47.408, tilt: 0.065, tnode: 13.38, dtnode: -0.000125 }
};
export function moonPosition(name, d) {
  const m = MOON_ORBITS[name], sin = a => Math.sin(a * RAD), cos = a => Math.cos(a * RAD);
  if (name === 'Moon') { /* main terms of the lunar theory (Meeus), taken back from the equinox of date to J2000 */
    const L = 218.3165 + 13.17639648 * d, D = 297.8502 + 12.19074912 * d, Ms = 357.5291 + .98560028 * d, M = 134.9634 + 13.06499295 * d, F = 93.2721 + 13.22935024 * d;
    const lon = L - 3.82394e-5 * d + 6.289 * sin(M) + 1.274 * sin(2 * D - M) + .658 * sin(2 * D) + .214 * sin(2 * M) - .185 * sin(Ms) - .114 * sin(2 * F);
    const lat = 5.128 * sin(F) + .281 * sin(M + F) + .278 * sin(M - F) + .173 * sin(2 * D - F);
    const r = (385001 - 20905 * cos(M) - 3699 * cos(2 * D - M) - 2956 * cos(2 * D) - 570 * cos(2 * M)) / 384400;
    return { x: r * cos(lat) * cos(lon), y: r * cos(lat) * sin(lon), z: r * sin(lat) };
  }
  let L = m.L + m.n * d + (m.q || 0) * (d / CENTURY) ** 2; if (m.lib) L += m.lib[0] * sin(m.lib[1] + 5.095 / 365.25 * d);
  const w = m.peri + (m.dperi || 0) * d, O = (m.tnode || 0) + (m.dtnode || 0) * d;
  const p = orbitPoint({ a: 1, e: m.e, i: (m.tilt || 0) * RAD, w: (w - O) * RAD, node: O * RAD }, solveKepler(mod((L - w) * RAD, TAU), m.e));
  const cn = cos(m.node), sn = sin(m.node), y = p.y * cos(m.i) - p.z * sin(m.i);
  return { x: p.x * cn - y * sn, y: p.x * sn + y * cn, z: p.y * sin(m.i) + p.z * cos(m.i) };
}

/* Pluto and Charon circle a point between them, and ORBITS.Pluto is the path of that point. */
export const CHARON_KM = 19596, PLUTO_SHARE = .1085;
export function planetAt(name, d) {
  const p = position(name, d); if (name !== 'Pluto') return p;
  const c = moonPosition('Charon', d), k = PLUTO_SHARE * CHARON_KM / AU_KM; return { x: p.x - c.x * k, y: p.y - c.y * k, z: p.z - c.z * k };
}
