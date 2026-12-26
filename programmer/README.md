# Programmer on panel 6

Panel 6 has its own programmer. Plug one USB-C cable into the left edge of the panel and the computer reaches all six boards, before they are snapped off.

![Panel 6 with the programmer](../output/panel6-3d.png)

It sits on the frame at the bottom of the panel, with all parts on the same side as the other boards. Copper runs from it through the break-off tabs to every board. When a board is snapped off, its wires break at the tab and the board works on its own.

## How it works

- Two CH334F hubs give every board its own USB line to the computer.
- A CH32X035 (U3) is the programmer. It reaches the debug pins of Slate, Marquee and Ticker through a switch chip (U4).
- Two power switches turn the boards off and on from U3. They are on by default.

| Board | USB | Programmer | Shows on the computer |
|---|---|---|---|
| Resetter A (CH552T) | hub 1, port 1 | not needed | new chip: as a CH55x loader. After flashing: as the resetter |
| Motor driver (CH552T) | hub 1, port 2 | not needed | new chip: as a CH55x loader. After flashing: as the motor driver |
| Programmer (CH32X035) | hub 1, port 3 | hold BOOT while plugging in | after its first flash over USB |
| Slate (CH32V305) | hub 2, port 1 | U4 channel 0 | after its first flash through U3 |
| Ticker (CH32V305) | hub 2, port 2 | U4 channel 2 | after its first flash through U3 |
| Marquee (CH32X035) | hub 2, port 3 | U4 channel 1 | after its first flash through U3 |
| Resetter B (CH552T) | hub 2, port 4 | not needed | new chip: as a CH55x loader. After flashing: as the resetter |

Hub 2 is on port 4 of hub 1.

## Use

1. Plug the cable into the panel only. Do not plug other cables into the boards while they are on the panel.
2. Flash U3: hold BOOT, plug in the panel, and use `wchisp` with the WCH-Link build of [ch32-tapioca-probe](https://github.com/pierrejay/ch32-tapioca-probe). The pins of U3 match that project.
3. Resetters and motor driver: use a CH55x USB loader tool with the HEX files in this repository.
4. Slate, Marquee and Ticker: use `minichlink -C linke`. The project above talks to Slate only. To reach the others it must also set the board-select pins.
5. Snap the boards off.

| U3 pin | Use |
|---|---|
| PA0, PA1 | board select: 0 0 Slate, 1 0 Marquee, 0 1 Ticker |
| PA2 | LED1, lit when low |
| PA3 | power for the three screen boards, on when high or free |
| PA6 | power for the resetters and the motor driver, on when high or free |
| PA5 | high while that power comes back: flashed CH552T boards start their loader again. Leave free otherwise |
| PC18, PC19 | debug clock and data |
| PC16, PC17 | USB |

## Limits

- Not tested on hardware.
- The board-select firmware is not written yet, and Slate, Marquee and Ticker have no firmware yet.
- The programmer project lists CH32X035, CH32V203 and CH32V307 as supported. CH32V305 is not on its list.
- JLCPCB does not say if parts and wires on the panel frame are allowed. Ask before ordering. The tabs with wires have no holes next to the wires, as its mouse bite guide asks.

`python3 verify-programmer.py` follows all 30 wires from the programmer through the tabs to the chip pins, and checks that each board keeps its own nets after it is snapped off.

The copper is saved in `mini-routes.json` under `programmer`. Route it again after moving a board or a part.
