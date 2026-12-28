# USB-C PD resetter V3D R4

**36 × 30 mm · 3 USB-C receptacles · 20 V, 5 A SPR design target · bench prototype**

V3D opens CC, USB 2.0 data and VBUS so a host can power-cycle a USB-powered device and force fresh negotiation. The charger and sink negotiate directly. The CH552T runs from the separate control port, so it stays online during a reset. All 50 components mount directly on a single four-layer PCB.

[Board TSX](../resetter-v3.circuit.tsx) · [Components](components.tsx) · [Schematic](../output/resetter-v3.schematic.svg) · [PCB](../output/resetter-v3.pcb.svg) · [Volume BOM](../output/resetter-v3-bom.csv) · [Small-run BOM](../output/resetter-v3-small-bom.csv) · [Volume CPL](../output/resetter-v3-jlc-cpl.csv) · [Small-run CPL](../output/resetter-v3-small-jlc-cpl.csv) · [Stock check](supplier-prices.csv) · [Firmware](../firmware/resetter-v3) · [Cost estimates](cost.md)

<img src="../output/resetter-v3.assembly.png" width="640" alt="Top view of V3D with control at the top, load on the left and source on the right">

*Assembly illustration generated from the TSX placements. Mechanical fit, 5 A operation and USB-PD interoperability have not been verified on hardware.*

**Keep the existing [compact resetter](https://github.com/tscircuit/basic-usbc-devices/blob/d25249655fd62f5e207a49c7e250c436730d4c61/new-devices/compact-resetter.circuit.tsx#L443-L540) at 5 V.** It uses separate CC terminations and a [TPS22918 with a 5.5 V operating limit](https://www.ti.com/product/TPS22918). Forcing a higher voltage risks permanent damage and an uncontrolled output. V3D has a different power path and firmware.

## Bench limits

| Top mark | Connect |
|---|---|
| SOURCE · J1 · right | Fixed-role USB-PD source with fixed SPR profiles up to 20 V. |
| LOAD · J2 · left | Fixed-role, bus-powered sink with Rd present when unpowered. |
| CTRL · J3 · top | A 5 V USB data cable to the host. J3 has its own pair of 5.1 kΩ Rd resistors, ESD protection and 4.5 V regulator. All ports share ground. |

**Use two short, independently verified passive 5 A e-marked cables.** The charger can discover its own cable. This fixture cannot establish the second cable's ampacity. The orientation scan selects one CC contact on each side, leaving both VCONN contacts local. Never infer the load cable's current rating from successful negotiation. See [USB-IF cable requirements](https://www.usb.org/sites/default/files/USB%20Type-C%20Spec%20R2.0%20-%20August%202019_0.pdf).

This two-cable fixture has no USB-IF qualification. It cannot block Extended Power Range messages. Restrict **both** partners to fixed SPR profiles. Exclude active cables, EPR, PPS, role swaps, backfeeding loads, externally driven VBUS, SuperSpeed and alternate modes. The signal switches cannot withstand a 20 V short to CC or data. Keep CTRL connected throughout a test.

## Reset sequence

1. Disconnect both data wires and the selected CC path with U2, then disable U1. The pull-up on SW_OFF and pull-downs on POWER_EN and BLEED establish the unpowered command state during MCU reset.
2. After 15 ms, Q2 enables the 680 Ω bleeder. Before restart require **both** measured rails at or below 0.55 V for 50 ms. Fault if they stay live for 3 s. Count the requested dwell after confirmation, with a minimum of 100 ms.
3. Release the bleeder. U7 selects CC1 then CC2 at both ports. In probe mode U2 connects each selected CC to its own 22 kΩ / 22 kΩ divider. P1.6 biases the load-side sample through R30, 22 kΩ. A 5.1 kΩ Rd gives about 0.77 V at the contact with the 4.5 V rail. Require exactly one plausible Rp and one Rd and reconfirm the selected pair. Ambiguous results leave the path off.
4. Float P1.6, isolate the test networks and recheck the rails for 10 ms. Switch U2 to the through position. **CC and D+/D− reconnect together, ahead of VBUS.** Check for phantom power during bring-up. This creates an electrical detach and reattach, without sending a PD Hard Reset message.
5. Require a fresh 4.0–5.7 V input for at least 3 ms after the attach guard, with output below 0.65 V. Enable U1 and check PG plus independent input/output measurements before reporting RUN. A fault opens the path and requires a new command.

[TMUX1072](https://www.ti.com/lit/ds/symlink/tmux1072.pdf) handles the two independent plug orientations. [TMUX1574](https://www.ti.com/lit/ds/symlink/tmux1574.pdf) combines CC test selection and data switching. Its powered-off signal protection is limited to 3.6 V. Verify isolation through U7 and unpowered CTRL behavior before operating at higher power.

## Host control

The [CH552T sketch](../firmware/resetter-v3/resetter.ino) boots **off**. Open CTRL as USB CDC with DTR set. Send newline-terminated ASCII. The LEDs indicate fault (red), waiting (both), RUN (green) and OFF (dark).

| Command | Effect |
|---|---|
| `on` | Start a fresh attach sequence unless already running. |
| `off` | Cancel pending restart and discharge the load while CTRL is powered. |
| `cycle 1` or `reset 1` | Request a one-second dwell. Accept 0.01–60 seconds with up to three decimals. Default one second. |
| `status` or `detail` | Read commanded power and nominal voltages. Detail adds state, fault, CC link, PG, bleeder and orientation. |
| `led auto`, `led on`, `led off` | Select state indication, green or dark. |
| `id` | Return `DEVICE tscircuit resetter 3.3.0`. |

Build with [CH55xDuino](https://github.com/DeqingSun/ch55xduino) 0.0.26 and Arduino CLI using `sh firmware/resetter-v3/build.sh`. The [HEX](../firmware/resetter-v3/pd-resetter-v3d-ch552t.hex) uses the internal 12 MHz clock, USB CDC and P3.6 boot entry. With J1 and J2 unplugged, hold BOOT while inserting CTRL to enter the WCH bootloader, then release BOOT and use a compatible CH552 programmer. Check the part's boot configuration first. [CH552 datasheet](https://cdn-learn.adafruit.com/assets/assets/000/129/847/original/CH552DS1.PDF?1715004485=)

## Assembly choice

Use the [small-run BOM](../output/resetter-v3-small-bom.csv) for 5 assemblies and the [volume BOM](../output/resetter-v3-bom.csv) for 50 or 100 at the [estimated Standard rates](cost.md). They share one layout and firmware. Only Q2 differs. All three sockets are the 24 V, 5 A GT-USB-7010C.

**Pair the R4 Gerbers and BOM with the matching [volume CPL](../output/resetter-v3-jlc-cpl.csv) or [small-run CPL](../output/resetter-v3-small-jlc-cpl.csv).** The top silk reads V3D R4. The [native CPL](../output/resetter-v3-cpl.csv) uses TSX coordinates. The JLCPCB files compensate for the offset between each TSX connector body center and the supplier footprint origin. This moves the placement reference inward 1.2975 mm for C2843967. The board artwork stays fixed. Verify the contact rows, molded positioning pegs and all four shell slots on each connector. The JLCPCB export changes the angles for D1, U2, U3, U5, U6, U7 and Q2 to match the library. Inspect the vendor's placement preview before release.

**R4 powers the CH552T in 5 V mode. Do not build R3 or R2.** The [CH552 manual](https://cdn.hackaday.io/files/1696717259204064/CH552%20Datasheet_C111367.zh-CN.en.pdf) (6.5 and 6.6) requires 5 V supply mode for writing the program memory, and R3 tied both VCC and V33 to 3.3 V. U5 is now a [TLV70245](https://www.ti.com/lit/ds/symlink/tlv702.pdf) that gives VCC 4.5 V, inside the 3.7 V to 5.5 V range of that mode. V33 is only the chip's own 3.3 V output, with C15 and the BOOT button on it. Never connect V33 to VCC. The ADC reference is VCC, so the dividers changed to R2/R4 27 kΩ, R3/R5 4.7 kΩ and R27 47 kΩ. The ADC counts stay within 1% and the same HEX works. **Before building more than one, write the firmware, read it back and cold boot a real board.**

**R3 fixed the regulator pins of R2.** R2 had U5 pins 2 and 3 swapped, with 5 V on VOUT and the 3.3 V rail on VIN. The [XC6206 datasheet](https://product.torexsemi.com/system/files/series/xc6206.pdf#page=3) gives SOT-23 pin 1 VSS, pin 2 VOUT and pin 3 VIN. C9 is the output capacitor and C10 the input capacitor. On the first article, measure 4.5 V on TP6 and 3.3 V on C15 before testing PD switching.

R2 replaced the unavailable input suppressor with [ElecSuper ESTVS2200DRVR, C42400188](https://jlcpcb.com/partdetail/ElecSuper-ESTVS2200DRVR/C42400188). Both BOMs require D1. The revised lands follow [ElecSuper rev 1.1, pp. 2, 7–8](https://datasheet.lcsc.com/datasheet/pdf/67d17f513677eb5b8ac1f0871ecbdb05.pdf). The pitch is 0.65 mm, row centers are 2.10 mm apart, each terminal land is 0.30 × 0.35 mm, and the center land is 1.10 × 1.65 mm. Looking at the board with CTRL at the top, pin 1 sits at the upper left. Pads 1–3 and exposed pad 7 go to ground. Pads 4–6 face SOURCE and connect to VBUS_IN. Confirm the dot, row orientation, center paste and solder joints on the first article.

## Power path and layout

- Use **1.6 mm FR4**, the four-layer thickness JLCPCB assembles as Economic with HASL or ENIG. J1, J2 and J3 are the [GT-USB-7010C](https://www.lcsc.com/datasheet/C2843967.pdf). It has the ratings of the earlier GT-USB-7010AN (24 V, 5 A on VBUS, 1.25 A on VCONN, 10,000 cycles) and the same contacts and shell positions. Its shell legs are 1.40 mm long (4.66 mm overall less the 3.26 mm body). The GT-USB-7010AN drawing asks for a 0.80 mm board and its legs are 0.90 mm. **At 1.6 mm the legs end about 0.2 mm inside the board**, so inspect the solder on all four from the back. The shell legs get solder paste, printed past the pad for more solder ([leg-paste.ts](../leg-paste.ts)). JLCPCB must confirm the fill, or solder the legs from the back. Four M2 holes sit on a 30 × 20 mm grid. Inspect the plated slots, locating holes, shell soldering and edge position.
- L2 is the ground reference. L3 has separate control, input and output regions. The bottom adds input and output copper. All 138 vias use 0.30 mm drills and 0.60 mm pads. The [DC sheet model](../output/resetter-v3-resistance.json) estimates 9.60–9.65 mΩ for the copper loop with 35 µm outer copper, 17.5 µm inner copper and 20 µm barrel plating at 20 °C. At 5 A that is about 48 mV and 0.24 W, excluding contacts, solder and U1.
- [TPS259474L](https://www.ti.com/lit/ds/symlink/tps25947.pdf) is a reverse-blocking, latching circuit breaker with a 23 V input operating limit and 28 V absolute maximum. R9/R10 set nominal OVLO at 22.08 V. At 5 V input the OVLO pin is at 0.27 V, below the 0.5 V to 1.5 V recommended range. TI measures its whole electrical table with OVLO at 0 V and lists the pin as an active-low enable, so a low pin is a tested state. No plain divider can give 0.5 V at 5 V and still trip near 22 V. **Start-up at 5 V must still be measured on the first board.** Run `python3 resetter-v3/efuse_margins.py` for the margins. R11 sets a nominal 5.95 A trip, **above the 5 A operating target**. ITIMER is open. PGTH follows enable, so firmware also checks VOUT. At 5 A the switch alone dissipates approximately 0.71 W at 28.2 mΩ and 1.13 W at 45 mΩ. Validate heat spreading on the actual stack. The four L-shaped corner lands use slightly wider vertical legs than TI's example. Review paste and mask webs against RPW0010A.
- C5 is 2.2 nF, 50 V. Equation 4 in the U1 datasheet gives about 0.91 V/ms nominal startup slew. Check the ramp at cold start and under load within the 80 ms firmware window. D3 clamps negative load excursions.
- D1 has a 22 V stand-off. [ElecSuper table 3](https://datasheet.lcsc.com/datasheet/pdf/67d17f513677eb5b8ac1f0871ecbdb05.pdf) gives maximum clamps of 26.6 V at 10 A and 27.5 V at 20 A for an 8/20 µs pulse at 25 °C. The 40 A limit reaches 28 V and the 70 A limit reaches 28.6 V. These test points cannot guarantee U1 stays under 28 V during a cable transient. The 5 A load current is distinct from peak surge current.
- [The cable model](../output/resetter-v3-transients.json) interrupts 5 A in 100 ns with a 21 V source and 50 mΩ lead resistance. It omits the TVS. At 4 µH it reaches 26.31 V with 3.3 µF effective input capacitance and 30.80 V at 1 µF. Use 3.3 µF combined at bias and temperature as a prototype screening threshold for C6/C7 (4.4 µF nominal). [TI equation 24](https://www.ti.com/lit/ds/symlink/tps25947.pdf) gives about 26.5 V at that threshold without damping. Measure effective capacitance and scope U1 directly during attach, disconnect and faults before raising current. Require margin below the absolute limits over cable, load, temperature and tolerance variations.
- R2/R3 and R4/R5 divide 20 V to about 2.97 V. The nominal 8-bit scale is 119 mV per VBUS count. Validate ADC reference, leakage and noise at the restart and CC thresholds. R13 initially dissipates 0.59 W at 20 V. The modeled 100 µF load takes 0.24 s to reach 0.55 V, 1 mF takes 2.37 s and 2.2 mF exceeds the 3 s timeout.
- R6 and R7 now share the 22 kΩ part. Check switch disable and PG levels with CTRL ramping and with leakage at temperature. C27 and C28 share the 2.2 nF part with C5. A 22 kΩ nominal source resistance gives a 48 µs time constant on each sense input. The orientation scan waits 4 ms before sampling. Verify actual waveforms and ADC thresholds.
- U6 is an [ElecSuper USBLC6-4SC6Y-ES](https://datasheet.lcsc.com/datasheet/pdf/d2e9e41fe31a50f1c45efe2d8f5c718e.pdf). Pads 1/6 share D− and 3/4 share D+ on CTRL. Each line sees two channels, about 1.2 pF typical in total. Verify enumeration, ESD behavior and eye margin. The [Fosan AO3400](https://datasheet.lcsc.com/datasheet/pdf/6ac6b246833b181013e1104fbc35a098.pdf) on Q2 only switches the bleeder. The discharge model uses 51 mΩ at 2.5 V gate drive.

## Reproduce

```sh
bun install --frozen-lockfile
python3 -m pip install -r requirements-routing.txt
bun run build:resetter-v3
bun run check:resetter-v3
python3 resetter-v3/stock.py --live
python3 resetter-v3/quote.py 100
python3 resetter-v3/quote.py 5 --small-run
```

The build uses [TSX footprints](patterns.tsx), [fixed routing](routing.ts) and a [local router](router.ts). Reroute when changing placement. The [checks](verify.py) reconstruct copper, verify pin assignments and match GPIO definitions. The [report](../output/resetter-v3.checks.json) retains the custom sheet-size warning and a warning about D1, a passive shunt with no supply pin. The firmware tests cover the state machine, 10,000 simulated cycles and the sketch with simulated USB, ADC and GPIO.

The build reads a reviewed [JLCPCB pin-1 snapshot](supplier-pin1.json) and uses the shared pick-and-place converter for both BOMs. Each fitted part in the volume Circuit JSON carries the unrotated footprint location and its JLCPCB counterpart. To refresh the snapshot from EasyEDA, run `bun resetter-v3/refresh-pin1.ts`, inspect the diff and repeat the build and checks. To replay saved API responses, pass the directory containing `easy-Cxxxx.json` files as the first argument.

For the USB-C connectors, pin 1 follows the A1/B12 contact. D3 and D4 use pin 1 for the anode and D5 uses it for the cathode. All three cathodes face LOAD. Keep using the board-specific JLCPCB CPLs for the USB-C origin corrections.

With Gerbonara 1.6.3 installed, run `python3 resetter-v3/verify_plots.py` to compare [Gerbers](../output/resetter-v3-gerbers) with Circuit JSON and check ink spacing, slots and drills. With ngspice, run `python3 resetter-v3/transients.py` to repeat the component models.

## Bring-up plan

1. Confirm the connector pattern, component rotations, stackup, USB impedance, stencil, hand-soldered tabs and via plating with the fabricator. Check continuity and isolation before applying power.
2. Test CTRL alone, including boot, watchdog, programming, ADC calibration, output defaults and removal of control power. Probe TP1 input, TP2 output, TP3 ground, TP4 enable, TP5 PG and TP6 4.5 V.
3. Use a current-limited 5 V supply and instrumented dummy load. Scope CC, data and both rails. Exercise all four orientations, missing partners, stale contracts, backfeed, reset while scanning and USB enumeration.
4. Verify both cables separately, source-side marker discovery, 5/9/15/20 V contracts and repeated detach and reattach with a PD analyzer. Increase current in steps only after measuring overshoot, undershoot, inrush and fault behavior.
5. At the target load, log voltage drop, source current and temperatures at U1, the connectors, copper, vias and bleeder to steady state. Repeat interruption over representative cable lengths and loads. Stop on any limit excursion.
