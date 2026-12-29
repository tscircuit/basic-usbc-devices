# Panel 7 C2 · First article

**Hold volume production until the assembler and hardware owner sign off.** Record the fabrication lot, assembly lot, operator, date, instrument IDs, USB host and results for every board. Quarantine failures.

## Fabrication and assembly

1. Verify SHA256SUMS before unpacking the inner fabrication ZIP. Submit only that inner archive to CAM. Use the separate BOM and CPL for top assembly. The coordinates are millimeters relative to panel center, with Y up, rotation counterclockwise viewed from above. Keep the same origin for every file.
2. Confirm the 148 × 93 mm two-layer FR-4 panel, 1.6 mm thickness, finished copper weight, stackup and USB differential impedance with the fabricator. Confirm the 0.115 mm minimum observed clearance, 0.15 mm routed traces, 0.30 mm via drill, 15 cutouts, 40 plated USB slots, 420 plated drills including slots, and 263 NPTH. Inspect all breakaways in CAM. Request an electrical test.
3. Confirm three exposed 1 mm fiducials with 2 mm mask openings. Review mask registration, tented vias, legend clearance and stencil release with the assembler. Start stencil review at 0.10 mm thickness. Ordinary apertures are 95% of land dimensions. The MLX90632 exposed pad has four windows totaling 66% coverage. No bottom assembly.
4. Confirm stock and pin 1 in the actual placement preview. With USB facing down, BMI270 and TMAG5273 pin 1 are upper left, INA260 and MAX31856 upper left, AS5600 and NAU7802 lower left. MLX90632 pin 1 is leftmost on the lower row. Inspect the optical aperture and exposed pad registration. Verify USB orientation and crystal rotation on all ten boards. Do not substitute parts without checking voltage, pin mapping and package.
5. Arrange customer-supplied TCS34725 placement at U503 **before printing paste**. Its six apertures are included. Hand-solder the 40 USB shield stakes after reflow. Fit AM312 after reflow on elevated leads with verified polarity and clearance. Leave nine J2 wire holes open until harness installation. Inspect solder joints, hidden pads, shorts and opens before applying power.

## Bench acceptance

- Depanel and smooth tabs first. Check USB shield attachment, mounting clearance, connector accessibility, VBUS and 3V3 resistance to ground and rail isolation. Power one board at a time from a protected, current-limited USB source. Verify the regulator output against its datasheet, current draw including startup, and component temperature. Stop for unexpected current or heat.
- Test both USB orientations, enumeration, reconnect and sustained I²C transactions. Record current and inrush before approving a 100 mA hub port. Inspect USB signaling on the actual stackup.
- Follow the board table in README.md for each expected address and configuration. Record raw and converted readings against calibrated references at multiple inputs. Include a warm-up and repeatability run. Establish application tolerances before accepting the lot.
- In particular, test MLX90632 thermal drift, BMI270 configuration loading, magnetic interference, PIR clearance, load-cell excitation, thermocouple polarity and cold-junction error. Verify the angle at quarter turns. Characterize the INA260 path separately with a fused, current-limited low-voltage fixture. Do not assign a load rating until copper, wiring and temperature rise are qualified. Never connect mains.
- Record discrepancies and re-test affected boards after rework. Approval requires signed CAM, assembly inspection and functional results. No bench measurements accompany this archive.
