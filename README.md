# Solar system

A live map of the solar system. The planets are where they really are, on any date from 1600 to 2599. Tilt it to see it from the side,
search for a moon, star or galaxy, and zoom from the moon out to Andromeda. Follow Voyager,
Webb and other spacecraft on their real paths, and measure how long light takes between any two things.
Take a guided tour, or put up to four worlds side by side to compare their size, spin, tilt and gravity.
Switch on realistic planets in Controls to see real maps of them, lit from where the sun really is. Launch a probe
and see if it gets there, save any view as a 4K picture, or install the page and use it with no signal. Press `?` for keyboard shortcuts.

There is no build step: GitHub Pages serves these files as they are.

- `index.html`, `css/`: the page
- `js/ephemeris.js`: orbits and positions, from JPL data
- `js/craft.js`, `js/paths.js`: spacecraft and where they have been, from JPL data
- `js/measure.js`: the distance ruler and the pulse of light
- `js/tours.js`, `js/tour.js`: what the guided tours say and show, and what plays them
- `js/compare.js`, `js/worlds.js`: Compare mode and its numbers (from NASA and JPL)
- `js/globe.js`: the drawn worlds, used in every view
- `js/photo.js`, `js/facing.js`: realistic planets, and which way every world is facing (from the IAU's report on rotational elements)
- `img/`: the pictures they use, fetched only when needed
- `js/transfer.js`, `js/launch.js`, `js/probe.js`: Launch a probe: the orbit maths, the panel, and the path on the map
- `js/poster.js`: Save a picture. `js/sound.js`: the optional hum
- `sw.js`, `js/app.js`, `manifest.webmanifest`, `icons/`: installing it and opening it offline. **When you add a file the page needs, add it to the list in `sw.js`** (a test checks)
- `fonts/`: Space Grotesk and IBM Plex Mono, with their licenses
- `js/places.js`: everything you can search for and fly to
- `js/main.js`: start here for the rest
- `test/`: checks our positions against NASA/JPL Horizons, stars against their published places, and launch days against real Mars missions

To run it on your own computer, start a web server in this folder and open http://localhost:8000:

    python3 -m http.server

To run the tests (needs Node 22 or later):

    npm test

Planet pictures: [Solar System Scope](https://www.solarsystemscope.com/textures/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), based on NASA data;
resized and recompressed here, and Mars made less orange. Moon: [NASA's Scientific Visualization Studio](https://svs.gsfc.nasa.gov/4720).
