# Ticker

USB-C board for a 2.79" color IPS bar screen, made with [tscircuit](https://tscircuit.com).

![Ticker](screenshot.png)

*The dark screen is an outline from the datasheet. It is not part of the board.*

| | |
|---|---|
| Screen | [BuyDisplay ER-TFT2.79-1](https://www.buydisplay.com/wide-angle-2-79-inch-142x428-color-ips-tft-display-nv3007-controller), 142 x 428, NV3007 |
| Screen size | 24.4 x 69.4 mm |
| Board size | 23.4 x 17.4 mm, 4 layers, 1.6 mm thick, parts on one side |
| Screen bus | 4-wire SPI at 36 MHz, the only bus on its cable. About 37 full frames a second at most. The screen chip needs 10 ns before and after each clock edge, so 50 MHz is its limit without any margin |
| Microcontroller | CH32V305GBU6, USB High Speed (480 Mbit/s), SPI at 36 MHz |
| Mounting | two M1.6 holes. An M2 head would press on the screen cable |

The screen cable leaves at the USB end, runs up behind the screen, turns back above the board and plugs into J2. J2 has contacts on both sides. Fit the M1.6 screws, with heads up to 3.0 mm wide, before the screen goes on. The screen covers them. The TE line is connected, so the firmware can avoid tearing.

## Please review

- [ ] Screen pins below match the BuyDisplay datasheet, and pin 1 is on the correct side
- [ ] 3.1 V regulator U2 (LP5907MFX-3.1): pin 1 input, pin 2 GND, pin 3 enable, pin 5 output
- [ ] USB-C: CC1 and CC2 each have their own 5.1k resistor to GND, and D+ and D- are not swapped
- [ ] Microcontroller power, USB and boot pins match the CH32V305 datasheet
- [ ] Backlight: three 82 ohm resistors from 5 V, about 73 mA (the screen is rated for 100 mA)
- [ ] Part directions and stock in the JLCPCB preview

## Screen pins

| Cable pin | Signal | Goes to |
|---|---|---|
| 1 | SDA | U1 PA7 |
| 2 | SCL | U1 PA5 |
| 3 | RS | U1 PA6 |
| 4 | RES | U1 PB10 |
| 5 | CS | U1 PA4 |
| 6 | TE | U1 PB11 |
| 7 | VDD | 3.1 V |
| 8 | LEDK | Q1 to GND |
| 9 | LEDA | 5 V through R5, R7 and R8 |
| 10 | GND | GND |

Single-sided assembly: all parts are on the top.

## Programming

The programming pads are on the parts side, so you can reach them with the screen in place.

This chip has no boot pin, so the first flash needs a **WCH-LinkE** programmer.

1. Connect `IO` to SWDIO, `CK` to SWCLK and `G` to GND. Leave `3V` open: the board makes its own supply.
2. Plug the board into USB for power.
3. Flash with WCH-LinkUtility or [`wlink`](https://github.com/ch32-rs/wlink): `wlink flash firmware.bin`

Recovery is the same. If the firmware has turned the debug pins off, erase the chip first. Unplug USB, connect the programmer's 3.3 V to `3V`, and run `wlink --chip CH32V30X erase --method power-off`. Then remove the 3.3 V wire and flash as above. The firmware can add its own USB updater later, so users never need the programmer.

## Limits

- Not tested on hardware. No firmware yet, and the steps above are from the chip documents, not tried on a board.
- Before ordering, check on a real screen that cable pin 1 matches the table. The cable drawing used here is from the panel maker, not from BuyDisplay.
