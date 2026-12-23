# JustRacing · NightRun — Tokyo

**[Play in your browser](https://fmetart.github.io/JustRacing/)** · [WebGL 2 mode](https://fmetart.github.io/JustRacing/?gl=1) · [Offline game](build/NightRun.html)

Drive the Kaito R or Nami S through neon-lit streets, or race three rivals across Shinjuku, Ginza and Kanda. The game opens in free roam. Press **W** to drive, **Enter** to race or **G** for the garage.

[![NightRun: a silver coupe beneath the neon storefronts of Tokyo](build/NightRun.jpg)](https://fmetart.github.io/JustRacing/)

Use a desktop browser with hardware acceleration enabled. The online version requires no account or installation. To play offline, download `build/NightRun.html` and open it in Chrome or Edge. The entire offline game is in that file.

## Start driving

- **WASD or arrows:** accelerate, steer and brake. Hold brake at a standstill to reverse. The first driving input enables synthesized sound, unless muted.
- **Space:** handbrake. Brake before the junction, turn, then tap the handbrake and countersteer to hold a slide. **R** recovers the car to the street or the previous checkpoint.
- **Enter:** start the selected event from its grid. **Tab** or click the minimap to preview three courses and choose an event. Pass through the lime gates in order. Red guidance arrows indicate braking zones. The finish is the checkered stripe. The fastest time for each route is stored locally where browser storage is available.
- **C:** cycle Chase, Wide chase, Hood and Bumper. Drag horizontally over the street to orbit the car in chase mode. **H** hides the HUD for screenshots.
- **G:** park and open the garage in free roam. Pick Kaito R or Nami S and one of six paint finishes; drag the view to inspect. Enter returns to the street.
- **T:** dynamic drizzle, clear weather or heavy rain. Surface water changes more slowly than rainfall. **M:** mute. **F:** show performance. **Esc / P:** pause, resume, restart or leave a race.

## Scope and design

This is a small, fictional, Tokyo-inspired night district, not a geographic simulation or a commercial AAA release. The grid has seven streets in each direction, with roads roughly 112 metres apart and about 9.4 km of street centerlines. Shinjuku Sprint, Ginza Express and Kanda Loop are about 0.88, 1.32 and 1.53 km. The race closes junctions to cross traffic. Three AI rivals follow rounded route splines with corner braking and lane adjustments. Free roam uses civilian traffic and animated, simplified pedestrians. There is no multiplayer or career mode.

- Both sports cars are original exterior meshes built with Blender: shaped panels, glazing, wheels, lamps, splitters, trim and exhausts. They share body construction but use different greenhouse profiles, lights and aero. There are no full cockpit interiors or damage simulation.
- The 120 Hz handling loop uses a two-axle tire model, simplified load transfer, automatic gears, wet grip, collision impulses, and sprung body pitch, roll and heave. It is tuned for keyboard play, not validated against real vehicle telemetry.
- Three.js WebGPU with WebGL 2 fallback. The renderer uses a mirrored camera for wet streets, filtered environment probes for bodywork, tire trails, wheel spray, rain lines, HDR bloom and dynamic resolution. These are real-time approximations, not path-traced reflections. The slowly moving cloud sky is precomputed by integrating a procedural 3D density field, not a live volumetric weather solver. Night lighting is art-directed; there is no day/night cycle.
- Car geometry, signs, window and asphalt textures, HUD, cloud sky, ambient audio and engine sounds were generated for this project. No downloaded artwork, vehicle meshes, photographs, sound samples or font files are required. Three.js is bundled with its MIT notice. The authoring scripts use local system fonts.

## Rebuild and verify

From the project root with Node and npm installed:

```text
npm ci
npm test
npm run build
```

The checked-in model folder is sufficient for a normal rebuild. For optional art regeneration run Blender 4.3 in background mode with `-b --factory-startup -P tools/cars.py` and use `python tools/paint.py` with Pillow, NumPy, SciPy and the Windows system fonts referenced in the script. This regenerates the editable .blend files, compressed render meshes and texture atlases. Rebuild the HTML afterwards. Editing a .blend manually does not automatically regenerate the runtime mesh.

`npm test` runs handling checks and drives all three courses using steering, throttle and brake inputs. For the full browser benchmark, install Python Playwright and Google Chrome, then run `python tools/benchmark.py`. This runs a real-time Shinjuku Sprint, records the frame intervals and checks race completion, returning to free roam, the garage and second event selection. `python tools/see.py gl=1` is a forced WebGL 2 smoke test. Test mode exposes diagnostic handles via the `?test` query string.

The supplied benchmark JSON records a 1920 × 1080 headless Chrome run on an NVIDIA GeForce RTX 4080 SUPER. Values are browser animation callbacks, not measured monitor presentation times, and exclude initial loading and countdown. Performance will vary with hardware and browser. The build can reduce internal resolution on slower hardware. Press F to check a live session.

## GitHub Pages

`main` contains the source, Blender files, driving tests and standalone game. GitHub Pages serves the root of the separate `gh-pages` branch. Changes to `main` alone do not change the public game.

1. For a fresh developer checkout, run `npm ci`. Use `npm run build:site` for the static site instead of the single-file offline build. The site is generated under `dist/` with relative URLs and individually cacheable game assets.
2. To verify it, run `python tools/verify_site.py` with Python Playwright and Chrome installed. The test starts a temporary local HTTP server at the same path as the online game. It loads the game, drives, starts a race, returns to free roam and switches cars.
3. For a publishing checkout, use `git worktree add dist gh-pages` before the first site build. Keep this worktree current, run the game and site tests, then commit and push the reviewed website files from that worktree to `gh-pages`. Only `index.html`, `.nojekyll` and `assets/` belong in that branch.
4. Once the [Pages deployment](https://github.com/Fmetart/JustRacing/actions) finishes, run `python tools/verify_site.py --live` to test the published game and `python tools/verify_site.py --live --gl` to check the fallback renderer.
