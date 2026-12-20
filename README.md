# learn-rubix

Interactive 3x3 Rubik's cube tutorial. Animated 3D SVG cube, a flat 2D map of all six sides, and lessons that teach the ideas behind the moves instead of long algorithm lists.

- `index.html` page and lessons. Tailwind 3.4.17 from the CDN with shadcn/ui tokens and component patterns.
- `tw-config.js` Tailwind config (shadcn color tokens).
- `engine.js` cube state, moves, SVG rendering (3D and 2D). Runs in the browser and Node.
- `demos.js` the scripted lesson demos.
- `app.js` player, controls, drag to rotate.
- `tests.js` run with `node tests.js` (58 checks on moves, loops, demos).
- `screenshots/` mobile and desktop captures.

Live site: https://jogalanza.github.io/learn-rubix/

Open `index.html` in a browser. It needs network access for the Tailwind CDN and Google Fonts.
