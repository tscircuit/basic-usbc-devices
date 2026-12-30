# Panel 7 · USB-C robotics sensors

Six independent CH341T USB-to-I²C boards on an 88 × 83 mm, two-layer, 1.6 mm FR-4 panel. Separate the boards before connecting USB.

![Panel 7 in 3D. The TCS34725 model is illustrative.](../output/panel7-3d.png)

| Top row · 22 × 28 mm | Bottom row · 22 × 36 mm |
|---|---|
| BMI270 · acceleration and rotation · 0x68 | NAU7802 · load cell · 0x2A |
| TMAG5273A1 · magnetic field · 0x35 | INA260 · voltage and current · 0x40 |
| TCS34725 · color · 0x29 | AS5600 · shaft angle · 0x36 |

Each board has four M2 mounting holes on a 17 × 23 mm pattern in the top row and a 17 × 31 mm pattern in the bottom row.

[Routed panel](../output/panel7.circuit.json) · [Gerbers and drills](../output/panel7-gerbers.zip) · [BOM](../output/panel7-bom.csv) · [Placements](../output/panel7-cpl.csv) · [Manual assembly](../output/panel7-manual.csv)

## Load-cell proposal

Measure gripper force over USB with an external four-wire load cell. Connect excitation to E+/E− and signal to A+/A−. Tare the unloaded gripper, calibrate with a known load and test repeatability before using the readings for feedback.

## Assembly

Use the checked-in revision D1 files to preserve via, stencil and legend adjustments. Confirm the 0.115 mm minimum copper gap, USB routing and placement rotations with the assembler. Supply U303 (TCS34725) before reflow. Solder USB shield stakes after reflow.

Center a diametrically magnetized rotor magnet over the AS5600. The INA260 board has no validated load rating. Never connect mains. Verify USB enumeration and sensor readings on first articles before volume production.
