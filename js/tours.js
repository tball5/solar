/* The guided tours. Each step sets the whole scene, so tours can be stepped through in either direction.
   say: the caption. scale: 'compressed' (default), 'true' or 'unified'. at: what to fly to, or nothing for the middle of the map.
   mark: bodies to highlight. span: how much to show, in AU at true distances or in map px when compressed; radii: the same, in
   widths of the body. from: start this far out, then close in. tilt, turn: the view. on: a date (otherwise today).
   to, secs: run time to that date in this many seconds. speed: days per second. craft: a spacecraft to show. */
export const TOURS = [
  { id: 'empty', n: 'How empty is space?', alias: 'scale size distance', steps: [
    { say: 'This is how the solar system is usually drawn. The distances are squeezed so that everything fits on the screen.', span: 1640, speed: 20 },
    { say: 'These are the real distances. Earth, Mars and the other inner planets are lost in the glow around the sun, and almost everything else is nothing at all.', scale: 'true', span: 200, speed: 20 },
    { say: 'Now the sizes are real too. This is the sun, at the same scale as the distances. You could line up 109 Earths across its face.', scale: 'unified', at: 'Sun', from: 200, radii: 4 },
    { say: 'Earth is 107 sun-widths away. That gap to the moon looks small, but when the moon is at its farthest, every other planet would fit inside it side by side.', scale: 'unified', at: 'Earth', span: .0066, speed: 1 },
    { say: 'Neptune is 30 times farther from the sun than Earth. Light needs four hours to get here. A passenger jet would need more than 500 years.', scale: 'unified', at: 'Neptune', radii: 7 },
    { say: 'If the sun were a grapefruit, Earth would be a grain of sand 15 meters away. The next star would be another grapefruit, about 4,000 kilometers away.', scale: 'unified', at: 'Alpha Centauri' }
  ] },
  { id: 'voyager', n: 'Voyager\u2019s grand tour', alias: 'voyager 2 spacecraft jupiter saturn uranus neptune', steps: [
    { say: 'August 1977. The outer planets are lining up in a way that happens about once in 175 years. One spacecraft could visit all four, and Voyager 2 is about to leave.', on: '1977-08-20T15:00Z', craft: 'Voyager 2', span: 860, tilt: 40, mark: ['Jupiter', 'Saturn', 'Uranus', 'Neptune'] },
    { say: 'Two years to Jupiter. Watch the path bend as it passes: the planet\u2019s gravity swings Voyager around and throws it onward, faster than before.', on: '1977-08-24T00:00Z', to: '1979-07-12T00:00Z', secs: 9, at: 'Voyager 2', span: 460, tilt: 40 },
    { say: 'Saturn, August 1981. Voyager 2 flies behind the rings, and Saturn aims it at a planet no spacecraft has ever visited.', on: '1979-07-12T00:00Z', to: '1981-08-28T00:00Z', secs: 8, at: 'Voyager 2', span: 560, tilt: 40 },
    { say: 'Uranus, January 1986. Even now, nothing else has ever been here. Almost all we know of it up close comes from this one quick pass.', on: '1981-08-28T00:00Z', to: '1986-01-26T00:00Z', secs: 9, at: 'Voyager 2', span: 760, tilt: 40 },
    { say: 'Neptune, August 1989, at true scale. After twelve years, Voyager 2 skims 4,950 kilometers over the clouds, its closest pass of any planet.', scale: 'unified', on: '1989-08-25T00:30Z', to: '1989-08-25T07:30Z', secs: 13, at: 'Neptune', craft: 'Voyager 2', radii: 10, tilt: 60 },
    { say: 'Then it kept going. Voyager 2 left the sun\u2019s bubble in 2018, and in about 40,000 years it will drift past another star, Ross 248.', on: '1989-08-26T00:00Z', to: 'now', secs: 9, at: 'Voyager 2', span: 2000, tilt: 40 }
  ] },
  { id: 'andromeda', n: 'The moon to Andromeda', alias: 'powers of ten scale zoom', steps: [
    { say: 'The moon, a little narrower than Australia. From here we only go one way: out.', scale: 'unified', at: 'Moon', radii: 1.7 },
    { say: 'Earth and the moon. This is the farthest people have ever traveled. Light makes the trip in just over a second.', scale: 'unified', at: 'Earth', span: .0066, speed: 1 },
    { say: 'The inner planets. We are now about 8 light-minutes from the sun, and Earth has shrunk to less than a dot.', scale: 'unified', at: 'Sun', span: 4.4, speed: 6 },
    { say: 'All eight planets. Light needs more than 8 hours to cross Neptune\u2019s orbit, the outermost of them.', scale: 'unified', at: 'Sun', span: 74, speed: 200 },
    { say: 'The Oort cloud, a shell of icy bodies that may hold trillions of comets. Nobody has ever seen it directly. Its far edge is more than a light-year out.', scale: 'unified', at: 'Sun', span: 230000 },
    { say: 'The nearest stars. Most of them are red dwarfs, too faint to see without a telescope even though they are our closest neighbors.', scale: 'unified', at: 'Sun', span: 1.6e6 },
    { say: 'The Milky Way, more than 100 billion stars. The sun is about halfway out from the middle, and takes around 230 million years to go around once.', scale: 'unified', at: 'Milky Way', tilt: 20 },
    { say: 'Andromeda, the nearest large galaxy. The light we see from it left 2.5 million years ago, when the earliest humans were just appearing in Africa.', scale: 'unified', at: 'Andromeda \u00b7 M31', between: 'Milky Way', span: 2.6e11, tilt: 50 }
  ] },
  { id: 'pluto', n: 'Why Pluto was demoted', alias: 'dwarf planet eris kuiper belt', steps: [
    { say: 'For 76 years, Pluto was the ninth planet. Then in 2006 it wasn\u2019t. Pluto had not changed. Our idea of a planet had.', at: 'Pluto', speed: .6, tilt: 30 },
    { say: 'Pluto was always the odd one out. Its path is tilted 17 degrees and even dips inside Neptune\u2019s. That is strange, but it is not why it lost the title.', span: 960, tilt: 82, turn: 20, mark: ['Pluto'], speed: 300 },
    { say: 'The trouble began in 1992, when astronomers started finding other icy worlds out here. There are thousands. Pluto was one of a crowd, the Kuiper belt.', span: 1060, tilt: 35, mark: ['Pluto', 'Haumea', 'Makemake'], speed: 300 },
    { say: 'In 2005 they found Eris, about as wide as Pluto and a little heavier. Either Eris was the tenth planet, or Pluto was not the ninth.', span: 1560, tilt: 55, turn: 30, mark: ['Eris', 'Pluto'], speed: 300 },
    { say: 'So in 2006 astronomers voted on a rule. A planet goes around the sun, is heavy enough to be round, and has cleared its path of other large objects.', span: 800, tilt: 30, mark: ['Earth', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'], speed: 60 },
    { say: 'Pluto passes the first two tests but shares its path with the Kuiper belt. That makes it a dwarf planet, with five moons and a heart-shaped glacier all the same.', at: 'Pluto', speed: .6, tilt: 30 }
  ] }
];
