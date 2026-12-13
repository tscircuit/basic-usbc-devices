# USB-C relay

<img src="../../output/relay.3d.png" width="460" alt="USB-C relay with a three-position screw terminal opposite the USB port">

[PCB](../../output/relay.pcb.svg) · [Schematic](../../output/relay.schematic.svg) · [Circuit source](../../relay.circuit.tsx) · [Gerbers and drills](../../output/relay-gerbers) · [BOM](../../output/relay-bom.csv) · [Placements](../../output/relay-cpl.csv)

## Connection

The target is one externally powered **resistive load up to 24 V DC and 1 A**. USB-C supplies 5 V to the electronics and coil. The dry contacts share no copper with USB power or ground. The board supplies no load voltage and does not negotiate USB PD. Keep mains, inductive loads, motors and high-inrush loads off this board. D2 protects the onboard coil driver only.

Look down at the components with USB-C nearest you. Wire J2 with both supplies disconnected.

| Position | Terminal | Coil released or USB unplugged | Coil energized |
|---|---|---|---|
| Left | NC, J2.3 | Connected to COM | Open |
| Center | COM, J2.2 | Connected to NC | Connected to NO |
| Right | NO, J2.1 | Open | Connected to COM |

For a normally off load, connect the external supply positive to COM, NO to the load, and the other side of the load to the external supply negative. Leave NC unused. **Off releases the coil and closes NC.** A USB acknowledgement reports command acceptance only. The board has no contact feedback.

## Firmware and host

With the external circuit disconnected, bridge the two round top pads between U1 and D1 as you plug in USB-C. Remove the bridge before flashing. R4 pulls D+ up through 10 kΩ during boot. Do not ground D+. Use the WCH bootloader and the supplied [native CH552E image](../../firmware/build-relay/relay.ino.hex). From the repository root run

```sh
wchisp flash firmware/build-relay/relay.ino.hex
python3 -m pip install pyserial
python3 host/relay.py PORT pulse --ms 250
python3 host/relay.py PORT on
python3 host/relay.py PORT off
python3 host/status_led.py relay PORT on
```

Replace PORT with this board's CDC serial port. The firmware shares the family's CH55xDuino development USB identity. On persists after the program closes, until another relay command, reset, loss of configuration, USB suspend or loss of power. Resume starts released. The MCU times pulses of 20–60000 ms. Mechanical pickup, dropout and bounce affect the actual closed interval. The red LED is controlled independently.

The [frame format](../../firmware/USB-OUTPUTS.md#protocol) uses opcode `30` hex with one byte (0 off, 1 on), `31` hex with a little-endian unsigned 16-bit pulse duration, and `20` hex with one LED byte (0 off, 1 on). Send one command at a time and read its reply before the next. A lost acknowledgement leaves the contact state uncertain. The host does not automatically replay a pulse.

Rebuild with `firmware/build-relay.sh` after installing CH55xDuino 0.0.26 for Arduino CLI. It stages the shared frame parser and the buzzer's bundled CDC example by Deqing Sun, selects 24 MHz and 148 bytes of user USB RAM, and enables the relay-specific USB event hooks. Only the physical boot pads enable programming on this build.

## Hardware and assembly

- The two-layer, 1.6 mm board measures 24 × 30 mm with four M2 clearance holes on a 19 × 25 mm pattern. It is independent of the manufacturing panels.
- K1 is [Hongfa HFD23/005-1ZS](https://datasheet.lcsc.com/datasheet/pdf/6b0794655835896624f10963f8263415.pdf?productCode=C399483), a 5 V, 167 Ω nominal coil with Form C contacts rated 1 A at 30 V DC resistive. The board limit is 24 V DC. Hongfa draws the underside. On the component side the left pad nearest J2 is NO (K1.1), the one nearest USB is NC (K1.6), and K1.3 and K1.4 are tied together for COM. The CAD model uses the nominal package envelope and illustrative markings.
- J2 is the [KF350-3.5-3P](https://datasheet.lcsc.com/datasheet/pdf/ccb82b2c509eee845ba86da34686681d.pdf?productCode=C474893). Wire entry faces the edge opposite USB-C. K1 and J2 have 1.05 mm drills. Load traces are 0.8 mm wide on top without vias. The USB ground pour stops before the relay.
- USB-C has two 5.1 kΩ CC pull-downs. D+ and D− route through the [UMW USBLC6-2SC6](https://datasheet.lcsc.com/datasheet/pdf/cb339b3dae40ca0f3986b4e9f6690755.pdf?productCode=C2687116) on top. D1 joins pins 1–6 and 3–4 internally, so each data path has two separate sections on an unpopulated board.
- [CH552E](https://datasheet.lcsc.com/datasheet/pdf/f30f383a4389a66627fc413559920cd0.pdf?productCode=C967938) P1.4 drives an AO3400A through 220 Ω. A 2 kΩ gate pull-down holds it low during reset. A 1N4148WS clamps the coil. Coil current is about 30 mA nominal and 35 mA at 5.25 V with a −10% resistance tolerance at room temperature. The USB configuration requests 100 mA. Measure operating and suspend current on first articles.

## Reproduction and sourcing

```sh
bun install --frozen-lockfile
bun run build:relay
bun render-3d.ts relay
python3 verify-relay.py
python3 verify-module-copper.py relay
bun run test
```

The [JLCPCB inventory snapshot](stock.json) covers all 18 placements across 15 distinct codes. `python3 verify-relay.py --refresh` queries each JLCPCB listing, checks the code, MPN, package and assembly eligibility, and requires enough orderable stock for five boards including the listed loss and minimum patch allowances. CI uses the saved data. Use the dated JLCPCB records to reconcile generic tscircuit availability warnings. Inventory is neither reserved nor guaranteed at order time.

K1 and J2 need through-hole wave soldering. The remaining 16 placements use SMT assembly. TP1 and TP2 are exposed probes with no paste or BOM entries. Confirm orientation in the assembler preview, especially the J2 openings, relay coil pins, USB shell, MCU pin 1, LED and diode polarity.

No board has been fabricated or bench-tested for this revision. With the load disconnected, verify contact continuity in both states, USB operation in both cable orientations, startup, suspend and timed release. Then check current, voltage drop and temperature under a current-limited resistive load before relying on the design target.
