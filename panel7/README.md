# Panel 7 · USB-C robotics sensors

Six independent CH341T USB-to-I²C boards on a 73.5 × 71.5 mm, two-layer, 1.6 mm FR-4 panel. All components mount on the top side. Separate the boards before connecting USB.

![Panel 7 in 3D. The TCS34725 model is illustrative.](../output/panel7-3d.png)

| Top row · 18.5 × 25.5 mm | Bottom row · 18.5 × 30 mm |
|---|---|
| BMI270 · acceleration and rotation · 0x68 | VCNL4040 · proximity and ambient light · 0x60 |
| TMAG5273A1 · magnetic field · 0x35 | INA260 · voltage and current · 0x40 |
| TCS34725 · color · 0x29 | AS5600 · shaft angle · 0x36 |

Each board has four M2 mounting holes on a 15 × 20.5 mm pattern in the top row and a 15 × 25 mm pattern in the bottom row. Hole centers are 1.75 mm from the side edges. Check screw head and standoff clearance before mounting.

[Routed panel](../output/panel7.circuit.json) · [Gerbers and drills](../output/panel7-gerbers.zip) · [BOM](../output/panel7-bom.csv) · [Placements](../output/panel7-cpl.csv) · [Manual assembly](../output/panel7-manual.csv)

## Assembly

Use the checked-in revision D4 files to preserve routing, stencil and legend adjustments. Confirm the 0.119 mm minimum copper gap, USB routing and placement rotations with the assembler. Supply U303 (TCS34725) before reflow. Solder USB shield stakes after reflow.

Point the VCNL4040 toward the object or floor. Poll its proximity register over I²C and calibrate the threshold at the intended mounting height. Start with the 50 mA emitter setting and check the 3.3 V rail during pulses. The sensor samples a single spot.

Center a diametrically magnetized rotor magnet over the AS5600. With USB down and components facing up, the INA260 wire pads are IN, OUT and GND from left to right. The labels are on the reverse. The INA260 board has no validated load rating. Never connect mains. Verify USB enumeration and sensor readings on first articles before volume production.
