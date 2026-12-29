# Panel 7 · USB-C sensors · B0

Engineering prototype for review. Open [the offline viewer](output/review.html), select any module and switch between PCB and schematic. The assembly drawing uses illustrative bodies over exported pad and trace geometry. The physical connectivity reports cover the individual board designs. No fabrication files are released.

## Mechanical design

148 × 93 mm FR-4, 1.6 mm thick, two copper layers. Five 24 × 30 mm boards above five 24 × 44 mm boards. Each has four 2.2 mm NPTHs inset 2.5 mm, with 19 × 25 or 19 × 39 mm center spacing. Tall boards require different mounts. Five mm rails, 3 mm routing channels, four 4.4 mm side tabs per board. Each tab has five 0.5 mm breakaway holes at 0.82 mm pitch. Three 2 mm tooling holes and three 1 mm fiducials. No panel bus, hub or onboard programmer. Separate boards and dress tab edges before USB insertion.

## Interface and design choices

Each USB-C receptacle feeds an independent CH341T USB to I²C bridge with 12 MHz crystal, USBLC6 protection and two 5.1 kΩ CC resistors. The sensor bus has 2 kΩ pull-ups to 3.3 V. The CO₂ board uses an AP2112K-3.3 regulator to accommodate transients. Other boards use XC6206P332MR-G. No firmware, serial JSON, or status LED is included. Use a compatible [CH341 host driver](https://github.com/gschorcht/i2c-ch341-usb) and device-specific software. Each address below is a 7-bit design target.

| Board | Device | Address | Bring-up and review |
|---|---|---|---|
| Weather | BME280 | 0x76 | Read ID 0x60 from 0xD0. Measure temperature bias near the bridge. |
| Light | VEML7700 | 0x10 | Verify package orientation, optical aperture and gain. |
| Motion | BMI270 | 0x68 | Verify ID 0x24 and upload Bosch configuration before sampling. |
| Field | TMAG5273A1 | 0x35 | Use nonmagnetic fixtures and measure offsets. |
| Color | TCS34725 | 0x29 | Read red, green, blue and clear channels. Use stable external lighting and a white reference. |
| PIR motion | AM312 via TCA9536 | 0x41 | Wire the 2.54 mm pads left to right as 3V3, OUT and GND. Verify the module pin order and elevate the lens assembly above C9 and C10 using a socket or extended leads. Read P0 as an input. A stationary person may go undetected. |
| Weight | NAU7802 | 0x2A | Pads left to right E+, E−, A−, A+. External bridge required. Validate AVDD excitation, tare, noise and span. |
| Power | INA260 | 0x40 | Pads left to right IN, OUT and common GND. Nonisolated. No load rating. Review shunt path, fuse, conductor width and thermal rise before any load testing. Never use on mains. |
| CO₂ | SCD41 | 0x62 | Verify SCD4x land pattern, stencil and airflow. Confirm peak current and USB power compliance. |
| Thermocouple | MAX31856 via TCA9536 | 0x41 | Attach a separate ungrounded probe to T− (left) and T+ (right). Configure the alloy type before measuring. Check cold-junction accuracy and keep the USB ground isolated from hazardous voltages. |

The PIR and thermocouple addresses refer to their GPIO expanders on separate USB buses. On the thermocouple board P0 is active-low chip select, P1 is SCK, P2 is MISO and P3 is MOSI. Preload output register 0x01 with 0x01, then set configuration register 0x03 to 0x04. Use host-driven SPI mode 1, MSB first. Keep P3 in GPIO mode. Poll the MAX31856 status registers because DRDY and FAULT are unconnected. The host driver and bench validation are pending.

Do not assume compatibility with the previous 100 mA-per-port hub. Check USB enumeration, permitted draw and inrush before starting a CO₂ measurement cycle. A regulator rating alone does not establish a host power budget.

## Verification and remaining work

The physical checker builds copper shapes from pads, vias, traces and ground pours. It tests per-net pad connectivity, same-layer contact across different nets and mounting clearance. It does not establish datasheet correctness or manufacturability. See output/*.checks.json for raw tscircuit diagnostics and output/*.physical-connectivity.json for geometry measurements. Wire holes J2 use a generic chip footprint, which triggers connector orientation, reference and power metadata warnings. Repeated entries come from both render and independent checks.

Review the 0.115 mm minimum observed copper gap near the USB/crystal routes against fab limits. Rework USB differential routing, return paths, crystal spacing and decoupling with a chosen stackup. Complete supplier selection and land-pattern verification, pin-one and polarity marking, mask/paste and assembly DFM, schematic annotation and prototype tests. The CSV is a placement review aid with ohms and farads, panel-centered mm coordinates, positive Y upward and partially populated JLCPCB IDs. It is unsuitable for direct assembly upload.

## Build

Use Bun with the included lockfile and Python 3 with Shapely 2.x. From the repository root run

```sh
bun install --frozen-lockfile
cd panel7
bun build.tsx
sh check.sh
```

The first build reroutes modules and can take several minutes. To inspect the delivered routes, run only the last command after installing dependencies. The scripts recheck physical nets and regenerate the panel, drawings and HTML. Review warning and error files after any reroute.

## Sources

Adapted from [tscircuit/basic-usbc-devices](https://github.com/tscircuit/basic-usbc-devices), especially distance.circuit.tsx, common.tsx, imports, panel6.tsx and verify-module-copper.py. See LICENSE. Sensor geometry and wiring references include SparkFun and Adafruit hardware designs. Their original authors and individual hardware license terms apply to the referenced materials.

- [Adafruit TCS34725 breakout](https://github.com/adafruit/Adafruit-TCS34725-Color-Sensor-Breakout-PCB)
- [Adafruit MAX31856 breakout](https://github.com/adafruit/Adafruit-MAX31856-PCB) and [MAX31856 data sheet](https://www.analog.com/media/en/technical-documentation/data-sheets/MAX31856.pdf)
- [Qwiic_Atmospheric_Sensor_Breakout_BME280](https://github.com/sparkfun/Qwiic_Atmospheric_Sensor_Breakout_BME280)
- [Qwiic_Scale](https://github.com/sparkfun/Qwiic_Scale)
- [SparkFun_Ambient_Light_Sensor-VEML7700](https://github.com/sparkfun/SparkFun_Ambient_Light_Sensor-VEML7700)
- [SparkFun_Qwiic_6DoF_BMI270](https://github.com/sparkfun/SparkFun_Qwiic_6DoF_BMI270)
- [SparkFun_Qwiic_CO2_Sensor_SCD4X](https://github.com/sparkfun/SparkFun_Qwiic_CO2_Sensor_SCD4X)
- [SparkFun_Qwiic_Hall_Effect_Sensor_TMAG5273](https://github.com/sparkfun/SparkFun_Qwiic_Hall_Effect_Sensor_TMAG5273)
- [TI INA260 data sheet](https://www.ti.com/lit/ds/symlink/ina260.pdf)
