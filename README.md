# learn-rubix

Rubik's Cube Coach. An installable app (PWA) that solves any scrambled 3x3 one step at a time, with the reason for every move, plus short lessons on the ideas behind the moves so you do not have to memorize algorithms.

- **Coach.** Press Scramble (or enter your own scramble), then Show next step. Eight stages: white cross, white corners, flip, middle layer, yellow cross, corner places, corner twist, last edges. Each plays on an animated 3D cube or a flat 2D map of all six sides.
- **Lessons.** Short demos of pieces, notation, loops, conjugation and the last-layer recipes.
- **PWA.** Works offline after the first visit and can be installed to the home screen.

## Files

- `index.html` page and lessons
- `styles.css` built Tailwind 3.4.17 with shadcn/ui tokens (edit `tailwind.input.css` and `tw-config.js`, then `npm run build:css`)
- `engine.js` cube state, moves, SVG rendering (3D and 2D). Browser and Node.
- `coach.js` the step-by-step solver
- `demos.js` scripted lesson demos
- `app.js` player, controls, drag to rotate, install button
- `manifest.webmanifest`, `sw.js`, `icons/` PWA files (bump `VERSION` in `sw.js` when files change)
- `tests.js` run `node tests.js` (64 checks). `node coachtest.js 1000` solves random scrambles.
- `screenshots/` mobile and desktop captures

## Develop

```
npm install
npm run build:css
python3 -m http.server 8765
```

Live site: https://jogalanza.github.io/learn-rubix/ (GitHub Pages, branch `main`, root)
