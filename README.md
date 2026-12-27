# Solar system

A live map of the solar system. The planets are where they really are, on any date from 1600 to 2599. Turn it in any direction,
search for a moon, star or galaxy, and zoom from the moon out to Andromeda. Follow Voyager,
Webb and other spacecraft on their real paths, and measure how long light takes between any two things.
Take a guided tour, or put up to four worlds side by side to compare their size, spin, tilt and gravity. Press `?` for keyboard shortcuts.

There is no build step: GitHub Pages serves these files as they are.

- `index.html`, `css/`: the page
- `js/ephemeris.js`: orbits and positions, from JPL data
- `js/craft.js`, `js/paths.js`: spacecraft and where they have been, from JPL data
- `js/measure.js`: the distance ruler and the pulse of light
- `js/tours.js`, `js/tour.js`: what the guided tours say and show, and what plays them
- `js/compare.js`, `js/worlds.js`, `js/globe.js`: Compare mode, its numbers (from NASA and JPL) and its globes
- `js/places.js`: everything you can search for and fly to
- `js/main.js`: start here for the rest
- `test/`: checks our positions against NASA/JPL Horizons, and stars against their published places

To run it on your own computer, start a web server in this folder and open http://localhost:8000:

    python3 -m http.server

To run the tests (needs Node 22 or later):

    npm test
