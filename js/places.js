/* Everything you can search for and fly to, near and far: id, name, kind, fact card and position.
   Planets, the sun and Halley move, so their positions come from state.js; the rest have a fixed `at`.
   span: how much of the map to show around it, in world px. */
import { PL, SUN, HALLEY, MOONS } from './bodies.js';
import { MOON_ORBITS, toMs } from './ephemeris.js';
import { clock } from './clock.js';
import { CRAFT } from './craft.js';

const RAD = Math.PI / 180, AU = 64;
export const PXLY = AU * 63241; /* one light-year in world px */

/* sky position (RA, Dec in degrees, J2000) -> unit vector in world axes */
export function sky(ra, dec) {
  const c = Math.cos(dec * RAD), x = c * Math.cos(ra * RAD), y = c * Math.sin(ra * RAD), z = Math.sin(dec * RAD), ce = Math.cos(23.4393 * RAD), se = Math.sin(23.4393 * RAD);
  return { x, y: -(y * ce + z * se), z: z * ce - y * se };
}
const times = (v, k) => ({ x: v.x * k, y: v.y * k, z: v.z * k });
export const SATURN_POLE = sky(40.589, 83.537);

/* The Milky Way's disc: its centre, and two directions across it. */
const north = sky(192.859, 27.128), toCentre = sky(266.417, -29.008), GC_LY = 26700;
export const GALAXY = {
  at: times(toCentre, GC_LY * PXLY), r: 50000 * PXLY, u: toCentre, up: north,
  /* world axes are mirrored (y down), so this product is taken the other way round to turn counterclockwise seen from the north */
  v: { x: toCentre.y * north.z - toCentre.z * north.y, y: toCentre.z * north.x - toCentre.x * north.z, z: toCentre.x * north.y - toCentre.y * north.x }
};

/* for the date on the map, so it changes as time does */
const lightLeft = ly => () => String(new Date(toMs(clock.d - ly * 365.25)).getUTCFullYear());
const voyager = ly => (Math.round(ly * 299792.458 / 16.9 / 1000) * 1000).toLocaleString() + ' years';
export const STARS = [
  ['Alpha Centauri', 4.37, 219.90, -60.83, '#FFE9B5', 'Sun-like pair', 'Two stars much like the sun, circling each other every 80 years. Together with Proxima they are our nearest neighbours.'],
  ['Proxima Centauri', 4.25, 217.43, -62.68, '#FFB07A', 'Red dwarf', 'The closest star to the sun, yet far too faint to see without a telescope. At least one planet circles it in the zone where water could be liquid.'],
  ['Barnard\u2019s Star', 5.96, 269.45, 4.69, '#FF9E6B', 'Red dwarf', 'The fastest-moving star in our sky. It crosses the width of the full moon in about 180 years.'],
  ['Wolf 359', 7.86, 164.12, 7.01, '#FF8E5E', 'Red dwarf', 'One of the faintest and smallest stars known near us, about a tenth as massive as the sun.'],
  ['Lalande 21185', 8.31, 165.83, 35.97, '#FFC894', 'Red dwarf', 'One of the brightest red dwarfs in the sky, though still just too dim to see with the naked eye.'],
  ['Sirius', 8.60, 101.29, -16.72, '#CFE2FF', 'White star + white dwarf', 'The brightest star in the night sky. Its small companion is a white dwarf: the mass of the sun packed into something the size of Earth.'],
  ['Luyten 726-8', 8.73, 24.75, -17.95, '#FF9E6B', 'Red dwarf pair', 'Two small stars known for sudden flares. One of them can brighten many times over in under a minute.'],
  ['Ross 154', 9.71, 282.46, -23.84, '#FFA478', 'Red dwarf', 'A young, restless red dwarf that flares about every two days.'],
  ['Epsilon Eridani', 10.45, 53.23, -9.46, '#FFD9A0', 'Orange star', 'A young star, less than a billion years old, still wrapped in belts of dust and rock. It may show what our own system once looked like.'],
  ['Tau Ceti', 11.90, 26.02, -15.94, '#FFE9B5', 'Sun-like star', 'The nearest single star that resembles the sun. It is a long-time favourite of people searching for signals from elsewhere.']
].map(([n, ly, ra, dec, col, type, desc]) => ({
  n, ly, col, kind: 'Star', tag: type.toLowerCase(), desc, at: times(sky(ra, dec), ly * PXLY), span: ly * 2.4 * PXLY, /* wide enough to keep the sun in view */
  f: [['Distance', ly.toFixed(2) + ' light-years'], ['Type', type], ['Its light left in', lightLeft(ly)], ['At Voyager 1\u2019s speed', voyager(ly)]]
}));

/* r: radius in light-years; ry, tl: how squashed and turned it looks */
export const GALAXIES = [
  { n: 'Large Magellanic Cloud', sub: '160,000 ly', ly: 160000, ra: 80.89, dec: -69.76, r: 7000, ry: .75, tl: .4, alias: 'lmc', desc: 'A small galaxy in orbit around ours, easy to see by eye from the southern hemisphere. In 1987 a star exploded there, the closest supernova in centuries.' },
  { n: 'Small Magellanic Cloud', sub: '200,000 ly', ly: 200000, ra: 13.16, dec: -72.8, r: 3800, ry: .8, tl: -.3, alias: 'smc', desc: 'The Large Cloud\u2019s smaller companion. Stars studied here in 1912 gave astronomers their first way to measure the distance to other galaxies.' },
  { n: 'Triangulum \u00b7 M33', sub: '2.7 million ly', ly: 2.73e6, ra: 23.46, dec: 30.66, r: 30000, ry: .7, tl: -.45, alias: 'triangulum galaxy m33', desc: 'The third-largest galaxy in our Local Group. From a very dark place it is one of the farthest things you can see with the naked eye.' },
  { n: 'Andromeda \u00b7 M31', sub: '2.5 million ly', ly: 2.5e6, ra: 10.68, dec: 41.27, r: 110000, ry: .32, tl: .55, alias: 'andromeda galaxy m31', desc: 'The nearest large galaxy, with about a trillion stars. It is drifting toward us and may merge with the Milky Way billions of years from now.' }
].map(g => ({ ...g, kind: 'Galaxy', tag: 'galaxy', at: times(sky(g.ra, g.dec), g.ly * PXLY), rp: g.r * PXLY, span: g.r * PXLY * 5,
  f: [['Distance', g.ly < 1e6 ? g.ly.toLocaleString() + ' light-years' : (g.ly / 1e6).toFixed(1) + ' million light-years'], ['Width', (g.r * 2).toLocaleString() + ' light-years']] }));

const CENTRE = { x: 0, y: 0, z: 0 };
const REGIONS = [
  { n: 'Habitable zone', alias: 'goldilocks zone liquid water life', tag: '0.95 to 1.67 AU', span: 300, zone: true, trueDist: false, desc: 'The band where a planet with the right kind of air could keep liquid water on its surface. Venus is too close in. Mars is inside the outer edge, but its air is too thin to hold on to the warmth.', f: [['Starts', '0.95 AU'], ['Ends', 'about 1.67 AU']] },
  { n: 'Asteroid belt', alias: 'asteroids', tag: '2.1 to 3.3 AU', span: 8 * AU, desc: 'Rubble left over from the birth of the planets. Films show it crowded, but the rocks are typically a million kilometres apart. The dots here mark the belt; they are not real asteroids.', f: [['Known asteroids', '1.3 million+'], ['Total mass', '3% of the moon']] },
  { n: 'Kuiper belt', tag: '30 to 50 AU', span: 118 * AU, desc: 'A wide ring of icy worlds beyond Neptune, including Pluto. Many comets with short orbits come from around here.', f: [['Starts', '30 AU'], ['Ends', 'about 50 AU']] },
  { n: 'Heliopause', alias: 'edge of the solar system interstellar space voyager', tag: 'about 120 AU', span: 290 * AU, desc: 'Where the wind of particles from the sun gives way to interstellar space. Voyager 1 crossed it in 2012 and Voyager 2 in 2018.', f: [['Distance', 'about 120 AU'], ['Sunlight takes', 'about 17 hours']] },
  { n: 'Oort cloud', alias: 'comets', tag: '2,000 to 100,000 AU', span: 150000 * AU, desc: 'A vast shell of icy bodies surrounding the whole solar system, thought to be the source of comets that take thousands of years to return. Nobody has seen it directly.', f: [['Starts', 'about 2,000 AU'], ['Ends', 'about 100,000 AU'], ['Voyager 1 arrives in', 'about 300 years']] }
].map(p => ({ trueDist: true, ...p, kind: 'Region', region: true, at: CENTRE }));
const MILKY_WAY = { n: 'Milky Way', wide: true, alias: 'our galaxy home galaxy', kind: 'Galaxy', tag: 'our galaxy', ly: GC_LY, at: GALAXY.at, span: GALAXY.r * 2.5, desc: 'Home to somewhere between 100 and 400 billion stars. The sun sits about halfway out from the middle and takes some 230 million years to go around once. Its disc is steeply tilted compared with the planets\u2019 orbits.', f: [['Width', 'about 100,000 light-years'], ['Distance to centre', '26,700 light-years']] };
export const SGR_A = { n: 'Sagittarius A*', alias: 'sgr a black hole galactic centre center of the galaxy', kind: 'Black hole', tag: 'black hole', ly: GC_LY, at: GALAXY.at, span: GALAXY.r * .5, desc: 'The black hole at the centre of the Milky Way, as heavy as about four million suns. It was photographed for the first time in 2022.', f: [['Distance', '26,700 light-years'], ['Mass', '4.3 million suns']] };

const MOON_TEXT = {
  Moon: 'The only other world people have walked on. It always keeps the same face toward us, and drifts about 3.8 cm farther away every year.',
  Io: 'The most volcanic place known. Jupiter\u2019s gravity squeezes and stretches it so hard that its insides melt.',
  Europa: 'A shell of cracked ice that almost certainly hides an ocean, perhaps with more water than all of Earth\u2019s seas.',
  Ganymede: 'The largest moon in the solar system, bigger than the planet Mercury, and the only moon with its own magnetic field.',
  Callisto: 'One of the most heavily cratered surfaces known, barely changed in four billion years.',
  Phobos: 'A lumpy, cratered rock that circles Mars three times a day, so low that it is slowly spiralling in. In about 50 million years it will crash or break up into a ring.',
  Deimos: 'The smaller and smoother of Mars\u2019s two moons. From the surface of Mars it would look like a bright star.',
  Mimas: 'One huge crater, a third as wide as the moon itself, makes it look like the Death Star. It probably hides a young ocean under its ice.',
  Enceladus: 'Jets of water burst from cracks near its south pole, fed by an ocean under the ice. It is one of the best places to look for life beyond Earth.',
  Tethys: 'A ball of almost pure water ice, split by a canyon that runs three quarters of the way around it.',
  Dione: 'Bright ice cliffs, hundreds of metres high, streak across one side of it.',
  Rhea: 'Saturn\u2019s second-largest moon, an old and heavily cratered ball of ice and rock.',
  Iapetus: 'One half is as dark as coal and the other as bright as snow. A ridge up to 20 km high runs around its middle.',
  Miranda: 'A patchwork of mismatched terrain, with a cliff about 20 km high that may be the tallest in the solar system.',
  Ariel: 'The brightest moon of Uranus, crossed by long valleys. Like its planet, its whole orbit is tipped on its side.',
  Umbriel: 'The darkest of Uranus\u2019s big moons, with one strange bright ring near its equator.',
  Titania: 'The largest moon of Uranus, cut by canyons up to 1,500 km long.',
  Oberon: 'The outermost of Uranus\u2019s big moons, with a mountain about 11 km high seen on its edge.',
  Triton: 'It circles Neptune backwards, a sign that it was captured from the Kuiper belt. Geysers of nitrogen erupt from its frozen surface.',
  Charon: 'Half as wide as Pluto itself, so the two circle a point in the space between them, marked with a small cross. They always show each other the same face.',
  Titan: 'The only moon with a thick atmosphere, and the only other world with rivers and seas, though they are liquid methane. A probe landed here in 2005.'
};
for (const m of MOONS) {
  const days = 360 / MOON_ORBITS[m.n].n;
  Object.assign(m, { kind: 'Moon', tag: 'moon of ' + m.host, alias: m.n === 'Moon' ? 'the moon luna' : '', desc: MOON_TEXT[m.n], f: [['Distance from ' + m.host, m.ak.toLocaleString() + ' km'], ['Diameter', m.dk.toLocaleString() + ' km'], ['Goes around in', days < 1.5 ? (days * 24).toFixed(1) + ' hours' : days.toFixed(1) + ' days']] });
}
SUN.kind = 'Star'; SUN.alias = 'sol';
for (const p of PL) p.kind = p.tag.includes('dwarf') ? 'Dwarf planet' : 'Planet';
for (const c of CRAFT) c.f = [['Launched', c.launched]]; /* its live numbers are added in ui.js */
HALLEY.kind = 'Comet'; HALLEY.alias = 'halleys comet halley\u2019s comet 1p';

export const PLACES = [SUN, ...PL, HALLEY, ...MOONS, ...CRAFT, ...REGIONS, ...STARS, MILKY_WAY, SGR_A, ...GALAXIES];
for (const p of PLACES) p.id = p.n.toLowerCase().replace(/[\u2019*]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const byId = id => PLACES.find(p => p.id === id) || null;
/* bodies in the true size view */
export const inLineup = p => p === SUN || PL.includes(p);
