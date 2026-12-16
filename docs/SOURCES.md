# Reference notes

The exhibit uses the European 992.1 launch specification. Power is given in metric PS. The app keeps the reference lap on the data sheet separate from the simulated stopwatch.

## Vehicle

| Reference | What it informed |
| --- | --- |
| [Porsche technical data, 911 GT3 RS](https://newsroom.porsche.com/dam/jcr%3A1d390f77-93c3-49c0-89c7-634f5f02b26a/S22_3515_en.pdf) | Body dimensions, wheelbase, track widths, bore and stroke, seven PDK ratios, DIN mass and factory performance figures. |
| [Porsche 992 GT3 RS press kit](https://newsroom.porsche.com/dam/jcr%3A46a23375-e7ee-4507-a577-d9761b784d33/992%20911%20GT3%20RS%20Press%20Kit%201.pdf) | Two-element rear wing, air brake, front radiator layout, aero load figures and steering wheel adjustments. See the chassis and interior sections, including pages 16–18. |
| [Porsche owner quick start guides](https://ask.porsche.com/us/en-US/quick-start-guides/) and [911 model year 2023 guide](https://downloads.ctfassets.net/u1ih0u5p8hpf/6PGAGz9uBmX9xrLGItKoQa/23da0d0b482cc0f70f096efa02dc2ced/Porsche_MY23_911_QSG.pdf) | Orientation to the 911 controls, left-hand ignition and displays. This is general 911 owner material. The model-specific press kit informs the Track controls. |
| [Merit Partners vehicle gallery](https://www.meritpartners.com/in0-278053) and [CompleteCar road test](https://www.completecar.ie/car-reviews/article/Porsche/911/911_GT3_RS_%282023_-_992%29/2197/12632/2023-Porsche-911-GT3-RS-%282023---992%29-review.html) | Visual comparisons of seat shells, dashboard, wheel switches, louvers, side blades, silhouette and rear supports. |

The targets for the body were 4,572 × 1,900 × 1,322 mm with 2,457 mm between axles. The built assembly includes mirrors, splitter details and an upper wing plane above the roof. Its full bounding box is reported separately in the verification notes. The site uses 1,630 and 1,582 mm track widths.

The boxer uses the 102 mm bore and 81.5 mm stroke of the 3,996 cm³ engine. The on-screen power and torque figures are 386 kW / 525 PS at 8,500 rpm and 465 Nm at 6,300 rpm. The drivetrain uses a 4.27 final drive. The torque curve between reference points, rolling radius, loaded mass, temperature response and shift timing are tuned approximations.

The two downforce values of 409 kg at 200 km/h and 860 kg at 285 km/h refer to the normal high-downforce configuration. The paths in the air study illustrate flow direction. They do not measure pressure or solve fluid dynamics.

## Circuit

- [Porsche’s Nürburgring lap report](https://newsroom.porsche.com/en/2022/products/porsche-911-gt3-rs-dream-lap-nuerburgring-nordschleife-30028.html) gives the real 6:49.328 full lap. The guided drive runs its own clock over 20,832 m.
- [Ringbook corner guide](https://ringbook.app/guides/nordschleife-corner-names) and [Nordschleife route description](https://www.nordschleife-erfahren.de/streckenbeschreibung/) informed section names and sequence. The route starts near the bridge and uses approximate stations. The radii, grades and banking were written for this experience. The film uses a separately choreographed forest section.

## Asset authorship and limits

Surfaces, livery lettering, gauges, trees, material channels, audio and camera tracks are generated from the included source. The photo references and manuals are linked here for comparison. No manufacturer CAD, cockpit software, borrowed game geometry, vehicle recording or circuit scan is included. Names, badges and marks identify the subject and belong to their respective owners.

[Inter](https://github.com/rsms/inter) is distributed with the [SIL Open Font License 1.1](../site/OFL.txt). The embedded edition includes the licence text.
