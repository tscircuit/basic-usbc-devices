# Panel 7 · USB-C sensors · C2

**First-article candidate.** [Download the pilot package](output/panel7-C2-pilot.zip) and follow the [assembly and bench checklist](FIRST-ARTICLE.md). Volume release is pending physical qualification. Open [the offline viewer](output/review.html), select any module and switch between PCB and schematic. The assembly drawing uses illustrative bodies over exported pad and trace geometry. The physical connectivity reports cover the individual board designs. Gerbers and assembly tables are supplied for engineering review. Confirm part orientation, sourcing and electrical performance before ordering.

## Mechanical design

148 × 93 mm FR-4, 1.6 mm thick, two copper layers. Five 24 × 30 mm boards above five 24 × 44 mm boards. Each has four 2.2 mm NPTHs inset 2.5 mm, with 19 × 25 or 19 × 39 mm center spacing. Tall boards require different mounts. Five mm rails, 3 mm routing channels, four 4.4 mm side tabs per board. Each tab has five 0.5 mm breakaway holes at 0.82 mm pitch. Three 2 mm tooling holes and three 1 mm fiducials. No panel bus, hub or onboard programmer. Separate boards and dress tab edges before USB insertion.

## Interface and design choices

Each USB-C receptacle feeds an independent CH341T USB to I²C bridge with 12 MHz crystal, USBLC6 protection and two 5.1 kΩ CC resistors. The sensor bus has 2 kΩ pull-ups to 3.3 V. All ten boards use the XC6206P332MR-G regulator. No firmware, serial JSON, or status LED is included. Use a compatible [CH341 host driver](https://github.com/gschorcht/i2c-ch341-usb) and device-specific software. Each address below is a 7-bit design target.

| Board | Device | Address | Bring-up and review |
|---|---|---|---|
| Infrared | MLX90632 | 0x3B | Non-contact surface temperature. Read the factory calibration coefficients and compensate for target emissivity. |
| Light | VEML7700 | 0x10 | Verify package orientation, optical aperture and gain. |
| Motion | BMI270 | 0x68 | Verify ID 0x24 and upload Bosch configuration before sampling. |
| Field | TMAG5273A1 | 0x35 | Use nonmagnetic fixtures and measure offsets. |
| Color | TCS34725 | 0x29 | Read red, green, blue and clear channels. Use stable external lighting and a white reference. |
| PIR motion | AM312 via TCA9536 | 0x41 | Wire the 2.54 mm pads left to right as 3V3, OUT and GND. Verify the module pin order and elevate the lens assembly above C9 and C10 using a socket or extended leads. Read P0 as an input. A stationary person may go undetected. |
| Weight | NAU7802 | 0x2A | Pads left to right E+, E−, A−, A+. External bridge required. Validate AVDD excitation, tare, noise and span. |
| Power | INA260 | 0x40 | Pads left to right IN, OUT and common GND. Nonisolated. No load rating. Review shunt path, fuse, conductor width and thermal rise before any load testing. Never use on mains. |
| Shaft angle | AS5600-ASOM | 0x36 | Center a diametrically magnetized magnet over U3. Verify magnetic field status before reading the 12-bit raw angle. |
| Thermocouple | MAX31856 via TCA9536 | 0x41 | Attach a separate ungrounded probe to T− (left) and T+ (right). Configure the alloy type before measuring. Check cold-junction accuracy and keep the USB ground isolated from hazardous voltages. |

The PIR and thermocouple addresses refer to their GPIO expanders on separate USB buses. On the thermocouple board P0 is active-low chip select, P1 is SCK, P2 is MISO and P3 is MOSI. Preload output register 0x01 with 0x01, then set configuration register 0x03 to 0x04. Use host-driven SPI mode 1, MSB first. Keep P3 in GPIO mode. Poll the MAX31856 status registers because DRDY and FAULT are unconnected. The host driver and bench validation are pending.

### Infrared and shaft angle

On the 24 × 30 mm infrared board, keep an unobstructed view from U3, 5 mm below the top edge. Ordinary glass blocks long-wave infrared. Fill the field of view with the target and allow the board to reach thermal equilibrium. Compare readings with a known surface temperature. R6 pulls ADDR high through 10 kΩ. Review paste coverage on the grounded exposed pad with the assembler.

On the 24 × 44 mm angle board, the rotation axis passes through U3 midway between the two + marks, 9 mm below the top edge and 12 mm from either side. Fit a separate diametrically magnetized rotor magnet and use nonmagnetic hardware. Pins 1 and 2 share 3.3 V, DIR is grounded, and OUT and PGO are open. At register 0x0B check MD set and ML/MH clear. Read registers 0x0C and 0x0D and convert the low 12 bits to degrees by multiplying by 360/4096. No OTP programming is required.

Check USB enumeration, permitted draw and inrush before using the 100 mA-per-port hub.

## Build and check

Use Node.js 22 or newer, Bun and Python 3 with Shapely 2.x. From the repository root run

```sh
bun install --frozen-lockfile
python3 -m pip install -r requirements-routing.txt
bun run check:panel7
```

The repository’s `bun run check` includes this check. Run `bun run build:panel7` to reroute all ten modules and regenerate the panel, Gerbers, drawings and viewer. To re-export the checked-in routes only, run `(cd panel7 && sh export.sh)`. The Gerber exporter writes creation timestamps. Compare geometry when reviewing regenerated files.

## Manufacturing export

The pilot ZIP contains the fabrication ZIP, machine BOM, CPL, manual parts list, panel map, assembly illustration, supplier references, first-article instructions and SHA256SUMS. Check the extracted files with `sha256sum -c SHA256SUMS`. The inner ZIP is the only CAM upload. Exclude F_Fab from the upload to keep the mechanical drawing separate from the routing layer.

From this directory, `sh export.sh` uses the repository-installed `tsci export output/panel7.circuit.json -f gerbers`. The CLI emits unverified generic placement tables. We use the Gerbers and drills and generate the order tables separately. The export joins each split G85 slot command and restores the rounded end coordinate from its matched slot before verifying the resulting drill file.

[Supplier package references](footprints.csv) record the EasyEDA component library for each JLC order code, queried at `https://easyeda.com/api/products/{SKU}/components?version=6.4.19.5`. The last four columns contain the first two pad centers in millimeters relative to the library origin, Y up (B8 and A5 for USB). CPL corrections relative to library zero are 180° for BMI270 and TMAG5273, 270° for INA260 and MAX31856, and −0.375 mm in Y for MLX90632. The independent pad-pair check allows 0.09 mm center deviation for ICs and connectors and 0.19 mm for generic 0603 lands. Check the assembler’s actual library preview before accepting rotations.

## Review files

- [Panel PCB](output/panel7.svg) and [assembly illustration](output/overview.png)
- [Gerbers and drills](output/panel7-gerbers) with one top stencil and an empty bottom paste layer
- [Candidate BOM](output/panel7-bom.csv), [nominal top-side placements](output/panel7-cpl.csv) and [separately sourced parts](output/panel7-manual.csv)
- [Local references and nominal design centers](output/placement.csv). The coordinate origin is the panel center, positive Y up. Resistance is in ohms and capacitance in farads.

The BOM uses the board position times 100 plus its local component number. For example, U703 is U3 on board 7. The 213 placements use 24 candidate order codes from the original imports and [JLC Search](https://jlcsearch.tscircuit.com/). The USB socket uses Panel 6’s 0.126 mm library offset. Check all rotations, land patterns and current stock in the assembly preview. The TCS34725 and AM312 require separate sourcing. Plan placement of the color IC before printing the stencil. J2 on the weight, power and thermocouple boards is a set of wire holes. The external probe, rotor magnet and load cell are separate.

## What the checks cover

- All ten module reports must be free of warnings and errors. The pin checks cover USB input, bridge, regulator, sensor, expander and wire connections. The shared XC6206 check follows the physical pads on the composed panel.
- Per-module copper checks include the final ground pour, minimum 0.11 mm between unrelated nets, 0.30 mm to the board edge and 2.30 mm from mounting hole centers. The smallest observed unrelated-net gap is 0.115 mm. The VBUS via adjustment on weight and thermocouple moves the drill away from the USB locating peg and clears the bottom pour.
- The shared spacing check runs on the modules and the panel. The export test checks the 15 cutouts, continuous frame, board outlines, empty bottom stencil and every plated and non-plated drill against the circuit data.

## Before ordering

Review USB differential routing, return paths, crystal spacing, pin-one markings, mask and paste, component orientation and enclosure fit. Bench-test power draw, sensor readings and cold-junction accuracy. The INA260 board has no validated load rating. These checks establish geometry and connectivity only. Host sensor software remains separate work.

## Sources

Adapted from [tscircuit/basic-usbc-devices](https://github.com/tscircuit/basic-usbc-devices), especially distance.circuit.tsx, common.tsx, imports, panel6.tsx and verify-module-copper.py. See LICENSE. Sensor geometry and wiring references include SparkFun and Adafruit hardware designs. Their original authors and individual hardware license terms apply to the referenced materials.

- [Adafruit TCS34725 breakout](https://github.com/adafruit/Adafruit-TCS34725-Color-Sensor-Breakout-PCB)
- [Adafruit MAX31856 breakout](https://github.com/adafruit/Adafruit-MAX31856-PCB) and [MAX31856 data sheet](https://www.analog.com/media/en/technical-documentation/data-sheets/MAX31856.pdf)
- [SparkFun MLX90632 hardware](https://github.com/sparkfunX/Qwiic_NonContact_Thermo_MLX90632) and [reference software](https://github.com/sparkfun/SparkFun_MLX90632_Arduino_Library)
- [Qwiic_Scale](https://github.com/sparkfun/Qwiic_Scale)
- [SparkFun_Ambient_Light_Sensor-VEML7700](https://github.com/sparkfun/SparkFun_Ambient_Light_Sensor-VEML7700)
- [SparkFun_Qwiic_6DoF_BMI270](https://github.com/sparkfun/SparkFun_Qwiic_6DoF_BMI270)
- [AS5600 magnetic rotary position sensor](https://ams-osram.com/products/sensor-solutions/position-sensors/ams-as5600-position-sensor) and [AS5600-ASOM package C79815](https://jlcpcb.com/partdetail/C79815)
- [SparkFun_Qwiic_Hall_Effect_Sensor_TMAG5273](https://github.com/sparkfun/SparkFun_Qwiic_Hall_Effect_Sensor_TMAG5273)
- [TI INA260 data sheet](https://www.ti.com/lit/ds/symlink/ina260.pdf)
