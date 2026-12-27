# Solar system

A live map of the solar system. The planets are where they really are, on any date from 1600 to 2599.

There is no build step: GitHub Pages serves these files as they are.

- `index.html`, `css/`: the page
- `js/ephemeris.js`: orbits and positions, from JPL data
- `js/main.js`: start here for the rest
- `test/`: checks our positions against NASA/JPL Horizons

To run it on your own computer, start a web server in this folder and open http://localhost:8000:

    python3 -m http.server

To run the tests (needs Node 22 or later):

    npm test
