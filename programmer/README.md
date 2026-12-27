# Programmer

A board of its own on USB-C panel 6. It programs the other boards while they are still on the panel.

![Programmer](../output/programmer-3d.png)

41 x 18.4 mm, 4 layers, 0.8 mm, parts on one side, two M2 holes. It snaps off like the other boards.

On the panel, copper runs from this board through the break-off tabs to every other board. Plug one USB-C cable into it, at the left edge of the panel, and the computer reaches all of them. When a board is snapped off, its wires break at the tab and it works on its own.

![Panel 6](../output/panel6-3d.png)

Snap the programmer off last. It stays useful after that: plug **J3** programs single boards again and again.

## Use it after snapping off

J3 is an upright 4-pin JST SH plug, 1.0 mm pitch (BM04B-SRSS-TB). Qwiic and STEMMA QT cables fit. Use a cable with four loose wires on the other end.

| J3 pin | Line | Pad on the screen board |
|---|---|---|
| 1 | G, ground | G |
| 2 | 3V, 3.1 V from the programmer | leave open |
| 3 | IO, debug data | IO |
| 4 | CK, debug clock | CK |

1. Plug one USB-C cable into the programmer and one into the screen board.
2. Connect G, IO and CK to the pads of the same name.
3. Flash. Repeat with the next board.

Leave 3V open when the board has its own USB-C cable. J3 shares the lines of Slate, so the programmer talks to it without any board select. Do not use J3 while Slate is still on the panel. It fits all chips with these two debug pins: Slate, Marquee, Ticker, Baton and other CH32V and CH32X boards that the firmware supports.

The resetters and the motor driver do not need the programmer. They are flashed through their own USB-C socket.

All other lines are still on the bare pads on the back, one row for each board.

## How it works

- Two CH334F hubs give every board but Baton its own USB line to the computer.
- A CH32X035 (U3) is the programmer. It reaches the debug pins of Slate, Marquee, Ticker and Baton through a switch chip (U4).
- Two power switches turn the boards off and on from U3. They are on by default.

| Board | USB | Programmer | Shows on the computer |
|---|---|---|---|
| Resetter A (CH552T) | hub 1, port 1 | not needed | new chip: as a CH55x loader. After flashing: as the resetter |
| Motor driver (CH552T) | hub 1, port 2 | not needed | new chip: as a CH55x loader. After flashing: as the motor driver |
| Programmer (CH32X035) | hub 1, port 3 | hold BOOT while plugging in | after its first flash over USB |
| Slate (CH32V305) | hub 2, port 1 | U4 channel 0 | after its first flash through U3 |
| Ticker (CH32V305) | hub 2, port 2 | U4 channel 2 | after its first flash through U3 |
| Marquee (CH32X035) | hub 2, port 3 | U4 channel 1 | after its first flash through U3 |
| Baton (CH32V305) | none, all hub ports are in use | U4 channel 3 | not through this cable. It can be flashed here, and shows up with a cable in its own USB-C socket after it is snapped off |
| Resetter B (CH552T) | hub 2, port 4 | not needed | new chip: as a CH55x loader. After flashing: as the resetter |

Hub 2 is on port 4 of hub 1. Both hubs report themselves as self-powered (pin 18 open). A computer can refuse a bus-powered hub behind another bus-powered hub.

Both resetters and the motor driver use the same chip, so their loaders look the same on the computer. Tell them apart by the USB port in this table, not by the name. Flash one board at a time.

## Use

1. Plug the cable into the panel only. Do not plug other cables into the boards while they are on the panel.
2. Flash U3: hold BOOT, plug in the panel, and use `wchisp` with the WCH-Link build of [ch32-tapioca-probe](https://github.com/pierrejay/ch32-tapioca-probe). The pins of U3 match that project.
3. Resetters and motor driver: use a CH55x USB loader tool with the HEX files in this repository.
4. Slate, Marquee, Ticker and Baton: use `minichlink -C linke`. The project above talks to Slate only. To reach the others it must also set the board-select pins.
5. Snap the boards off.

| U3 pin | Use |
|---|---|
| PA0, PA1 | board select: 0 0 Slate, 1 0 Marquee, 0 1 Ticker, 1 1 Baton |
| PA2 | LED1, lit when low |
| PA3 | power for the four screen boards, on when high or free |
| PA6 | power for the resetters and the motor driver, on when high or free |
| PA5 | high while that power comes back: flashed CH552T boards start their loader again. Leave free otherwise |
| PC18, PC19 | debug clock and data |
| PC16, PC17 | USB |

## Limits

- Not tested on hardware.
- Power comes on in two slow steps after plug-in: first the resetters and the motor driver, a few milliseconds later the screens. By calculation each step takes about 0.1 A to charge the capacitors. It is not measured yet. To restart a group, switch it off for at least half a second. All of the power comes from that one cable. Use a USB port that gives at least 1 A. The hubs do not measure or limit the current. Measure it on the first panel. Firmware should keep the screen backlights off while the boards are on the panel.
- About 4 uF sit directly on the 5 V line at plug-in. The rest of the panel's capacitors are behind the two slow switches.
- On the panel, the USB wires to Slate and Ticker are long and their impedance is not controlled. High speed may not work there. If so, let the firmware use full speed while on the panel.
- The board-select firmware is not written yet, and Slate, Marquee, Ticker and Baton have no firmware yet.
- The programmer project lists CH32X035, CH32V203 and CH32V307 as supported. CH32V305 is not on its list.
- JLCPCB does not say if wires through the frame and the tabs are allowed. Ask before ordering. The tabs with wires have no holes next to the wires, as its mouse bite guide asks.

## Checks

`python3 verify-programmer.py` follows all 34 wires from the programmer through the tabs to the chip pins, and checks all nets of the eight boards, on the panel and alone.

The copper is saved in `mini-routes.json`: `programmer` for this board and `panel6` for the wires between the boards.
