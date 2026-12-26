# Tile: USB-C board for the 0.85" colour IPS

![3D view](screenshot.png)

| | |
|---|---|
| Screen | BuyDisplay ER-TFT0.85-1, 128 x 128 |
| Screen size | 17.6 x 20.8 mm |
| Board size | 17.0 x 13.6 mm |
| Screen bus | 4-wire SPI, the only bus on its cable |
| Mounting | two M2 holes |

The screen lies on the back of the board with 1.5 mm foam tape. Its cable is soldered by hand to the pads on the back. Pad 1 is marked on the back.

Fit the two M2 screws, with low heads, before the screen goes on. The screen covers them.

| File | What it is |
|---|---|
| `board.circuit.tsx` | The board as it is made |
| `with-screen.circuit.tsx` | The same board with its screen, for viewing only |

View it from the repo root:

```sh
bun install
bunx tsci dev displays/tile/with-screen.circuit.tsx
```

The four screen boards share [`mini-displays.tsx`](../../mini-displays.tsx). Their traces are saved in [`mini-routes.json`](../../mini-routes.json), so every build is the same. If you move a part or change a net, the traces must be routed again. Run `bun run build:displays` and `bun run check:displays` after any change.

Pads on the back: `BT` boot, `D+` USB data, `IO` and `CK` debug, `3V` supply, `G` ground.

Not tested on hardware. No firmware yet.
