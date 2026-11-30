import type { Pad } from "./parts"

// Top-side copper lands from the JLCPCB EasyEDA imports. All mouths face −Y
// at zero rotation. The two mounting tabs are mechanical, with no net.
export const jstSh: readonly Pad[] = [
  ["1", -0.5, 2, 0.6, 1.55],
  ["2", 0.5, 2, 0.6, 1.55],
  ["MP1", 1.8, -1.875, 1.2, 1.8],
  ["MP2", -1.8, -1.875, 1.2, 1.8],
]
