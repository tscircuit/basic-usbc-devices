# Panel 7 · USB-C sensors

Ten independent CH341T USB-to-I²C boards on a 148 × 93 mm, two-layer, 1.6 mm FR-4 panel. Each board has four M2 mounting holes. Separate the boards before connecting USB.

![Panel 7 in 3D. The AM312 and TCS34725 are illustrative.](preview.png)

| Top row · 24 × 30 mm | Bottom row · 24 × 44 mm |
|---|---|
| MLX90632 · infrared temperature · 0x3B | AM312 · PIR motion · 0x41 |
| VEML7700 · ambient light · 0x10 | NAU7802 · load cell · 0x2A |
| BMI270 · accelerometer and gyroscope · 0x68 | INA260 · voltage and current · 0x40 |
| TMAG5273A1 · magnetic field · 0x35 | AS5600 · shaft angle · 0x36 |
| TCS34725 · color · 0x29 | MAX31856 · thermocouple · 0x41 |

The two 0x41 addresses belong to TCA9536 expanders on separate boards. PIR uses P0. The thermocouple uses P0–P3 for CS, SCK, MISO and MOSI with host-driven SPI mode 1.

## Build

```sh
bun install --frozen-lockfile
python3 -m pip install -r requirements-routing.txt
bun run build:panel7
```

Run from the repository root. The build uses `tsci export` and checks the layout, copper, drills, stencil and placements. The CI artifact includes the CAM ZIP, BOM, placements and manual assembly list. Run `bun run check:panel7` to recheck a local build.

## Assembly

Use the inner fabrication ZIP for CAM. Confirm the 0.115 mm minimum copper gap, USB routing, stencil and component rotations with the assembler. Supply U503 (TCS34725) before reflow. Solder the USB shield stakes and elevated U603 (AM312) after reflow. Verify PIR polarity before fitting.

Fit a separate rotor magnet, load cell and ungrounded thermocouple as needed. Verify power draw, USB enumeration and measurements on first articles before volume production. The INA260 board has no validated load rating. Never connect mains.
