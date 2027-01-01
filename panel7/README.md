# Panel 7 · USB-C robotics sensors

Six independent CH341T USB-to-I²C boards on a 73.5 × 72 mm, two-layer, 1.6 mm FR-4 panel. All components mount on the top side. Separate the boards before connecting USB.

**D6 · Standard PCBA engineering sample.** Hold production until CAM, sourcing, placement and first-article signoff. Use [the D6 kit](../output/panel7-D6.zip). Only its inner Gerber ZIP is the PCB upload. The older 3D image shows the D5 frame.

| Top artwork | Back viewed from below |
|---|---|
| ![D6 top](../output/panel7-F.png) | ![D6 back](../output/panel7-B.png) |

| Top row | Bottom row |
|---|---|
| BMI270 · acceleration and rotation · 0x68 | VCNL4040 · proximity and ambient light · 0x60 |
| TMAG5273A1 · magnetic field · 0x35 | INA260 · voltage and current · 0x40 |
| TCS34725 · color · 0x29 | AS5600 · shaft angle · 0x36 |

All six boards measure 18.5 × 25.5 mm with four M2 holes on a 15 × 20.5 mm pattern. Hole centers are 1.75 mm from the side edges. Check screw head and standoff clearance before mounting.

[Routed panel](../output/panel7.circuit.json) · [Gerbers and drills](../output/panel7-gerbers.zip) · [BOM](../output/panel7-bom.csv) · [Placements](../output/panel7-cpl.csv) · [Manual assembly](../output/panel7-manual.csv)

## Fabrication and assembly traveler

1. Specify one customer panel with six different designs, two copper layers, 1 oz, green mask, white silk, ENIG and 1.6 mm FR-4. Use [Standard PCBA](https://jlcpcb.com/capabilities/pcb-assembly-capabilities) with top placement and mandatory X-ray for [U103 BMI270 C2836813](https://jlcpcb.com/partdetail/C2836813). Confirm mixed-design handling, 70 mm minimum, tooling and stock before release.
2. Keep the panel intact through reflow. No added panelization or V-score. Centered origin, +Y up, mm. Route the 11 closed inner profiles with a 2 mm cutter (R1 ends, maximum chord error 0.00031 mm). The outer rectangle is 73.5 × 72. Side rails are 5 mm and top/bottom rails 7.5 mm. Minimum web 5.2 mm. Each break line has five Ø0.5 NPTH on 0.75 pitch, 0.25 gap. Three Ø2 NPTH tools at (−27, ±32.15) and (27, 32.15). Three Ø1 top fiducials with Ø2 mask openings, 3.85 from adjacent edges, omit lower left. Confirm CAM sees 24 plated G85 slots, 184 plated vias, 3 wire holes and 159 NPTH. The Excellon reader warns about G90 after the header but decodes the absolute coordinates.
3. Load the curated BOM and CPL together (16 lines, 118 unique placements). Keep the same origin for both artwork and placement. If the importer moves to lower left, translate both by (+36.75, +36). Do not regenerate placements from the component count. Confirm every supplier code, availability and orientation in the actual placement preview. No substitutions.
4. **Stop before stencil printing unless U303 is available.** Arrange separate supply and pre-reflow placement of [TCS34725FN](https://www.rxelectronics.si/datasheet/97/TCS34725FN.pdf#page=5). Confirm the assembler accepts this part and process. Place at (+20.50, +24.65), optical window up, pin 1 VDD upper left, pin 6 SDA upper right. Six paste apertures are present. Keep both optical windows clean. The manual sheet covers this 119th body and post-reflow operations.
5. Reflow top only. Inspect hidden joints, then hand solder all four grounded shell stakes per USB connector. No stake paste. Support each module while cutting tabs and trim the remaining nibs flush. Avoid flexing sensors. Check hole fits and plug clearance on depanelized samples.

### Placement verification

Top view with USB down. Compared numbered pad centers against the EasyEDA component data for all 16 BOM codes, after centering each footprint and applying CPL rotation CCW. This checks orientation independently of the machine pickup origin. Passive land centers differ by up to 0.125 mm per pad. Confirm stencil transfer, body centers and the assembler’s library zero, especially the USB shell and asymmetric regulator.

| Designator | CPL degrees | Pin 1 or feature | Maximum center difference (mm, rounded up) |
|---|---:|---|---:|
| Jx01 | 0 | mouth down, CC1 left | 0.001 |
| Dx01, Ux01 | 0 | lower left | 0.001 |
| Ux02 | 0 | lower right | 0.001 |
| Yx01 | 90 | lower right | 0.001 |
| [U103](https://www.bosch-sensortec.com/media/boschsensortec/downloads/datasheets/bst-bmi270-ds000.PDF#page=134) | 180 | upper left | 0.008 |
| [U203](https://www.ti.com/lit/ds/symlink/tmag5273.pdf) | 180 | upper left | 0.016 |
| [U403](https://www.vishay.com/docs/84274/vcnl4040.pdf) | 0 | lower left | 0.001 |
| [U503](https://www.ti.com/lit/ds/symlink/ina260.pdf) | 270 | upper left | 0.083 |
| [U603](https://cdn.sparkfun.com/assets/f/a/b/b/a/AS5600_Datasheet.pdf) | 90 | lower right | 0.001 |

### Artwork checks

Use the frozen routed JSON. The TSX describes nominal placement and tab extents. The finalized JSON includes merged rounded cutouts, stencil and legend edits, Ø0.58 lands on motion vias 27 and 35 (Ø0.30 drills unchanged), and bottom pour relief around the 12 USB locators. D5 trace paths, component positions and module geometry are preserved.

Run `bun install --frozen-lockfile`, install `shapely==2.2.0 gerbonara==1.6.3` in Python, then run `bun run check:panel7` from the repository root. The check reads the delivered ZIP. The repository workflow does not run this dedicated check. Twelve shared-name warnings reflect isolated modules. Three USB orientation warnings use the panel perimeter instead of the depanelized connector edges. No routing errors remained.

Measured artwork minima in mm, with circular features approximated by polygons. Compare with [1 oz fabrication capabilities](https://jlcpcb.com/capabilities/Capabilities). The tightest track/via pair is on the bottom proximity board near (−17.1, −15.7). The via drill is another 0.15 mm inside its land.

| Pair | Gap |
|---|---:|
| Different-net SMT pads | 0.1996 |
| Pad to track / track to track | 0.1200 |
| Track to via land | 0.11997 |
| Via land to via land | 0.1565 |
| Pour to track / via | 0.1986 / 0.1975 |
| Plated land to track | 0.1322 |
| Routed profile to copper, top / back | 0.3054 / 0.3400 |
| NPTH to copper, top / back | 0.2024 / 0.2246 |

Check the narrow NPTH margin, 0.2 mm nominal shell side rings and fine mask webs in CAM. The 494 top paste flashes cover SMT only. Bottom paste is empty. Both silks clear mask openings. The physical audit checks 521 ports including the USBLC6 internal pairs. USB A6/B6 reach [CH341T](https://extra.onetransistor.eu/download/datasheet/CH341_EN.pdf#page=3) pin 7 and A7/B7 reach pin 8. CC1 and CC2 have separate 5.1 kΩ pull-downs. Data routing is branched with 2–6 via transitions per net. On the color board total routed copper length is 19.03 mm D+ and 27.44 mm D− including branches. These totals do not measure end-to-end skew. Impedance, return paths and USB signal quality require hardware validation.

## First articles

Check for supply shorts before applying current-limited power. Verify 3.3 V, enumeration in both plug orientations, sustained transfers and each sensor at its listed address. Confirm known acceleration, magnetic field, color, proximity, low-current load and shaft rotation responses. Check connector retention and mounting hardware clearance.

Point the VCNL4040 toward the object or floor. Poll its proximity register over I²C and calibrate the threshold at the intended mounting height. Start with the 50 mA emitter setting and check the 3.3 V rail during pulses. The sensor samples a single spot.

Center a diametrically magnetized rotor magnet over the AS5600. The cross on the back marks its axis, 2.95 mm from the edge opposite USB.

Hand-solder wires to the three 0.8 mm holes on the INA260 board. With USB down and components facing up, IN is at the upper left of the chip, OUT at the upper right and GND below IN. Labels are on the back. The board has no validated load rating. Never connect mains.

Verify USB enumeration and sensor readings on first articles before volume production.
