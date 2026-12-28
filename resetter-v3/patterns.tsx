import { Fragment } from "react"

// Land centers relative to the pickup origin in mm, looking down at the top side.
// Entries follow pin order except for diodes, which are listed cathode first.
// For USBC each pair sharing a land is one port.
// The circular locating holes following SH4 never receive a port or a paste opening.
type Land = [x: number, y: number, width: number, height: number, drillX?: number, drillY?: number]
export const patterns = {
  "USBC": [
    [-3.2, 3.68, 0.6, 1.15],
    [-2.4, 3.68, 0.6, 1.15],
    [-1.25, 3.68, 0.3, 1.15],
    [-0.25, 3.68, 0.3, 1.15],
    [0.25, 3.68, 0.3, 1.15],
    [1.25, 3.68, 0.3, 1.15],
    [2.4, 3.68, 0.6, 1.15],
    [3.2, 3.68, 0.6, 1.15],
    [1.75, 3.68, 0.3, 1.15],
    [0.75, 3.68, 0.3, 1.15],
    [-0.75, 3.68, 0.3, 1.15],
    [-1.75, 3.68, 0.3, 1.15],
    [4.32, 3.105, 1, 2.1, 0.6, 1.7],
    [4.32, -1.075, 1, 1.8, 0.6, 1.4],
    [-4.32, 3.105, 1, 2.1, 0.6, 1.7],
    [-4.32, -1.075, 1, 1.8, 0.6, 1.4],
    [2.89, 2.605, 0.65, 0.65, 0.65, 0.65],
    [-2.89, 2.605, 0.65, 0.65, 0.65, 0.65],
  ],
  "TSSOP20": [
    [-2.9, 2.925, 1.74, 0.36],
    [-2.9, 2.275, 1.74, 0.36],
    [-2.9, 1.625, 1.74, 0.36],
    [-2.9, 0.975, 1.74, 0.36],
    [-2.9, 0.325, 1.74, 0.36],
    [-2.9, -0.325, 1.74, 0.36],
    [-2.9, -0.975, 1.74, 0.36],
    [-2.9, -1.625, 1.74, 0.36],
    [-2.9, -2.275, 1.74, 0.36],
    [-2.9, -2.925, 1.74, 0.36],
    [2.9, -2.925, 1.74, 0.36],
    [2.9, -2.275, 1.74, 0.36],
    [2.9, -1.625, 1.74, 0.36],
    [2.9, -0.975, 1.74, 0.36],
    [2.9, -0.325, 1.74, 0.36],
    [2.9, 0.325, 1.74, 0.36],
    [2.9, 0.975, 1.74, 0.36],
    [2.9, 1.625, 1.74, 0.36],
    [2.9, 2.275, 1.74, 0.36],
    [2.9, 2.925, 1.74, 0.36],
  ],
  "0402": [
    [-0.5, 0, 0.56, 0.62],
    [0.5, 0, 0.56, 0.62],
  ],
  "LDO_SOT23_5": [
    [-1.15, 0.95, 1.15, 0.49],
    [-1.15, 0, 1.15, 0.49],
    [-1.15, -0.95, 1.15, 0.49],
    [1.15, -0.95, 1.15, 0.49],
    [1.15, 0.95, 1.15, 0.49],
  ],
  "ESD_SOT23_6": [
    [-1.15, 0.95, 1.07, 0.53],
    [-1.15, 0, 1.07, 0.53],
    [-1.15, -0.95, 1.07, 0.53],
    [1.15, -0.95, 1.07, 0.53],
    [1.15, 0, 1.07, 0.53],
    [1.15, 0.95, 1.07, 0.53],
  ],
  "TACT_2P": [
    [-2.185, 0, 1.23, 1.86],
    [2.185, 0, 1.23, 1.86],
  ],
  "LED0603": [
    [-0.8, 0, 0.78, 0.9],
    [0.8, 0, 0.78, 0.9],
  ],
  "TSSOP16": [
    [-2.9, 2.275, 1.5, 0.45],
    [-2.9, 1.625, 1.5, 0.45],
    [-2.9, 0.975, 1.5, 0.45],
    [-2.9, 0.325, 1.5, 0.45],
    [-2.9, -0.325, 1.5, 0.45],
    [-2.9, -0.975, 1.5, 0.45],
    [-2.9, -1.625, 1.5, 0.45],
    [-2.9, -2.275, 1.5, 0.45],
    [2.9, -2.275, 1.5, 0.45],
    [2.9, -1.625, 1.5, 0.45],
    [2.9, -0.975, 1.5, 0.45],
    [2.9, -0.325, 1.5, 0.45],
    [2.9, 0.325, 1.5, 0.45],
    [2.9, 0.975, 1.5, 0.45],
    [2.9, 1.625, 1.5, 0.45],
    [2.9, 2.275, 1.5, 0.45],
  ],
  "VSSOP10": [
    [-2.2, 1, 1.45, 0.3],
    [-2.2, 0.5, 1.45, 0.3],
    [-2.2, 0, 1.45, 0.3],
    [-2.2, -0.5, 1.45, 0.3],
    [-2.2, -1, 1.45, 0.3],
    [2.2, -1, 1.45, 0.3],
    [2.2, -0.5, 1.45, 0.3],
    [2.2, 0, 1.45, 0.3],
    [2.2, 0.5, 1.45, 0.3],
    [2.2, 1, 1.45, 0.3],
  ],
  "RPW10": [
    [-0.9, 0.7, 0.6, 0.3],
    [-0.9, 0.225, 0.6, 0.25],
    [-0.9, -0.225, 0.6, 0.25],
    [-0.9, -0.7, 0.6, 0.3],
    [-0.2375, 0, 0.3, 2.4],
    [0.2375, 0, 0.3, 2.4],
    [0.9, -0.7, 0.6, 0.3],
    [0.9, -0.225, 0.6, 0.25],
    [0.9, 0.225, 0.6, 0.25],
    [0.9, 0.7, 0.6, 0.3],
  ],
  "0603": [
    [-0.825, 0, 0.85, 0.95],
    [0.825, 0, 0.85, 0.95],
  ],
  "1206": [
    [-1.5, 0, 1.2, 1.8],
    [1.5, 0, 1.2, 1.8],
  ],
  // ElecSuper ESTVS2200DRVR rev 1.1, p. 8. Rotate the recommended
  // horizontal rows clockwise so the ground row is on the left.
  "DFN2020-6L": [
    [-1.05, 0.65, 0.30, 0.35],
    [-1.05, 0, 0.30, 0.35],
    [-1.05, -0.65, 0.30, 0.35],
    [1.05, -0.65, 0.30, 0.35],
    [1.05, 0, 0.30, 0.35],
    [1.05, 0.65, 0.30, 0.35],
    [0, 0, 1.10, 1.65],
  ],
  "SMA": [
    [-2.1, 0, 1.7, 1.85],
    [2.1, 0, 1.7, 1.85],
  ],
  "SOT23": [
    [-1, 0.95, 1.1, 0.65],
    [-1, -0.95, 1.1, 0.65],
    [1, 0, 1.1, 0.65],
  ],
  "2512": [
    [-3.1, 0, 1.6, 3.3],
    [3.1, 0, 1.6, 3.3],
  ],
} satisfies Record<string, Land[]>

export type Pattern = keyof typeof patterns
export const labels: Partial<Record<Pattern, string[]>> = {
  "USBC": ["A1_B12", "A4_B9", "A5_CC1", "A6_DP", "A7_DM", "A8_SBU1", "A9_B4", "A12_B1", "B5_CC2", "B6_DP", "B7_DM", "B8_SBU2", "SH1", "SH2", "SH3", "SH4"],
  "TSSOP20": ["P32_AIN3", "P14_AIN1", "P15_AIN2", "P16", "P17", "RST", "P10", "P11_AIN0", "P31", "P30", "P33", "P34", "P35", "UDP", "UDM", "P13", "P12", "GND", "VCC", "V33"],
  // TI TLV702 datasheet, SOT-23-5: 1 IN, 2 GND, 3 EN, 4 NC, 5 OUT.
  "LDO_SOT23_5": ["IN", "GND", "EN", "NC", "OUT"],
  "ESD_SOT23_6": ["IO1", "GND", "IO2", "IO3", "VCC", "IO4"],
  "TACT_2P": ["P1", "P2"],
  "TSSOP16": ["SEL", "S1A", "S1B", "D1", "S2A", "S2B", "D2", "GND", "D3", "S3B", "S3A", "D4", "S4B", "S4A", "EN_N", "VDD"],
  "VSSOP10": ["SEL1", "NO1", "GND", "NO2", "SEL2", "COM2", "NC2", "VCC", "NC1", "COM1"],
  "RPW10": ["EN_UVLO", "OVLO", "PG", "PGTH", "IN", "OUT", "DVDT", "GND", "ILM", "ITIMER"],
  "DFN2020-6L": ["GND1", "GND2", "GND3", "IN4", "IN5", "IN6", "EP"],
  "SOT23": ["G", "S", "D"],
}

export const bodies: Record<Pattern, [number, number]> = {
  "USBC": [
    8.94,
    7.35
  ],
  "TSSOP20": [
    4.4,
    6.5
  ],
  "0402": [
    1,
    0.5
  ],
  "LDO_SOT23_5": [
    3.45,
    2.95
  ],
  "ESD_SOT23_6": [
    1.65,
    2.95
  ],
  "TACT_2P": [
    4.2,
    3.2
  ],
  "LED0603": [
    1.6,
    0.8
  ],
  "TSSOP16": [
    4.4,
    5
  ],
  "VSSOP10": [
    3,
    3
  ],
  "RPW10": [
    2,
    2
  ],
  "0603": [
    1.6,
    0.8
  ],
  "1206": [
    3.2,
    1.6
  ],
  "DFN2020-6L": [
    2,
    2
  ],
  "SMA": [
    4.5,
    2.7
  ],
  "SOT23": [
    3.3,
    2.95
  ],
  "2512": [
    6.3,
    3.2
  ]
}

export function PatternPads({ pattern, anodeFirst }: { pattern: Pattern; anodeFirst: boolean }) {
  const lands: Land[] = patterns[pattern]
  const [width, height] = bodies[pattern]
  return (
    <footprint insertionDirection={pattern === "USBC" ? "from_bottom" : undefined}>
      <courtyardrect width={width + 0.15} height={pattern === "USBC" ? height : height + 0.15} />
      {lands.map(([x, y, width, height, dx, dy], i) => {
        const pos = { pcbX: x, pcbY: y }
        const portHints = ["pin" + (anodeFirst ? 2 - i : i + 1)]
        // RPW0010A corner lands are L-shaped. Keep the inner power bars separate.
        if (pattern === "RPW10" && [0, 3, 6, 9].includes(i)) {
          const points = [
            [-0.30, -0.125], [0.30, -0.125], [0.30, 0.125],
            [0.025, 0.125], [0.025, 0.50], [-0.30, 0.50],
          ].map(([u, v]) => ({ x: Math.sign(x) * u, y: Math.sign(y) * v }))
          return <Fragment key={i}>
            <smtpad {...pos} portHints={portHints} shape="polygon" points={points} />
          </Fragment>
        }
        if (dx && dy) {
          if (dx === width && dy === height)
            return (
              <Fragment key={i}>
                <hole {...pos} diameter={dx} />
              </Fragment>
            )
          return (
            <Fragment key={i}>
              <platedhole
                {...pos}
                portHints={portHints}
                shape="pill"
                holeWidth={dx}
                holeHeight={dy}
                outerWidth={width}
                outerHeight={height}
              />
            </Fragment>
          )
        }
        return (
          <Fragment key={i}>
            <smtpad {...pos} portHints={portHints} shape="rect" width={width} height={height} />
          </Fragment>
        )
      })}
    </footprint>
  )
}
