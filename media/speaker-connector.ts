import type { Pad } from "./parts"

export const speakerConnectorMpn = "532610271"

// JLCPCB C189700 lands rotated so the mating opening faces local −Y.
// Signal land sizes follow the Molex recommended layout.
export const speakerConnectorLands: readonly Pad[] = [
  ["1", -0.625, 1.8, 0.6, 1.6],
  ["2", 0.625, 1.8, 0.6, 1.6],
  ["MP1", -3.175, -1.1, 2.1, 3.0],
  ["MP2", 3.175, -1.1, 2.1, 3.0],
]
