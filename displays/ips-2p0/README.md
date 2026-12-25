# USB-C display, 2.0"

![3D view](screenshot.png)

Screen: BuyDisplay ER-TFT020-7, 240 x 320, $2.49 each. The blue screen is an outline from its datasheet.

| File | What it is |
|---|---|
| `board.circuit.tsx` | The board as it is made |
| `with-screen.circuit.tsx` | The same board with its screen on top, for viewing |

View it from the repo root:

```sh
bun install
bunx tsci dev displays/ips-2p0/with-screen.circuit.tsx
```

The design is shared by all three boards in [`ips-display.tsx`](../../ips-display.tsx). Built files are `output/display-ips-2p0.*`.

Not tested on hardware. No firmware yet.
