# Marquee: USB-C board for the 1.54" OLED

![3D view](screenshot.png)

| | |
|---|---|
| Screen | BuyDisplay ER-OLED015-2W, 128 x 64 |
| Screen size | 42.0 x 27.2 mm |
| Board size | 31.6 x 16.8 mm, parts on one side only |
| Screen bus | 8-bit parallel, all 8 data lines |
| Chip | CH32X035F8U6, USB full speed |
| Mounting | two M2 holes |

The screen lies on the back of the board with 1.5 mm foam tape. Its cable plugs into the socket. Fold the spare cable between the screen and the board.

Fit the screws, with low heads, before the screen goes on. The screen covers them.

| File | What it is |
|---|---|
| `board.circuit.tsx` | The board as it is made |
| `with-screen.circuit.tsx` | The same board with its screen, for viewing only |

View it from the repo root:

```sh
bun install
bunx tsci dev displays/marquee/with-screen.circuit.tsx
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

`IO`, `CK`, `3V` and `G` also take a WCH-LinkE for debugging.

## Power order for the OLED

The 12.5 V supply is cut off from USB until the firmware turns it on, so the panel never gets 5 V on its high-voltage pin.

- **On:** reset the panel, set `EN` (PC14) high, wait 100 ms, then send display on (AFh).
- **Off:** send display off (AEh), set `EN` low, wait 500 ms, then cut the supply.

## Limits

- Not tested on hardware. No firmware yet, and the steps above are from the chip documents, not tried on a board.
- The screen cable has no sync (TE) line, so fast full-screen motion can show tearing.
