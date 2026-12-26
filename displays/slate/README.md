# Slate

USB-C board for a 2.0" color IPS screen, made with [tscircuit](https://tscircuit.com).

![Slate](screenshot.png)

*The dark screen is an outline from the datasheet. It is not part of the board.*

| | |
|---|---|
| Screen | [BuyDisplay ER-TFT020-7](https://www.buydisplay.com/color-2-inch-240x320-ips-tft-lcd-display-mcu-8080-interface), 240 x 320, ST7789 |
| Screen size | 34.6 x 47.8 mm |
| Board size | 16.6 x 32.6 mm, 4 layers, 0.8 mm thick, parts on one side |
| Screen bus | 8-bit parallel. The screen accepts up to 15 MB/s, about 98 full frames a second. Real speed depends on the firmware |
| Microcontroller | CH32V305GBU6, USB High Speed (480 Mbit/s) |
| Mounting | two M2 holes |

The screen cable comes over the top edge of the board and plugs into J2. J2 has contacts on both sides. Fit the screws, with low heads, before the screen goes on. The screen covers them. The TE line is connected, so the firmware can avoid tearing.

## Please review

- [ ] Screen pins below match the BuyDisplay datasheet, and pin 1 is on the correct side
- [ ] 3.1 V regulator U2 (LP5907MFX-3.1): pin 1 input, pin 2 GND, pin 3 enable, pin 5 output
- [ ] USB-C: CC1 and CC2 each have their own 5.1k resistor to GND, and D+ and D- are not swapped
- [ ] Microcontroller power, USB and boot pins match the CH32V305 datasheet
- [ ] Backlight: two 100 ohm resistors from 5 V, about 38 mA
- [ ] Part directions and stock in the JLCPCB preview

## Screen pins

| Cable pin | Signal | Goes to |
|---|---|---|
| 1 | LEDA | 5 V through R5 and R7 |
| 2 | LEDK | Q1 to GND |
| 3 | IM2 | GND |
| 4 | IM1 | GND |
| 5 | IM0 | GND |
| 6 | VCC | 3.1 V |
| 7 | DB7 | U1 PB15 |
| 8 | DB6 | U1 PB14 |
| 9 | DB5 | U1 PB13 |
| 10 | DB4 | U1 PB12 |
| 11 | DB3 | U1 PB11 |
| 12 | DB2 | U1 PB10 |
| 13 | DB1 | U1 PC3 |
| 14 | DB0 | U1 PC2 |
| 15 | RD | 3.1 V |
| 16 | WR | U1 PC12 |
| 17 | DC | U1 PA7 |
| 18 | CS | U1 PA6 |
| 19 | TE | U1 PA5 |
| 20 | RES | U1 PA4 |
| 21 | SDIO | GND |
| 22 | GND | GND |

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
- Before ordering, check on a real screen that cable pin 1 matches the table.
