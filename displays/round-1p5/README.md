# USB-C display, Round 1.5"

![3D view](screenshot.png)

Screen: BuyDisplay ER-TFT1.50-1, 360 x 360, $3.74 each. The blue screen is an outline from its datasheet.

| File | What it is |
|---|---|
| `board.circuit.tsx` | The board as it is made |
| `with-screen.circuit.tsx` | The same board with its screen on top, for viewing |

View it from the repo root:

```sh
bun install
bunx tsci dev displays/round-1p5/with-screen.circuit.tsx
```

The design is shared by all three boards in [`ips-display.tsx`](../../ips-display.tsx). Built files are `output/display-round-1p5.*`.

Not tested on hardware. No firmware yet.
