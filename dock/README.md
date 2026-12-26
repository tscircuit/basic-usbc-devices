# Dock

Programmer board for USB-C panel 6. Lay the panel on top, plug in one USB-C cable, and the computer reaches all six boards.

![Dock with the panel](../output/dock-3d.png)

79 x 77.6 mm, 4 layers, 1.6 mm thick, all parts on one side.

## How it works

- 30 spring pins press on bare pads on the back of the panel. Nothing is soldered to the panel.
- Two CH334F hubs give every board its own USB line to the computer.
- A CH32X035 (U3) is the programmer. It reaches the debug pins of Slate, Marquee and Ticker through a switch chip (U4).
- Two power switches turn the boards off and on from U3. They are on by default.

| Board | USB | Programmer | Shows on the computer |
|---|---|---|---|
| Resetter A and B (CH552T) | hub 2, ports 3 and 4 | not needed | new chip: as a CH55x loader. After flashing: as the resetter |
| Motor driver (CH552T) | hub 2, port 1 | not needed | new chip: as a CH55x loader. After flashing: as the motor driver |
| Slate (CH32V305) | hub 1, port 1 | U4 channel 0 | after its first flash through U3 |
| Marquee (CH32X035) | hub 1, port 3 | U4 channel 1 | after its first flash through U3 |
| Ticker (CH32V305) | hub 1, port 4 | U4 channel 2 | after its first flash through U3 |
| Dock programmer (CH32X035) | hub 2, port 2 | hold BOOT while plugging in | after its first flash over USB |

## Assembly

- Six M2 screws, 10 mm or longer, up through the Dock, each with a 4 mm spacer. Four of them also go through holes in the panel and line it up.
- Put the panel on the screws with its parts up and hold it down with nuts. The gap must be 4 mm. The spring pins are 5 mm tall when free.
- Plug the cable into the Dock only. Do not plug cables into the boards on the panel.

## Firmware

1. Flash U3: hold BOOT, plug in the Dock, and use `wchisp` with the WCH-Link build of [ch32-tapioca-probe](https://github.com/pierrejay/ch32-tapioca-probe). The pins of U3 match that project.
2. Resetters and motor driver: use a CH55x USB loader tool with the HEX files in this repository.
3. Slate, Marquee and Ticker: use `minichlink -C linke`. The project above talks to Slate only. To reach the others it must also set the board-select pins:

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
- The spring pin datasheet does not state its travel. The 3D model shows 1.5 mm, and the 4 mm gap uses 1 mm.

`python3 verify-dock.py` checks the wiring, and that each spring pin lands on the correct pad of the panel and reaches the correct chip.
