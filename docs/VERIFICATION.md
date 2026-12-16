# Release checks

## Observed results

| Check | Result |
| --- | --- |
| JavaScript tests | 11 passed. The checks cover geometry, pedal zones, crank motion, interlocks, dials, lights, PCM projection, timing, course continuity, sound and web media. |
| Full simulated lap | All 32 named stations and seven gears in automatic Drive. A standing start reached 100 km/h in 3.233 seconds and 296 km/h at peak. The test completed 20,832 m in 432.300 seconds and rolled the timer over. |
| Exhibit geometry | 233,761 vertices and 385,888 triangles across 138 groups, including the airflow study and contact shadows. Front and rear wheel centres are 2.457 m apart. |
| 3D interchange | Imported the GLB into a clean Blender 4.3.2 scene. It contains 115 meshes, 377,482 polygons, two textures and 27 finishes. The bounding envelope including mirrors and raised wing is approximately 4.579 × 2.039 × 1.403 m. |
| Blender scene | Reopened the saved file. Both images are packed. The studio contains five lights and five cameras. |
| Live Pages | Confirmed the versioned release reports 385,888 triangles. Entered the driver's seat, turned the ignition, selected Drive, reached 120 km/h in third at Antoniusbuche, braked to rest, switched off, exited and played the film through the transition. |
| Browser coverage | Desktop Chrome used the software renderer. Review also covered 390 × 844 and 844 × 390 browser frames. WebGL surface shaders were compiled and drawn through Mesa EGL, including interior and cutaway views. |
| Master | Full decode of 1,872 frames at 1,920 × 1,080 and 48 fps, with 48 kHz stereo AAC. Duration 39 s. Integrated loudness −15.7 LUFS, true peak −2.4 dBTP. |
| Web film | Reassembled 16 ordered pieces. Full decode of 936 frames at 1,280 × 720 and 24 fps, with 48 kHz stereo AAC. Duration 39 s. |
| Portable site | Verified the embedded movie matches the web version byte for byte. Verified both font files, the livery and canopy data. The bundled script compiles without a network fetch. |

Run `node --test tests/*.mjs` from the project root. With all exports available, `python3 tests/release.py` also decodes both films and prints SHA-256 checksums. See the [rebuild guide](PRODUCTION.md).

## Review and refinement

Three passes focused on what was visible or measurable in the outputs. Scores are internal judgements on a 0–4 scale, where 0 means missing, 2 means functional with obvious limitations, 3 means polished with visible limitations and 4 means verified against a defined target.

| Pass | Finding and change | Current assessment |
| --- | --- | --- |
| Exterior and lighting | Checked oblique, front, rear and elevated renders. Refined the lamp surrounds, surface markings, wing lettering and shadow contact. Baked exterior visibility from 176 directions. | 3/4. The silhouette and aero parts read clearly. Some panels still show faceting and simplified edges. |
| Film and sound | Reviewed the rear framing, threshold sequence and daylight frames. Opened the rear framing around the exhaust, refined the daylight transition and reduced the level of the initial mix. Both encodes decoded in full. | 3/4. Camera and motion stay continuous. The synthetic exhaust, dark glazing and repeating vegetation remain visible or audible compromises. |
| Interaction and distribution | Checked the 3D ignition, PCM and chassis controls. Adjusted the driving sightline, screen prompts and touch areas. Split the footrest from the brake and verified both states. Fixed mixed browser revisions with a content digest and retested the live site. | 4/4 for the scripted tests. 2/4 for device coverage. |

## Boundaries

The car is a procedural visual interpretation with a simplified cabin, controls and engine mechanism. Small trim items can be decorative. The dashboard and PCM implement a selected set of functions. The door, lift, DRS and shift rules are exhibition logic. Neither the separate models nor the website are service references.

The guided drive simulates longitudinal acceleration, drag, shifting, steering offsets and braking on a hand-authored route. It has no collision, tyre-contact or full suspension solver. The car remains on the route and the clock is local to the session. The real-world reference lap on the technical sheet is independent of the test time.

The render checks used a software graphics stack. There was no physical mobile device, discrete-GPU frame-rate benchmark, calibrated listening-room review or recording session with the vehicle. The model and movie should be judged as original computer graphics.
