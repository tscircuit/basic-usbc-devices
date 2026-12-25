# USB-C display, 1.47"

![3D view](screenshot.png)

Screen: BuyDisplay ER-TFT1.47-2, 172 x 320, $2.49 each. The blue screen is an outline from its datasheet.

| File | What it is |
|---|---|
| `board.circuit.tsx` | The board as it is made |
| `with-screen.circuit.tsx` | The same board with its screen on top, for viewing |

View it from the repo root:

```sh
bun install
bunx tsci dev displays/ips-1p47/with-screen.circuit.tsx
```

The design is shared by all three boards in [`ips-display.tsx`](../../ips-display.tsx). Built files are `output/display-ips-1p47.*`.

Not tested on hardware. No firmware yet.
