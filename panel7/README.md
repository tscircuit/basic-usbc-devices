# Panel 7 · USB-C sensors · A0

Engineering prototype for review. Open [the offline viewer](output/review.html), select any module and switch between PCB and schematic. The assembly drawing uses illustrative bodies over exported pad and trace geometry. The physical connectivity reports cover the individual board designs. No fabrication files are released.

## Mechanical design

148 × 93 mm FR-4, 1.6 mm thick, two copper layers. Five 24 × 30 mm boards above five 24 × 44 mm boards. Each has four 2.2 mm NPTHs inset 2.5 mm, with 19 × 25 or 19 × 39 mm center spacing. Tall boards require different mounts. Five mm rails, 3 mm routing channels, four 4.4 mm side tabs per board. Each tab has five 0.5 mm breakaway holes at 0.82 mm pitch. Three 2 mm tooling holes and three 1 mm fiducials. No panel bus, hub or onboard programmer. Separate boards and dress tab edges before USB insertion.

## Interface and design choices

Each USB-C receptacle feeds an independent CH341T USB to I²C bridge with 12 MHz crystal, USBLC6 protection and two 5.1 kΩ CC resistors. The sensor bus has 2 kΩ pull-ups to 3.3 V. Gesture and CO₂ use an AP2112K-3.3 regulator to accommodate transients. Other boards use XC6206P332MR-G. No firmware, serial JSON, or status LED is included. Use a compatible [CH341 host driver](https://github.com/gschorcht/i2c-ch341-usb) and device-specific software. Each address below is a 7-bit design target.

| Board | Device | Address | Bring-up and review |
|---|---|---|---|
| Weather | BME280 | 0x76 | Read ID 0x60 from 0xD0. Measure temperature bias near the bridge. |
| Light | VEML7700 | 0x10 | Verify package orientation, optical aperture and gain. |
| Motion | BMI270 | 0x68 | Verify ID 0x24 and upload Bosch configuration before sampling. |
| Field | TMAG5273A1 | 0x35 | Use nonmagnetic fixtures and measure offsets. |
| Gesture | APDS-9960 | 0x39 | Check availability, IR pulse supply droop and optical isolation. Begin at low LED drive. |
| Touch | AT42QT1010-MA and TCA9536 | 0x41 | Read expander P0. Verify SNS/SNSK, EP treatment and sensitivity through cover. Evaluate a ground relief beneath the electrode. |
| Weight | NAU7802 | 0x2A | Pads left to right E+, E−, A−, A+. External bridge required. Validate AVDD excitation, tare, noise and span. |
| Power | INA260 | 0x40 | Pads left to right IN, OUT and common GND. Nonisolated. No load rating. Review shunt path, fuse, conductor width and thermal rise before any load testing. Never use on mains. |
| CO₂ | SCD41 | 0x62 | Verify SCD4x land pattern, stencil and airflow. Confirm peak current and USB power compliance. |
| Thermal | MLX90640 | 0x33 | Hand-fit after reflow. Confirm lead spacing, tab orientation, optical clearance and achievable frame rate over the bridge. |

Do not assume compatibility with the previous 100 mA-per-port hub. Check USB enumeration, permitted draw and inrush before powering the IR emitter or CO₂ measurement cycle. A regulator rating alone does not establish a host power budget.

## Verification and remaining work

The physical checker builds copper shapes from pads, vias, traces and ground pours. It tests per-net pad connectivity, same-layer contact across different nets and mounting clearance. It does not establish datasheet correctness or manufacturability. See output/*.checks.json for raw tscircuit diagnostics and output/*.physical-connectivity.json for geometry measurements. Wire holes J2 use a generic chip footprint, which triggers connector orientation, reference and power metadata warnings. E1 is a masked electrode and triggers pin metadata warnings. Repeated entries come from both render and independent checks.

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

Adapted from [tscircuit/basic-usbc-devices](https://github.com/tscircuit/basic-usbc-devices), especially distance.circuit.tsx, common.tsx, imports, panel6.tsx and verify-module-copper.py. See LICENSE. Sensor geometry and wiring references include the following SparkFun hardware designs. Their original authors and individual hardware license terms apply to the referenced materials.

- [APDS-9960_RGB_and_Gesture_Sensor](https://github.com/sparkfun/APDS-9960_RGB_and_Gesture_Sensor)
- [AT42QT1010_Capacitive_Touch_Breakout](https://github.com/sparkfun/AT42QT1010_Capacitive_Touch_Breakout)
- [Qwiic_Atmospheric_Sensor_Breakout_BME280](https://github.com/sparkfun/Qwiic_Atmospheric_Sensor_Breakout_BME280)
- [Qwiic_Scale](https://github.com/sparkfun/Qwiic_Scale)
- [SparkFun_Ambient_Light_Sensor-VEML7700](https://github.com/sparkfun/SparkFun_Ambient_Light_Sensor-VEML7700)
- [SparkFun_Qwiic_6DoF_BMI270](https://github.com/sparkfun/SparkFun_Qwiic_6DoF_BMI270)
- [SparkFun_Qwiic_CO2_Sensor_SCD4X](https://github.com/sparkfun/SparkFun_Qwiic_CO2_Sensor_SCD4X)
- [SparkFun_Qwiic_Hall_Effect_Sensor_TMAG5273](https://github.com/sparkfun/SparkFun_Qwiic_Hall_Effect_Sensor_TMAG5273)
- [TI INA260 data sheet](https://www.ti.com/lit/ds/symlink/ina260.pdf) and [Melexis MLX90640 data sheet](https://cdn.sparkfun.com/assets/7/b/f/2/d/MLX90640-Datasheet-Melexis.pdf)
