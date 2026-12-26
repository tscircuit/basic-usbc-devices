# Speck: USB-C board for the 0.42" colour IPS

![3D view](screenshot.png)

| | |
|---|---|
| Screen | BuyDisplay ER-TFT0.42-1, 96 x 54 |
| Screen size | 12.3 x 12.1 mm |
| Board size | 11.9 x 19.2 mm, parts on one side only |
| Screen bus | 4-wire SPI, the only bus on its cable |
| Chip | CH32X035F8U6, USB full speed, SPI at 24 MHz |
| Mounting | two M2 holes |

The screen lies on the back of the board with 1.5 mm foam tape. Its cable is soldered by hand to the pads on the back. Pad 1 is marked on the back.

The cable folds at the USB end. The screws sit past the screen, so you can reach them at any time.

| File | What it is |
|---|---|
| `board.circuit.tsx` | The board as it is made |
| `with-screen.circuit.tsx` | The same board with its screen, for viewing only |

View it from the repo root:

```sh
bun install
bunx tsci dev displays/speck/with-screen.circuit.tsx
```

The four screen boards share [`mini-displays.tsx`](../../mini-displays.tsx). Their traces are saved in [`mini-routes.json`](../../mini-routes.json), so every build is the same. If you move a part or change a net, the traces must be routed again. Run `bun run build:displays` and `bun run check:displays` after any change.

## Programming

The programming pads are on the parts side, so you can reach them with the screen in place.

First flash and recovery are the same. The USB loader is in the chip's ROM, so bad firmware cannot remove it.

1. Unplug the board.
2. Join `BT` and `D+` with tweezers.
3. Plug in USB, then let go of the tweezers.
4. Flash over USB with WCHISPTool or [`wchisp`](https://github.com/ch32-rs/wchisp): `wchisp flash firmware.bin`
5. Unplug and plug in again.

## Limits

- Not tested on hardware. No firmware yet, and the steps above are from the chip documents, not tried on a board.
- The screen cable has no sync (TE) line, so fast full-screen motion can show tearing.
- The cable is the solder type, so each screen is soldered by hand.
