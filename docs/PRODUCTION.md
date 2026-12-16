# Building FED-003

## Source map

The series foundation is a small, dependency-free ES module graph. It retains the indexed surface format, metre-based coordinate system, camera utilities, engine inspection pattern, fixed-step simulation, audio worklet architecture and headless rendering workflow. The new car, cockpit, running gear, scene lighting, course, sound patches, timing, shader work and interface live here. The project is self-contained.

| Source | Responsibility |
| --- | --- |
| `site/geometry.mjs`, `body.mjs`, `cockpit.mjs`, `boxer.mjs` | Parametric surfacing, livery UVs, hard parts, cockpit controls, boxer kinematics and flow paths. X points aft, Y up, Z to the driver's left. |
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
blender -b delivery/FED-003-GT3RS.blend --python-exit-code 1 -t 7 -P scripts/studio.py -- work/hero.png 2304 112 --write
```

The GLB carries 27 finishes and two embedded textures. Wheels, wing flap, doors and engine parts have separate origins for editing. Blender opens on the front three-quarter camera. Four alternate cameras cover the profile, roof, cockpit and rear. The instruments use a still texture in the portable models. Live behaviour belongs to the exhibit. Camera animation for the film is in the rendering code.

For a faster check of the exhibit shader and mesh, run these steps. The twelve PNGs in `work/test/` include the exterior, driver, PCM, pedals, wing and engine.

```sh
python3 scripts/panel.py
node film/test.mjs
python3 film/render.py work/test 1152 raw
```

## Film

![Two-second samples from the 39-second master](media/film.jpg)

| Time in seconds | Shot |
| --- | --- |
| 0–6.64 | The four-point light signature appears. The camera picks up the wing supports and the tail light bar. |
| 6.64–11.20 | A wheel close-up gives way to the front three-quarter view as the engine catches and revs. |
| 11.20–22.96 | One camera arcs around the flank. The car begins to accelerate at 16 seconds. The shutter lifts, the rear camera crosses into sunlight at 18 seconds and rises off the rear quarter. |
| 22.96–32.06 | Front tracking, wheel detail under load and an overhead move through the bends. |
| 32.06–39 | Rear chase, pull-away, then the three-second end title. |

The car and camera share a continuous transform through the threshold. A moving shutter exposes the forest before the car clears the studio. The key light, sky reflection, shadows and exposure follow the crossing. Wheel rotation comes from travelled distance. The body pitches under load and braking, with separate roll and heave offsets. The camera uses a small amount of speed-dependent movement. These are choreographed motions.

The same 240 Hz state drives the picture and sound. At 48 fps each frame spans five simulation ticks. The mix renders 200 samples per tick at 48 kHz. Ignition, RPM, load and shift cuts feed the engine voice. The sound design adds room reflections, wind, brake texture, bass and transition accents.

```sh
bash film/picture.sh
bash film/master.sh
python3 scripts/trees.py
node scripts/offline.mjs
python3 tests/release.py
```

The picture pass streams 2,240 × 1,260 RGBA frames into FFmpeg. The mastering pass builds the title and stereo mix, writes a 1,920 × 1,080 H.264 file and makes a separate 1,280 × 720, 24 fps web encode. It replaces the existing movie segments in `site/film/`. The standalone release checks require both model exports from the preceding section.

To preview selected frames after the picture setup has run, use `python3 film/speed.py 1280 still 800 852 864 935 1190`. Results go to `work/review/`. The studio threshold is frame 864 at 48 fps.

To extract the supplied web movie without recomputing the scene, run the following command on Linux.

```sh
mkdir -p delivery
cat site/film/p[0-9][0-9][0-9] > delivery/FED-003-web.mp4
```

The committed project contains the web movie and all generators. The full master, packed Blender scene, GLB and single-file site are separate exports. Rebuilding with different renderer, font rasterizer or encoder versions can change the pixels and checksums.
