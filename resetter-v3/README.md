# USB-C PD resetter V3C

**Bench prototype · 46 × 46 mm · three USB-C receptacles · 20 V, 5 A SPR design target**

A host can disconnect a USB-powered device, wait for its supply to fall and start a new USB-PD negotiation. All 80 parts mount directly on one PCB. J3 powers the RP2040, so a cycle on J1 and J2 leaves the controller running. The previous [compact resetter](https://github.com/tscircuit/basic-usbc-devices/blob/d25249655fd62f5e207a49c7e250c436730d4c61/new-devices/compact-resetter.circuit.tsx#L443-L540) has separate CC terminations and a [5.5 V maximum operating input switch](https://www.ti.com/product/TPS22918). Keep that board at 5 V. Its firmware and pinout differ from V3C.

**Hardware qualification is pending.** Do not put this prototype into service at 100 W based on the CAD checks. Start with the [bring-up plan](#bring-up-plan). Restrict both power partners to fixed Standard Power Range profiles up to 20 V. A transparent CC path cannot reject an Extended Power Range contract.

[Native board TSX](../resetter-v3.circuit.tsx) · [Components and nets](components.tsx) · [Schematic](../output/resetter-v3.schematic.svg) · [PCB](../output/resetter-v3.pcb.svg) · [BOM](../output/resetter-v3-bom.csv) · [Placements](../output/resetter-v3-cpl.csv) · [Firmware](../firmware/resetter-v3)

<img src="../output/resetter-v3.assembly.png" width="600" alt="Assembly illustration with control at the top, load at the left and source at the right">

*Illustrative assembly drawing generated from footprint origins, body envelopes and port rotations.*

## Bench connections

| Top-side marking | Connection |
|---|---|
| SOURCE · J1 · right | Fixed-role SPR charger or bench source. Use a short, independently verified passive 5 A e-marked C-to-C cable. |
| LOAD · J2 · left | Fixed sink with Rd present while unpowered. Use a second short, independently verified passive 5 A e-marked cable. |
| USB CTRL · J3 · top | 5 V USB data link to the host. This port has its own 5.1 kΩ terminations, ESD protection and 3.3 V regulator. Grounds and shields are common to all three ports. |

**Both cables matter.** The source can discover the marker of its own cable. V3C passes one selected CC conductor and leaves the two local VCONN contacts separate. The source cannot rely on that discovery to establish the second cable's current rating. The orientation scan cannot measure either cable's rating. Verify each separately with a cable reader, keep the pair captive to the bench and turn the board off before changing either cable. See [USB Type-C specification §3.1.1 and §4.5](https://www.usb.org/sites/default/files/USB%20Type-C%20Spec%20R2.0%20-%20August%202019.pdf?pubDate=20260119#page=37).

This is a two-cable test fixture with a shared ground. USB-IF compliance has not been established. Exclude active cables, power-role swaps, externally driven VBUS, PPS, EPR, SuperSpeed and alternate modes. The sink and source negotiate the actual contract. A 100 W contract includes the board's own small draw and line losses. The fixture has no policy engine, wattmeter or enforcement of the negotiated current. A separately powered device can stay on during a cycle.

## What a cycle does

1. Disable D+ and D− through U2, drop the CC relay and disable U1. The low-side transistor Q1 switches only the relay coil. U1 carries VBUS.
2. After 15 ms, enable the load-side 340 Ω bleeder. Require both measured rails at or below 0.55 V for 50 ms. Trip after 3 s if either rail stays live. Count the requested dwell from the confirmed low state. The minimum is 100 ms.
3. Turn off the bleeder. With K1 released, U7 selects CC1 then CC2 independently at both ports. R30 biases only the sink test path from GP2 through 36 kΩ. A 5.1 kΩ Rd should give about 0.40 V. The two 100 kΩ / 100 kΩ dividers connect to ADC2 and ADC3. Sample each orientation for 4 ms, require exactly one plausible Rp and one plausible Rd and then reconfirm the selected pair. An ambiguous reading leaves the board off.
4. Release GP2 to high impedance. Recheck both rails for 10 ms. Energize K1 so its normally open contacts join the selected source and sink CC pins through the short CC_JOIN trace. Both test networks drop out. This is a physical detach and reattach. No PD Hard Reset packet is sent.
5. Require a fresh default-voltage input (4.0–5.7 V for at least 3 ms after the relay delay) with output below 0.65 V before enabling U1. Wait for supply-good and rail agreement, then reconnect USB 2.0 data. The partners negotiate directly. Faults open the link. Losing J3 removes active discharge, so verify residual voltage before handling the fixture.

The [TMUX1072 DGS](https://www.ti.com/lit/ds/symlink/tmux1072.pdf#page=3) selects the active CC wire at each end. It never carries VBUS or powers a cable marker. Its overvoltage protection does not cover a 20 V short onto CC. Use undamaged connectors. The [Omron relay](https://omronfs.omron.com/en_US/ecb/products/pdf/en-g6k.pdf#page=6) isolates the test circuits while linked. [U2](https://www.ti.com/lit/ds/symlink/ts3usb221a.pdf) also disconnects the data pair to reduce parasitic powering through USB signals.

## Host control

The [native RP2040 firmware](../firmware/resetter-v3/main.c) boots **off**. With power partners removed, hold BOOT, tap RESET and release BOOT to load the [V3C UF2](../firmware/resetter-v3/pd-resetter-v3c-rp2040.uf2) on the RP2040 boot drive. Use newline-terminated commands over the J3 USB serial interface. Power commands are asynchronous. Poll `detail` for completion.

| Command | Result |
|---|---|
| `on` | Start the discharge, orientation and fresh attach sequence. |
| `off` | Cancel a pending restart and discharge the load while J3 remains powered. |
| `cycle 1` or `reset 1` | Request a one-second dwell. Accepted arguments are 0.01–60 seconds, clamped to a 0.1 s minimum. |
| `status` / `detail` | Read commanded power and measured input/output voltages. Details add state, fault, CC link, supply-good, bleeder and selected contacts. |
| `led auto` / `led on` / `led off` | Automatic fault, run and wait LEDs, forced green or dark. |
| `id` | Report `DEVICE tscircuit resetter 3.2.0`. |

## Power path review

- [GCT USB4105-30-A](https://gct.co/files/drawings/usb4105.pdf) is rated for 5 A collectively across VBUS pins. Each port uses both combined VBUS lands and both ground lands. Four M2 clearance holes sit on a 40 mm square. Support both cable loads mechanically.
- [TPS259482L](https://www.ti.com/lit/ds/symlink/tps25948.pdf#page=7) has a 23 V operating ceiling and a 28 V input absolute maximum. R9/R10 set approximately 22.1 V OVLO. R11 sets about 6 A nominal fault limiting to leave headroom for 5 A operation. ITIMER is open. RCBCTRL is grounded for downward transitions. Reverse current is possible while enabled. Supply-good alone does not prove that the output is powered.
- C5 sets the nominal startup slew near 3.3 V/ms. D1 clamps the input, and D3 provides the output a negative transient path. R2/R3 and R4/R5 divide 20 V to about 2.14 V. Compare both ADCs with calibrated equipment, particularly near the restart threshold. Each 680 Ω discharge resistor initially dissipates about 0.59 W at 20 V.
- The [sheet model](../output/resetter-v3-resistance.json) estimates 7.21–7.29 mΩ for the copper loop with 35 µm copper on all four layers, 20 µm via plating and a 20 °C board. Using TI's 12.2 mΩ typical switch resistance as an estimate gives roughly 97 mV drop and 0.49 W at 5 A before cables and contacts. This omits temperature feedback and connector losses. Use the actual stackup and measured on-resistance for sign-off.
- The [ngspice sensitivity sweep](../output/resetter-v3-transients.json) gives about 125 ms to discharge a 100 µF load plus C8 from 20 V to 0.55 V. An intentionally **unclamped** 21 V source, 4 µH lead, 1 µF effective input capacitor and 100 ns removal of 5 A give 30.8 V at the switch input. This exceeds its absolute maximum. That case excludes D1, the source regulator, switch silicon and layout parasitics. Measure both positive and negative excursions with the real cables before increasing power.

## Reproduce

Use the repository's Bun lockfile and Python routing requirements. Run these commands from the repository root.

```sh
bun install --frozen-lockfile
python3 -m pip install -r requirements-routing.txt
bun run build:resetter-v3
bun run check:resetter-v3
bun run check
bun run test
```

The build uses [native TSX land patterns](patterns.tsx), explicit [route coordinates](routing.ts) and a [local router](router.ts). Reroute affected copper when changing placement. The [geometric check](verify.py) reconstructs the four layers, derives every pad net from the exported source connections and checks continuity, clearance and control pin assignments. The [check report](../output/resetter-v3.checks.json) retains the large-sheet warning and passive-device warnings for the switched relay return and shunt TVS. The independent checks repeat the two device warnings.

For optional checks, install Gerbonara 1.6.3 and run `python3 resetter-v3/verify_plots.py`. This compares exported copper with Circuit JSON, checks mask-to-ink spacing and counts plated slots and drills. Run `python3 resetter-v3/transients.py` with ngspice installed to reproduce the transient sweep.

To build the UF2 from source, set `PICO_SDK_PATH` to the Raspberry Pi Pico SDK with TinyUSB initialized. The reference build used SDK 2.3.1, CMake, Ninja and Arm GNU tools.

```sh
cmake -S firmware/resetter-v3 -B dist/firmware-v3 -GNinja -DCMAKE_BUILD_TYPE=Release
cmake --build dist/firmware-v3
```

## Bring-up plan

1. Review the [prototype plots](../output/resetter-v3-gerbers), actual stackup, USB differential impedance, solder-mask dams and the assembly house's rotation conventions. The CPL uses the board center and footprint origins. The drilled shell tabs require through-hole soldering. Probe pads are bare copper. Verify the 0.20 mm drills, 0.12 mm spacing, TVS grounding, exposed pads and fine-pitch stencil before ordering. The BOM specifies MPNs. Supplier stock and assembly availability remain unverified.
2. Inspect continuity and isolation unpowered. Check K1 3–2 and 6–7 at rest, then 3–4 and 6–5 when energized. With only J3 attached, check 3.3 V, 1.1 V, boot, USB serial, ADC offsets, and default-off behavior. Verify fail-off on reset and on control loss.
3. Use a current-limited 5 V source and instrumented dummy sink. Scope both CC ends and VBUS. Exercise all four plug combinations, missing Rd, missing source, reversed ports, sustained input, load backfeed and cable removal during a cycle. Verify that no stale higher voltage reaches the load on reattach. Check USB full speed first. High-speed eye quality remains unverified.
4. With two prequalified cables and a PD analyzer, verify source-side cable discovery, fixed 5/9/15/20 V contracts and fresh negotiations after every cycle. Increase current gradually within each contract. Measure U1 input, output and ground transients at the pins with a short-loop probe. Stop if protection margins are insufficient. Check TVS energy, output undershoot and discharge timing.
5. At the 5 A target, log voltage drop, source current, connector, via, switch and bleeder temperatures to steady state. Repeat loaded interruption across cable lengths and elevated ambient. Confirm fault response and safe recovery before releasing any operating rating.
