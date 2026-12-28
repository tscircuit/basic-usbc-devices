# Baton: USB-C board for the 0.72" colour IPS

![3D view](screenshot.png)

| | |
|---|---|
| Screen | BuyDisplay ER-TFT0.72-2, 60 x 160 |
| Screen size | 8.5 x 21.7 mm |
| Board size | 11.0 x 22.6 mm, parts on one side only |
| Screen bus | 4-wire SPI, the only bus on its cable |
| Chip | CH32V305GBU6, USB High Speed (480 Mbit/s), SPI at 72 MHz |
| Mounting | two M2 holes |

The screen lies on the back of the board with 1.5 mm foam tape. Its cable is soldered by hand to the pads on the back. Pad 1 is marked on the back.

The cable folds at the USB end, so it stays clear of the screws. Fit the screws, with low heads, before the screen goes on. The screen covers them.

| File | What it is |
|---|---|
| `board.circuit.tsx` | The board as it is made |
| `with-screen.circuit.tsx` | The same board with its screen, for viewing only |

View it from the repo root:

```sh
bun install
bunx tsci dev displays/baton/with-screen.circuit.tsx
```

The four screen boards share [`mini-displays.tsx`](../../mini-displays.tsx). Their traces are saved in [`mini-routes.json`](../../mini-routes.json), so every build is the same. If you move a part or change a net, the traces must be routed again. Run `bun run build:displays` and `bun run check:displays` after any change.

## Programming

The programming pads are on the parts side, so you can reach them with the screen in place.

This chip has no boot pin, so the first flash needs a **WCH-LinkE** programmer.

1. Connect `IO` to SWDIO, `CK` to SWCLK and `G` to GND. Leave `3V` open: the board makes its own supply.
2. Plug the board into USB for power.
3. Flash with WCH-LinkUtility or [`wlink`](https://github.com/ch32-rs/wlink): `wlink flash firmware.bin`

Recovery is the same. If the firmware has turned the debug pins off, erase the chip first. Unplug USB, connect the programmer's 3.3 V to `3V`, and run `wlink --chip CH32V30X erase --method power-off`. Then remove the 3.3 V wire and flash as above. The firmware can add its own USB updater later, so users never need the programmer.

## Limits

- Not tested on hardware. No firmware yet, and the steps above are from the chip documents, not tried on a board.
- The screen cable has no sync (TE) line, so fast full-screen motion can show tearing.
- The cable is the solder type, so each screen is soldered by hand.
