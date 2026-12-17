# Building FED-003

## Source map

The series foundation is a small, dependency-free ES module graph. It retains the indexed surface format, metre-based coordinate system, camera utilities, engine inspection pattern, fixed-step simulation, audio worklet architecture and headless rendering workflow. The new car, cockpit, running gear, scene lighting, course, sound patches, timing, shader work and interface live here. The project is self-contained.

| Source | Responsibility |
| --- | --- |
| `site/geometry.mjs`, `body.mjs`, `cockpit.mjs`, `boxer.mjs`, `stand.mjs` | Parametric surfacing, livery UVs, hard parts, cockpit controls, boxer kinematics and flow paths. X points aft, Y up, Z to the driver's left. |
| `site/scene.mjs`, `display.mjs`, `shaders.mjs`, `software.mjs` | Part transforms, rendering, depth and ID picking, material shading, adaptive resolution and CPU fallback. |
| `site/app.mjs`, `controller.mjs`, `instruments.mjs` | Camera paths, pointer and key gestures, projected control points, screen hit tests and the live 1,536 × 1,024 display atlas. |
| `site/dynamics.mjs`, `course.mjs`, `road.mjs` | Gear ratios, torque, lap timing, 32 named stations and a projected road with curvature, grades and banking. |
| `site/sound.mjs`, `film/voice.mjs`, `film/mix.py` | Engine voice, short pipe reflections, starter, transients, tyre noise, intake, stereo atmosphere and musical accents. |
| `film/run.mjs`, `eifel.mjs`, `oaks.cpp`, `plates.py` | Shot timing, telemetry, procedural roadside geometry, trees and material channels. |
| `film/speed.py`, `glsl.py`, `render.py` | Headless GLES setup, shadow, surface, velocity, reflection and colour passes. |
| `scripts/` | Visibility bake, atlas generation, standalone bundling, 3D export, Blender lighting and publication. |

## Building the exhibit

Run commands in this guide from the repository root. The static site in `site/` is ready to serve. For editing, use a recent Node installation with ES modules and the built-in test runner. The tested version was Node 24. The offline generator checks JavaScript syntax and embeds the film, typefaces and image atlases.

```sh
node --test tests/*.mjs
node scripts/version.mjs
node scripts/offline.mjs
python3 -m http.server 8080 --directory site
```

Open [the exhibit](http://localhost:8080/) and [the two phone-sized comparison frames](http://localhost:8080/layout.html). To check a build on another computer, open the generated HTML file directly. Its technical sheet links to an external document. All runtime assets are embedded.

A content digest in the HTML import map and stylesheet URL prevents browsers from mixing code revisions. Run `node scripts/version.mjs` after changing modules or CSS. With a configured Git remote and write access, `bash scripts/publish.sh` tests the code, checks the digest and copies the site into a temporary worktree for an ordinary fast-forward update of the Pages branch. The publishing script does not enable Pages or change repository settings.

## Model and lighting studio

The optional production tools for Linux are Python 3, Pillow, NumPy, SciPy, a C++17 compiler, Blender 4.3.2 and FFmpeg with libx264 and AAC support. The renderer uses `libEGL.so.1` and `libGLESv2.so.2`, tested under Mesa llvmpipe with a surfaceless EGL context. Install Python dependencies in a virtual environment if needed.

```sh
python3 -m venv work/venv
. work/venv/bin/activate
python3 -m pip install numpy scipy pillow
```

The shipped atlas and baked exterior visibility are already prepared. After editing the exterior mesh, rebuild the visibility data and version stamp. After editing the markings, regenerate the atlas.

```sh
node scripts/bake.mjs
python3 scripts/plates.py
node scripts/version.mjs
```

Build independent, named meshes and import them into an empty Blender scene. Rebuild the GLB and run the import step before repeating the studio step. The studio step adds cameras, a floor, softboxes and material nodes and packs the images before rendering.

```sh
python3 scripts/panel.py
node scripts/model.mjs
blender -b --factory-startup --python-exit-code 1 -t 3 -P scripts/check_model.py -- delivery/FED-003-GT3RS.glb --save
blender -b delivery/FED-003-GT3RS.blend --python-exit-code 1 -t 7 -P scripts/studio.py -- work/hero.png 1920 36 --write
```

The GLB carries 29 finishes and two embedded textures. Wheels, wing flap, doors and engine parts have separate origins for editing. Blender opens on the front three-quarter camera. Four alternate cameras cover the profile, roof, cockpit and rear. The instruments use a still texture in the portable models. Live behaviour belongs to the exhibit. Camera animation for the film is in the rendering code.

For a faster check of the exhibit shader and mesh, run these steps. The twelve PNGs in `work/test/` include the exterior, driver, PCM, pedals, wing and engine.

```sh
python3 scripts/panel.py
node film/test.mjs
python3 film/render.py work/test 1152 raw
```

## Film

The 90-second edit has 5,400 frames at 60 fps. All camera coordinates are in metres. The studio and road share a rear camera pose in `film/timing.mjs`. Its target, lens, shift and orientation meet at frame 4,470. The setting changes in a match cut. A 240 Hz simulation supplies four steps per frame, with 200 audio samples per step at 48 kHz.

| Time in seconds | Shot |
| --- | --- |
| 0–6.5 | White studio reveal, frontal year card and travelling three-quarter shot. |
| 6.5–15.5 | Wing detail, wheel and instrument cluster, front wheel removal and brake. |
| 15.5–26.54 | Body lift and a clean view of the engine. |
| 26.54–43.5 | Component separation, flywheel detail and a colour-coded combustion cycle. |
| 43.5–65 | Ignition, pedal, telemetry and the running mechanism on its cradle. |
| 65–74.5 | Reassembly and a sweep behind the wing. |
| 74.5–87 | Rear chase, parallel tracking, passenger-side camera and telephoto pull-away. |
| 87–90 | Closing title and credits. |

The film uses real-time geometry with separate studio and road shaders. The road renderer includes forest geometry, moving reflections, shadow maps and velocity blur. The studio renderer uses the same surfaces as the interactive exhibit. The film scripts generate the camera data, captions, lighting, closing title and audio. Render with these commands from a working copy.

```sh
bash film/picture.sh
bash film/master.sh
node scripts/offline.mjs
python3 tests/release.py
```

The first command runs `track.sh` and `studio.sh`. The second builds the sound mix and end title, combines them with both picture reels and writes the master to `delivery/FED-003.mp4`. It also replaces the site's 720p30 movie segments. Run the offline builder after encoding. The release checker also expects the exported GLB and Blender files.

For a faster check, render individual frames before making a full master.

```sh
python3 scripts/panel.py
node film/studio.mjs check
python3 film/render.py work/studio 1152 raw
```

The check produces 36 studio samples in `work/studio`. After the track setup in `track.sh`, run `python3 film/speed.py 1280 still 0 310 482 733` for one sample from each track angle. The shot lists use zero-based frame numbers. Keep exported files separate from the source directory when making a clean archive.
