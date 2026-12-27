/* What is on the map: names, sizes, colours and fact cards. Orbits live in ephemeris.js.
   a: mean distance in AU, per: year length in Earth years, d: diameter in km. */
const F=(a,b,c,d,e,f)=>[['Distance from sun',a],['Diameter',b],['Year length',c],['Day length',d],['Moons',e],['Temperature',f]];
export const PL=[
{n:'Mercury',tag:'closest to the sun',col:'#9E938C',a:.387,per:.241,d:4879,desc:'The smallest planet, a cratered ball of rock with the most stretched-out orbit of the eight. With almost no atmosphere, it swings between scorching days and frozen nights.',f:F('57.9M km \u00b7 0.39 AU','4,879 km','88 Earth days','59 Earth days','0','\u2212173 to 427 \u00b0C')},
{n:'Venus',tag:'2nd planet',col:'#D9B98A',a:.723,per:.615,d:12104,desc:'The hottest planet, wrapped in crushing carbon dioxide clouds. It spins backwards so slowly that its day is longer than its year.',f:F('108.2M km \u00b7 0.72 AU','12,104 km','225 Earth days','243 Earth days','0','464 \u00b0C')},
{n:'Earth',tag:'our home',col:'#3F76C4',a:1,per:1,d:12756,desc:'The only known world with liquid surface oceans and life. Click Earth, then keep zooming in to watch the moon circling it.',f:F('149.6M km \u00b7 1.00 AU','12,756 km','365.25 days','24 hours','1','15 \u00b0C average')},
{n:'Mars',tag:'the red planet',col:'#B5613C',a:1.524,per:1.881,d:6792,desc:'A cold desert world rusted red by iron oxide, with the tallest volcano in the solar system and two tiny captured moons.',f:F('227.9M km \u00b7 1.52 AU','6,792 km','687 Earth days','24.6 hours','2','\u221265 \u00b0C average')},
{n:'Ceres',tag:'dwarf planet \u00b7 asteroid belt',col:'#8E8A82',a:2.77,per:4.6,d:940,desc:'The largest object in the asteroid belt, holding about a third of its total mass \u2014 and the first asteroid ever discovered, in 1801. It hides water ice and bright salt deposits in its craters.',f:F('414M km \u00b7 2.77 AU','940 km','4.6 Earth years','9 hours','0','\u2212105 \u00b0C')},
{n:'Jupiter',tag:'largest planet',col:'#C9A07A',a:5.203,per:11.86,d:142984,desc:'A gas giant more massive than all the other planets combined, 11 Earths wide, with a storm (the Great Red Spot) bigger than our whole planet. Its four big moons are Io, Europa, Ganymede and Callisto.',f:F('778.5M km \u00b7 5.20 AU','142,984 km','11.9 Earth years','9.9 hours','115+','\u2212110 \u00b0C')},
{n:'Saturn',tag:'the ringed giant',col:'#D8C08C',a:9.58,per:29.4,d:120536,desc:'Famous for rings of ice and rock spanning 280,000 km yet only about 10 meters thick. The planet itself is less dense than water. Look for Titan, its giant moon, and Enceladus, which sprays its hidden ocean into space.',f:F('1.43B km \u00b7 9.58 AU','120,536 km','29.4 Earth years','10.7 hours','290+','\u2212140 \u00b0C')},
{n:'Uranus',tag:'ice giant',col:'#8FC4CC',a:19.19,per:84,d:51118,desc:'An ice giant knocked onto its side. It rolls around the sun tilted 98\u00b0, so each pole gets 42 years of daylight followed by 42 years of night.',f:F('2.87B km \u00b7 19.2 AU','51,118 km','84 Earth years','17.2 hours','29','\u2212195 \u00b0C')},
{n:'Neptune',tag:'farthest planet',col:'#4666C9',a:30.07,per:164.8,d:49528,desc:'The windiest world we know, with supersonic gusts over 2,000 km/h. It was found by math before it was ever seen through a telescope.',f:F('4.50B km \u00b7 30.1 AU','49,528 km','165 Earth years','16.1 hours','16','\u2212200 \u00b0C')},
{n:'Pluto',tag:'dwarf planet',col:'#B0A192',a:39.48,per:248,d:2376,desc:'Reclassified as a dwarf planet in 2006. Its orbit is so eccentric that it sometimes swings inside Neptune\u2019s path. Smaller than our own moon, with a heart-shaped nitrogen glacier.',f:F('5.91B km \u00b7 39.5 AU','2,376 km','248 Earth years','6.4 Earth days','5','\u2212225 \u00b0C')},
{n:'Haumea',tag:'dwarf planet \u00b7 Kuiper belt',col:'#D5D9DE',a:43.1,per:283,d:1560,desc:'Shaped like an egg, because it spins faster than anything else its size: once every four hours. It has a thin ring and two small moons, and its surface is almost pure ice.',f:F('6.45B km \u00b7 43.1 AU','about 2,100 km long','283 Earth years','3.9 hours','2','\u2212240 \u00b0C')},
{n:'Makemake',tag:'dwarf planet \u00b7 Kuiper belt',col:'#C39878',a:45.5,per:307,d:1430,desc:'A reddish world covered in frozen methane, the second-brightest object in the Kuiper belt after Pluto. It was found in 2005 and named after a creator god of Rapa Nui (Easter Island).',f:F('6.81B km \u00b7 45.5 AU','1,430 km','307 Earth years','22.8 hours','1','\u2212240 \u00b0C')},
{n:'Eris',tag:'dwarf planet \u00b7 scattered disc',col:'#C4BFB6',a:67.8,per:559,d:2326,desc:'Slightly smaller than Pluto but more massive \u2014 its discovery in 2005 is what forced astronomers to define \u201cplanet\u201d and demote Pluto. Its orbit is tilted a wild 44\u00b0 and takes 559 years to complete, with one known moon, Dysnomia.',f:F('10.1B km \u00b7 67.8 AU avg','2,326 km','559 Earth years','15.8 Earth days','1 (Dysnomia)','\u2212231 \u00b0C')},
/* placedBy: in compressed mode, place it by this distance instead of its huge average one */
{n:'Sedna',tag:'distant dwarf planet candidate',col:'#B4573F',a:506,placedBy:84,per:11400,d:1000,desc:'One of the reddest and most distant worlds known. Its long orbit takes about 11,400 years and carries it more than 900 AU out. We found it only because it happens to be near the sun now: it comes closest around 2076.',f:F('76 to about 940 AU','about 1,000 km','about 11,400 years','10 hours','0 known','\u2212240 \u00b0C')}];
export const SUN={n:'Sun',tag:'our star',col:'#FFCF7A',vr:16,d:1392700,desc:'A middle-aged yellow dwarf star holding 99.86% of all the mass in the solar system. Every second it fuses 600 million tons of hydrogen into helium.',f:[['Diameter','1,392,700 km'],['Share of system mass','99.86%'],['Surface temp','5,505 \u00b0C'],['Core temp','15 million \u00b0C'],['Age','4.6 billion years'],['Light to Earth','8 min 20 s']]};
export const HALLEY={n:'Halley',tag:'periodic comet',a:17.86,per:75.5,desc:'The most famous comet \u2014 a dirty snowball on a stretched, retrograde orbit tilted 162\u00b0 against the planets. It dives from beyond Neptune to inside Venus\u2019s orbit, growing a tail as the sun boils its ice. Watch it sprint through perihelion and crawl near aphelion.',f:[['Perihelion','0.59 AU \u00b7 88M km'],['Aphelion','35.1 AU \u00b7 5.25B km'],['Orbital period','75\u201376 years'],['Nucleus','15 \u00d7 8 km'],['Last perihelion','Feb 1986'],['Next perihelion','Jul 2061']]};
/* ak: distance from the planet in km, dk: diameter in km; av, rv: the same, exaggerated for the map */
/* far: too far out to count when framing the planet with its moons */
export const MOONS=[
{host:'Earth',n:'Moon',av:8,rv:.5,ak:384400,dk:3475,col:'#A9A9A2'},
{host:'Mars',n:'Phobos',av:2.2,rv:.2,ak:9376,dk:22,col:'#8C7F74'},
{host:'Mars',n:'Deimos',av:3.4,rv:.15,ak:23458,dk:12,col:'#A39585'},
{host:'Jupiter',n:'Io',av:14,rv:.55,ak:421700,dk:3643,col:'#D8C77E'},
{host:'Jupiter',n:'Europa',av:18,rv:.5,ak:670900,dk:3122,col:'#C8B89A'},
{host:'Jupiter',n:'Ganymede',av:23,rv:.8,ak:1070400,dk:5268,col:'#9C8F7F'},
{host:'Jupiter',n:'Callisto',av:30,rv:.75,ak:1882700,dk:4821,col:'#7A7268'},
{host:'Saturn',n:'Mimas',av:10.5,rv:.2,ak:185540,dk:396,col:'#B9B9B6'},
{host:'Saturn',n:'Enceladus',av:11.5,rv:.22,ak:238040,dk:504,col:'#E8EEF2'},
{host:'Saturn',n:'Tethys',av:12.7,rv:.3,ak:294670,dk:1062,col:'#CFCFCB'},
{host:'Saturn',n:'Dione',av:13.8,rv:.3,ak:377420,dk:1123,col:'#C2C2BE'},
{host:'Saturn',n:'Rhea',av:15,rv:.38,ak:527070,dk:1527,col:'#B5B2AB'},
{host:'Saturn',n:'Titan',av:17,rv:.8,ak:1221900,dk:5150,col:'#C9A86A'},
{host:'Saturn',n:'Iapetus',av:30,rv:.38,ak:3562360,dk:1469,col:'#8F8170',far:true},
{host:'Uranus',n:'Miranda',av:8,rv:.2,ak:129850,dk:472,col:'#B4B8BA'},
{host:'Uranus',n:'Ariel',av:9.5,rv:.3,ak:190930,dk:1158,col:'#C3C7C8'},
{host:'Uranus',n:'Umbriel',av:11.2,rv:.3,ak:265980,dk:1169,col:'#7E8284'},
{host:'Uranus',n:'Titania',av:13.7,rv:.38,ak:436280,dk:1577,col:'#A9A59E'},
{host:'Uranus',n:'Oberon',av:16.2,rv:.37,ak:583450,dk:1523,col:'#9A9189'},
{host:'Neptune',n:'Triton',av:10,rv:.6,ak:354760,dk:2707,col:'#D3C2BC'},
{host:'Pluto',n:'Charon',av:3.6,rv:.35,ak:19596,dk:1212,col:'#97928C'}];
PL.forEach(p=>{const ms=MOONS.filter(m=>m.host===p.n);p.moons=ms.length?ms:null;ms.forEach(m=>{m.planet=p;});});
export const ALLB=PL.concat([HALLEY]);
