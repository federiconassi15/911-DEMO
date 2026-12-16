# FED-003 — Engineered for the Limit

**Porsche 911 GT3 RS · Type 992.1** &emsp; [Open the exhibit](https://federiconassi15.github.io/911-DEMO/) · [Enter the cockpit](https://federiconassi15.github.io/911-DEMO/#cab) · [Film frames](docs/media/film.jpg)

[![White and blue GT3 RS in the Blender lighting studio](docs/media/studio.jpg)](https://federiconassi15.github.io/911-DEMO/)

Look under the rear wing, slow the flat-six down to a single turn of the crank, then step through the driver's door. **Watch film** opens the 39-second studio-to-circuit sequence. The car starts to move before it reaches daylight. Stay with the rear camera through the opening at 18 seconds.

## First drive

1. Choose **Cockpit** or tap a door. Drag to look around. The camera menu moves between nine viewpoints, including both seats, the centre console, pedals and the space behind the seats.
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

## Around the car

Use **1–4**, the chapter tabs, a wheel scroll or a vertical swipe. Drag to orbit, pinch to zoom, and press **R** to reset the camera. **Esc** returns to Overview.

- [Aero](https://federiconassi15.github.io/911-DEMO/#aero) shows the swan-neck mounts, moving wing plane and illustrative streamlines. Compare the two published downforce figures.
- [Flat-six](https://federiconassi15.github.io/911-DEMO/#motor) lets you pause, move the crank through 720°, separate the assembly, and hide or isolate engine parts. Turn on the ignition to link the animation to the engine speed in slow motion.

![Geometry studies of the cockpit, airflow, separated engine and cutaway. These test views use static instrument faces.](docs/media/controls.jpg)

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

Open `delivery/FED-003.html` directly. The live and offline editions include the 720p film. The separate master is 1080p at 48 fps with stereo audio. The project includes the code to build the full film, GLB and packed Blender scene. Read the [production guide](docs/PRODUCTION.md), [references](docs/SOURCES.md) and [verification notes](docs/VERIFICATION.md).

This independent reconstruction has no affiliation with Porsche AG or the circuit operators. The geometry is hand-built. The course and driving behaviour are illustrative. The audio is synthesized. The original interface recreates selected cockpit functions, with extra shortcuts for touch and keyboard use.
