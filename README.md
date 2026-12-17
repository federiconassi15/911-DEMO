# FED-003 — Engineered for the Limit

**Porsche 911 GT3 RS · Type 992.1** &emsp; [Open the exhibit](https://federiconassi15.github.io/911-DEMO/) · [Explore the engine](https://federiconassi15.github.io/911-DEMO/#engine) · [Film frames](docs/media/film.jpg)

[![White and blue GT3 RS in the Blender lighting studio](docs/media/studio.jpg)](https://federiconassi15.github.io/911-DEMO/)

## Take the flat-six apart

Choose **Explore the engine** at the lower left. The wheels separate, the body rises and the camera settles on the four-litre engine. Drag to orbit, scroll or pinch to zoom, and press **R** to reset the camera. Shift-drag or use two fingers to pan.

| View | Try this |
| --- | --- |
| Inspect | Pick a component, turn on labels, isolate the crankshaft or hide the intake. **Show all** restores the assembly. |
| Explode | Drag **Separation** to lift the crankcase and spread the heads, camshafts and manifolds apart. |
| Cutaway | Press **Pause** and scrub the crank through 720°. The caption follows cylinder 1. Blue shows the incoming charge and amber shows hot gases. |
| Test bench | Switch on **Ignition**, press **Start** and hold the pedal or **W**. Drag down for proportional throttle. Change the load and compare the tachometer, torque and power. Select **Cutaway** and **Slow 1:170** to watch the internals. |
| Drivetrain | Start in first gear. Use **Q** and **E** or the shift buttons. The speed readout is simulated. |

[![Separated engine, working cutaway, cockpit and wing airflow](docs/media/controls.jpg)](https://federiconassi15.github.io/911-DEMO/#engine)

## Film

Press **Film** on the opening screen. The 90-second sequence follows the wheel, brake, power unit, four-stroke cycle and test bench. After reassembly, the camera swings behind the rear wing. The studio and circuit shots share a camera pose at 74.5 seconds.

[![Frames sampled from the completed film](docs/media/film.jpg)](docs/media/film.jpg)

## Inspect the car

Open **Inspect the car** for camera presets, body lift and optional cockpit access. Select **Air paths** in the camera menu to preview the wing flap and compare the published downforce figures. The streamlines are illustrative. Keys **1–4** open the exhibition, car, engine and cockpit.

### Optional cockpit

1. Choose **Inspect the car** and then **Enter cockpit**. Drag to look around. The camera menu moves between nine viewpoints, including both seats, the centre console, pedals and the space behind the seats.
2. Turn the ignition to the left of the wheel. The cluster wakes up and the tachometer sweeps. Give the accelerator a short press in neutral.
3. Press **PDK · N** to select Drive, then hold **Accelerate** or **W**. The circuit has a guided line and automatic braking in Drive. Drag the wheel or use **A** and **D** to move across the lane.
4. Switch to the paddles for manual shifts. **Q** shifts down and **E** shifts up. Press the selector again to restore automatic shifts. Hold **Brake** or **S** to stop.
5. Turn the red drive mode dial twice for Track. Choose **Touchscreen** in the camera menu and select **Chassis**. Use the chevrons to choose a setting and the lower buttons to change it. Select **Lap** to see your progress.

| In the car | Keyboard or touch |
| --- | --- |
| Find a switch | **F** or **Find controls** reveals optional points on the model. Press **C** to change views. |
| Ignition and engine | **I** turns the rotary switch. **W** or the accelerator revs the engine. |
| Headlamps, signals, horn | **L**, **Z** and **X**. Hold **H** or press the steering wheel centre for the horn. The hazard switch sits under the touchscreen. |
| Suspension and differential | In Track, tap PASM or PTV+ to select a parameter. Drag the dial horizontally, use the two small wheel buttons or press **+** and **−**. |
| Stability and traction | Tap ESC/TC. Change stability to Dynamic or Off before tuning traction control. |
| Rear wing | Press the DRS button or **B** on a straight above 85 km/h in Track. Braking closes it. These are exhibit rules. |
| Sport Chrono | Tap the stopwatch or press **T**. The Chrono screen starts, pauses and resets it. |
| Doors | With the vehicle stopped, use the door pulls. Close both doors before setting off. |
| Sound and accessibility | **?** opens volume, rendering quality and reduced motion. Audio starts after a user action. |

## Run locally

The site uses native JavaScript modules. It needs no package install or external asset service.

```sh
python3 -m http.server 8080 --directory site
```

Open [localhost:8080](http://localhost:8080). For a single portable HTML file with fonts, materials, simulation and movie embedded, use Node 24 and run the following commands at the repository root.

```sh
node --test tests/*.mjs
node scripts/offline.mjs
```

Open `delivery/FED-003.html` directly. The live and offline editions include the 720p film. The separate master is 1080p at 60 fps with stereo audio. The project includes the code to build the full film, GLB and packed Blender scene. Read the [production guide](docs/PRODUCTION.md), [references](docs/SOURCES.md) and [verification notes](docs/VERIFICATION.md).

This independent reconstruction has no affiliation with Porsche AG or the circuit operators. The geometry is hand-built. The course and driving behaviour are illustrative. The audio is synthesized. The original interface recreates selected cockpit functions, with extra shortcuts for touch and keyboard use.
