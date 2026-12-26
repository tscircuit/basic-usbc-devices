# Marquee: USB-C board for the 1.54" OLED

![3D view](screenshot.png)

| | |
|---|---|
| Screen | BuyDisplay ER-OLED015-2W, 128 x 64 |
| Screen size | 42.0 x 27.2 mm |
| Board size | 28.6 x 16.8 mm |
| Screen bus | 8-bit parallel, all 8 data lines |
| Mounting | two M2 holes |

The screen lies on the back of the board with 1.5 mm foam tape. Its cable plugs into the socket. Fold the spare cable between the screen and the board.

Fit the two M2 screws, with low heads, before the screen goes on. The screen covers them.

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

Pads on the back: `BT` boot, `D+` USB data, `IO` and `CK` debug, `3V` supply, `G` ground.

Not tested on hardware. No firmware yet.
