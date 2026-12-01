import type { AnyCircuitElement } from "circuit-json"
import type { ComponentProps } from "react"
import { lands, type Pad } from "./parts"

const acousticY = -0.71
const ringPins = ["3", "3A", "3B", "3C"]
const top = "top" as const

function arc(radius: number, from: number, to: number) {
  return Array.from({ length: 13 }, (_, index) => {
    const angle = from + (to - from) * index / 12
    return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) }
  })
}

// The copper ground ring is continuous. Separate pads give the router anchors.
const ringLands = ringPins.map((label, index): Pad => {
  const start = index * Math.PI / 2
  const end = start + Math.PI / 2
  const points = [...arc(0.812, start, end), ...arc(0.512, end, start)]
  return [label, 0, acousticY, 1.624, 1.624, undefined, undefined, points]
})

export const microphoneLands = [...lands.mic, ...ringLands]

function stencilSector(index: number) {
  const center = index * Math.PI / 2
  const outer = 0.81
  const inner = 0.513
  // The Knowles stencil leaves 0.20 mm webs across the diagonals.
  const outerAngle = Math.PI / 4 - Math.asin(0.10 / outer)
  const innerAngle = Math.PI / 4 - Math.asin(0.10 / inner)
  return [
    ...arc(outer, center - outerAngle, center + outerAngle),
    ...arc(inner, center + innerAngle, center - innerAngle),
  ].map(({ x, y }) => ({ x, y: y + acousticY }))
}

let pinNumber = 0
const footprintElements = microphoneLands.flatMap(
  ([label, x, y, width, height, drill, nonPlated, polygon]): AnyCircuitElement[] => {
    if (nonPlated && drill) return [{
      type: "pcb_hole", pcb_hole_id: "acoustic-hole", hole_shape: "circle", hole_diameter: drill[0], x, y,
    }]

    const portHints = [`pin${++pinNumber}`]
    const padId = `mic-pad-${label}`
    const aperture = { type: "pcb_solder_paste", pcb_solder_paste_id: `mic-paste-${label}`, pcb_smtpad_id: padId, layer: top } as const
    const pad = { type: "pcb_smtpad", pcb_smtpad_id: padId, layer: top, port_hints: portHints } as const
    if (polygon) return [
      { ...pad, shape: "polygon", points: polygon.map(point => ({ x: point.x + x, y: point.y + y })) },
      { ...aperture, shape: "polygon", points: stencilSector(ringPins.indexOf(label)) },
    ]
    return [
      { ...pad, shape: "rect", x, y, width, height },
      { ...aperture, shape: "rect", x, y, width, height },
    ]
  },
)

// Core inflates authored Circuit JSON paste and hole records. The JSX
// footprint type currently describes only the simpler inline pad records.
export const microphoneFootprint = footprintElements as unknown as ComponentProps<"chip">["footprint"]
