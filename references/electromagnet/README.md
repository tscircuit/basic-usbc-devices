# USB-C electromagnet

<img src="../../output/electromagnet.3d.png" width="440" alt="KK-P20/15 electromagnet bolted to the board with its short leads soldered beside the USB-C controller">

[Interactive assembly](https://usb-c-electromagnet.seveibar.chatgpt.site/) · [tscircuit viewer](https://usb-c-electromagnet.seveibar.chatgpt.site/viewer.html) · [TSX](../../electromagnet.circuit.tsx) · [PCB](../../output/electromagnet.pcb.svg) · [Schematic](../../output/electromagnet.schematic.svg) · [Gerbers and drills](../../output/electromagnet-gerbers) · [Assembly BOM](../../output/electromagnet-bom.csv) · [Placements](../../output/electromagnet-cpl.csv)

A computer supplies power and commands over one USB-C data cable. Use a USB host that can grant **500 mA at 5 V**. The project's bus-powered hub has a 100 mA budget per port and cannot power this module. No external supply or USB Power Delivery is needed.

## Parts and cost

All 16 PCB placements use JLCPCB parts. On 22 December 2026 all 13 distinct codes were in stock and eligible for Economic and Standard assembly. The [price snapshot](parts.json) records JLCPCB listing URLs, orderable quantities, minimums and spares. The [interactive parts list](https://usb-c-electromagnet.seveibar.chatgpt.site/?view=parts) links each placement to its supplier.

| Item | USD per device |
|---|---:|
| Installed PCB components at first-tier JLCPCB prices | $0.9293 |
| [KAKCOM KK-P20/15](https://kakcom.en.made-in-china.com/product/RUerawzTYucC/China-High-Efficiency-Circular-DC-Electromagnet-for-Low-Power-Applications.html), 5 V option | $5.30 |
| [JLCMC EDLA-J2-M4-L8](https://jlcmc.com/product/s/E02/EDLA/hex-socket-screw-full-partial-thread-standard-type-din-912-gb-t-70-1) | $0.0111 |
| **Parts estimate** | **$6.24** |

Source the holding magnet separately. The JLCPCB catalog search found no verified match. Zhejiang Kaka Electric lists the KK-P20/15 at $5.30 each for 1–99 pieces, $5.00 for 100–999 and $4.50 for 1,000+ on 23 December 2026. The listing offers multiple voltages. Confirm the 5 V price, winding resistance, thread depth and freight before ordering. JLCMC sells the screw separately from PCB assembly.

**Coil selection.** Specify a plain two-wire 5 V DC holding magnet, 20 mm diameter × 15 mm high, with an M4 tapped base and at least **12.5 Ω cold resistance** at the lowest operating temperature. The supplier lists the size, mount and voltage options but omits the winding resistance. This minimum is a board requirement. Other KK-P20/15 windings may exceed the USB budget.

For five boards, each JLCPCB order quantity is the greater of the minimum patch quantity or five times the placement count plus the loss allowance. The resulting electronic parts cost is $5.94 total. With five magnets and screws the estimate is **$32.49** using unrounded prices. This excludes fabrication, assembly, setup, shipping and taxes. Prices and stock can change.

## Assemble

The BOM and placement file cover the 16 factory-installed components. Add these parts by hand.

| Quantity | Item |
|---|---|
| 1 | [KAKCOM KK-P20/15](https://kakcom.en.made-in-china.com/product/RUerawzTYucC/China-High-Efficiency-Circular-DC-Electromagnet-for-Low-Power-Applications.html) with the 5 V winding, subject to the resistance check above |
| 1 | M4 × 8 mm machine screw if the base allows 6.4 mm of thread engagement through the board. Use a shorter screw if needed. |

1. With USB disconnected, measure the loose coil across its two wires. Subtract meter lead resistance and reject coils below 12.5 Ω.
2. Seat the flat base over the printed circle with the leads pointing toward USB. Fasten from the back through the 4.5 mm clearance hole. Check thread engagement before tightening. Keep the pole face exposed and support the board independently.
3. Trim the leads with slack for the bend. With the USB connector nearest you, solder the positive lead to the **left +** hole and the return to the **right −** hole. The return goes to the MOSFET drain. Connecting it to ground would hold the coil on. Keep both leads insulated up to the pads.
4. Check that neither pad shorts to the case or ground, and verify that the SS14 stripe faces the positive supply (left pad of D2).

The two-layer board is 23 × 40 × 1.6 mm. Four 3.4 mm non-plated clearance holes take M3 screws on a 16.6 × 33.6 mm pattern. Use screw heads and supports up to 6 mm in diameter without oversized washers. Only the center fastener is M4. The magnet center is 6.35 mm above the board center, with a 10.2 mm radius keepout on both layers. The [CAD model](../../mechanical/electromagnet-model.ts) shows the nominal envelope and illustrative lead bends.

## Flash and control

Bridge TP1 and TP2 (the two round pads between D1 and U1) while plugging in USB. Remove the bridge before flashing. This pulls D+ high through 10 kΩ. Use the [electromagnet firmware](../../firmware/build-electromagnet/electromagnet.ino.hex) with the WCH bootloader. The relay image uses a different current budget and allows continuous operation.

```sh
wchisp flash firmware/build-electromagnet/electromagnet.ino.hex
python3 -m pip install pyserial
```

Reconnect normally. Replace PORT with the board's USB CDC serial port. The first command energizes the coil for two seconds. The second releases it early. The LED is independent of coil state.

```sh
python3 host/electromagnet.py PORT pulse --ms 2000
python3 host/electromagnet.py PORT off
python3 host/status_led.py electromagnet PORT on
```

The CH552E times the pulse even if the program closes or the host never reads the acknowledgement. It rejects new pulses while one is active. USB reset, suspend, loss of configuration or power releases the coil. Resume starts off. An acknowledgement reports command acceptance only. There is no current or position sensor.

The [CDC frame protocol](../../firmware/USB-OUTPUTS.md#protocol) uses opcode `0x40` with a two-byte little-endian duration. Zero releases immediately, and **20–10000 ms** energizes the coil. Send one frame at a time and wait for its reply. Status 4 indicates an invalid command or an active pulse. Avoid automatically retrying after a lost reply.

## Electrical design and validation

J1 has independent 5.1 kΩ CC pull-downs. U1 drives the AO3400A low-side switch from P1.4 through 220 Ω, with a 2 kΩ gate pull-down at reset. D2 is a [1 A SS14](https://jlcpcb.com/partdetail/C2480) flyback diode across the coil. At the 12.5 Ω limit the coil draws up to 400 mA at 5 V (2 W) or 420 mA at 5.25 V. That leaves 80 mA for the rest of the board at 5.25 V. Verify the complete board stays within 500 mA on a current-limited bench supply before connecting it to a computer. The firmware leaves the output off until the host configures USB and sends a valid pulse.

**Prototype, untested on hardware.** Start with short pulses over a bench surface. Check USB enumeration in both orientations, idle and energized current, supply droop, flyback voltage, reset and suspend behavior, release time and coil temperature. The command limit is not thermal protection. Let the coil cool between pulses and verify the duty cycle before repeated use. The vendor's holding-force figure assumes direct contact and does not specify a safe lifting load. Never suspend a hazardous load.

## Rebuild

Use the repository's Bun and Python dependencies, plus Arduino CLI with [CH55xDuino 0.0.26](../../firmware/README.md). The electromagnet target shares the relay's USB event handling and selects a separate command set and USB descriptor.

```sh
bun install --frozen-lockfile
bun run build:electromagnet
bun run tsci build output/electromagnet.circuit.json --site --assembly-svgs --schematic-svgs --pcb-svgs --glbs
bun render-3d.ts electromagnet
firmware/build-relay.sh electromagnet
bun verify-output-modules.ts
python3 verify-module-copper.py electromagnet
bun run test
```
