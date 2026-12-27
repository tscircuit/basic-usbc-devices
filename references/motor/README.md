# USB PD brushed DC motor driver

<img src="../../output/motor.3d.png" width="540" alt="Two USB-C sockets on the near edge, three indicators on the left and the motor screw terminal on the far edge">

[TSX](../../motor.circuit.tsx) · [Schematic](../../output/motor.schematic.svg) · [PCB](../../output/motor.pcb.svg) · [Assembly](../../output/motor.assembly.svg) · [BOM](../../output/motor-bom.csv) · [Placements](../../output/motor-cpl.csv) · [Gerbers and drills](../../output/motor-gerbers)

Drive one small two-wire brushed DC motor forward or in reverse for 20 ms to 10 s. The host selects one fixed USB PD voltage and a PWM duty cycle. The board only starts if the source offers that exact voltage at **1.25 A or more**. Some chargers omit 12 V. No boost converter or PPS support is needed.

**Unverified prototype.** The design target is 0.5 A running current and about 0.80 A current regulation. Measure startup, stall and braking behavior on a current-limited bench setup before use. Choose a motor that can start at that limit. Keep the shaft unloaded for first tests and guard moving parts.

## Connect and program

1. Leave PD and the motor disconnected. Bridge TP1 and TP2 beside BOOT while plugging the computer into **CTRL**. Remove the bridge, then flash the [motor HEX](../../firmware/build-motor/motor.ino.hex) with the WCH USB bootloader.
2. Unplug CTRL. With both ports unpowered, clamp the motor leads to **A** and **B** on J3. Use short wires. Neither motor lead goes to ground. Swapping the leads swaps the direction convention.
3. Reconnect CTRL using a data cable and connect the separate **PD** socket to a USB-C PD source. Both ports share ground. J1 VBUS only powers the controller and indicators. J2 VBUS feeds the bridge.
4. Replace PORT with the CTRL serial port. The example assumes a 5 V motor. Use a voltage the motor is rated for, even at low duty. PWM applies full supply voltage during each on interval.

```sh
wchisp flash firmware/build-motor/motor.ino.hex
python3 -m pip install pyserial
```

After reconnecting, try a short move. Wait for the shaft to stop before reversing.

```sh
python3 host/motor.py PORT run --volts 5 --duty 30 --ms 250
python3 host/motor.py PORT run --volts 5 --duty 30 --ms 250 --reverse
python3 host/motor.py PORT stop
```

The command returns after the controller accepts the move. Closing the serial port leaves the MCU timer running. A stop command, timeout, USB reset, suspend, deconfiguration, invalid contract, out-of-range rail or driver fault puts the bridge to sleep. The motor can coast. Power recovery does not restart it. Do not retry a lost acknowledgement automatically.

## Fault indicators

Read the LEDs with CTRL connected and enumerated. They are dark during USB suspend and when CTRL has no power.

| Mark | Color | What it means | What to do |
|---|---|---|---|
| PWR | Blue | PD rail absent or below about 3.9 V | Check the PD cable and source. |
| PDO | Yellow | Unsupported voltage or current, communication failure, lost contract or rail mismatch | Check the source's fixed output profiles and cable. Select a supported motor voltage. |
| DRV | Red | DRV8876 nFAULT asserted during wake or motion | Disconnect power. Check shorts, binding, supply droop and temperature. |

Yellow and red latch until stop, a fresh valid preparation attempt or a USB reset. Blue follows the measured rail. Multiple lights can be on after a disconnection. Current regulation alone does not report a stall. There is no encoder, stall detector or separate temperature sensor.

## Circuit and protocol

- J1 uses separate 5.1 kΩ CC resistors, USBLC6 protection, a 4.5 V regulator (TLV70245) and a CH552T in 5 V mode. Its manual requires that mode for writing the program memory, and its 24 MHz clock needs at least 4.0 V. V33 is only the chip's own 3.3 V output, with C4 and R3 on it. Never connect it to VCC. CTRL requests 100 mA. J2 routes both CC pins to the [Hynetek HUSB238_002DD](https://datasheet.lcsc.com/datasheet/pdf/72674abb911931466c12eb9f8308fbe2.pdf?productCode=C7471904). Grounded VSET and ISET select 5 V and 1.25 A at attachment. The host overrides the selection via I²C at 0x08. The switched outputs stay disabled during negotiation. VM can stay at the last negotiated voltage after stop.
- The MCU checks the source capability, PD response, attachment, negotiated voltage and current, and a separate 82 kΩ / 13 kΩ divider on P1.4. The ADC window is about ±8%. A fresh command is required after a failed or expired preparation.
- The [TI DRV8876PWPR](https://www.ti.com/lit/ds/symlink/drv8876.pdf) uses PH/EN mode. P3.1 sets direction, P1.5 supplies approximately 1 kHz PWM and P3.2 controls nSLEEP. R8 and R13 pull wake and enable low at reset. IMODE high selects fixed off-time regulation with latched overcurrent shutdown. The nominal trip point is 1.61 V / (2 kΩ × 1 mA/A) = 0.80 A. A short circuit can exceed that value transiently.
- VM has 1 µF at the PD sink, 4.7 µF plus 100 nF at the bridge and an SMBJ22A transient suppressor. The small input capacitance limits plug-in inrush. Test VM droop and regenerative overshoot with the actual motor and cable. Avoid high-inertia or externally driven loads. A USB charger may be unable to absorb returned energy.

Use the repository's [framed CDC transport](../../host/module_transport.py). Send one command at a time and wait for its acknowledgement.

| Opcode | Payload | Effect |
|---|---|---|
| 0x50 | Empty | Sleep immediately and clear latched indicators |
| 0x51 | Voltage byte, one of 5, 9, 12, 15, 20 | Request the exact PDO and wait for a verified rail. This step cannot start motion. |
| 0x52 | Same voltage, direction (0 or 1), PWM (1–255), duration in ms (little-endian uint16) | Start within 1.5 s of the preparation ACK. Overlapping runs are rejected. |

Status 0 means accepted, 2 bad CRC, 3 oversized frame, 4 invalid or busy, 5 absent power, 6 invalid contract or rail and 7 driver fault. Faults after a run ACK are indicated locally.

## Assembly and validation

The standalone 36 × 30 × 1.6 mm two-layer board has four 3.4 mm non-plated clearance holes for M3 screws on a 29.6 × 23.6 mm pattern. Use screw heads and supports up to 6 mm in diameter without oversized washers. With both USB sockets facing you, CTRL is on the left and PD is on the right. The sockets are 12.8 mm apart center to center. Use slim cable housings. J3 faces the upper edge. Inspect the 3.5 mm terminal entry direction, IC pin 1 marks, diode and LED polarity in the assembly preview. U3 uses ground vias beside its exposed pad to avoid solder loss through open vias.

The [JLCPCB snapshot](parts.json) covers 38 placements and 21 part numbers. J3 is wave soldered. The installed components total about **$2.81** at the recorded prices. Five boards require about $16.04 in components including listed minimums and attrition. Board fabrication, assembly fees, freight, taxes, motor and cables are extra. Recheck stock before ordering.

```sh
bun install --frozen-lockfile
bun run build:motor
bun render-3d.ts motor
bun verify-motor.ts
python3 verify-module-copper.py motor
firmware/build-motor.sh
bun run test
```

Firmware builds use Arduino CLI and [CH55xDuino 0.0.26](../../firmware/README.md). The host harness exercises the sketch with simulated register responses and time. Before manufacturing a batch, verify both plug orientations, all five PDOs and missing profiles with a PD analyzer. Check power-up in both cable orders, bootloader entry, hot unplug, fault shutdown and no automatic restart. Scope VM, both outputs and the 3.3 V rail through startup and stopping. Measure current and temperatures at the intended duty cycle.
