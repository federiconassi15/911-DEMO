# FED-003 release checks

The reference build contains the complete 90-second web film, local typefaces and the material atlases. Run `node --test tests/*.mjs` and `node scripts/version.mjs --check` from the repository root.

| Area | Result |
| --- | --- |
| Automated checks | 15 passed. They cover geometry, charge timing, camshaft rotation, valve groups, separation, the test stand, load response, pedal travel, lighting, cockpit picking, shifting, sound, movie assembly, the guided lap and shot timing. |
| Geometry | 392,260 vertices and 653,934 triangles in the runtime scene, including the stand and visualisation geometry. The GLB contains 131 meshes, 638,892 triangles, 29 finishes and two embedded textures. The rebuilt GLB matches the delivered export byte for byte. |
| Blender | Imported the GLB and rendered the packed lighting scene. Bounds including the wing, mirrors and trim are approximately 4.576 × 2.033 × 1.403 metres. Use the technical sheet for manufacturer dimensions. |
| Browser | Checked the live landing page, extraction, Explode slider, cutaway pause, ignition, pedal and slow control in Chrome. Inspected the home layout in 390 × 844 and 844 × 390 frames and the bench at 390 × 844. Follow-up refinements increased the phone engine size, moved the crankcase up and retracted the stand on return. |
| Simulation | The 240 Hz guided run went through seven gears and 32 route sections. Its 432.3-second lap and 3.233-second run to 100 km/h are simulation outputs. |
| Master | Full decode of 5,400 H.264 frames at 1,920 × 1,080 and 60 fps. Stereo AAC at 48 kHz. Measured −15.7 LUFS integrated and −2.4 dB true peak. |
| Web and offline | 26 ordered fragments make a 2,700-frame 1,280 × 720 movie at 30 fps. Full audio and picture decode passed. The offline HTML embeds the identical movie and local fonts and textures. |
| Source recovery | The site was recovered from the deployed revision after temporary workspace cleanup. Restored the production scripts and checked 36 studio samples and four track frames against the master. The rebuilt AAC bitstream matches the original. The road shader and flare were reconstructed by comparison, so fresh renders can vary slightly from the delivered film. |

## Boundaries

The car is a procedural visual interpretation with a simplified cabin, controls and engine mechanism. Small trim items can be decorative. The dashboard and PCM implement a selected set of functions. The door, lift, DRS and shift rules are exhibition logic. Neither the separate models nor the website are service references.

The guided drive simulates longitudinal acceleration, drag, shifting, steering offsets and braking on a hand-authored route. It has no collision, tyre-contact or full suspension solver. The car remains on the route and the clock is local to the session. The real-world reference lap on the technical sheet is independent of the test time.

The render checks used a software graphics stack. There was no physical mobile device, discrete-GPU frame-rate benchmark, calibrated listening-room review or recording session with the vehicle. The model and movie should be judged as original computer graphics.
