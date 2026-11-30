import type { AnyCircuitElement, PcbBoard } from "circuit-json"
import { checkCopperToCutoutClearance } from "@tscircuit/checks"
import { transformPCBElements } from "@tscircuit/circuit-json-util"

export const panelOrder = ["camera", "audio"] as const
export type RoutedBoards = Record<(typeof panelOrder)[number], AnyCircuitElement[]>

function translateBoard(design: AnyCircuitElement[], slot: PcbBoard, name: string) {
  const board = design.find(element => element.type === "pcb_board")
  if (!board || board.width !== slot.width || board.height !== slot.height || board.thickness !== slot.thickness) {
    throw new Error(`The ${name} layout does not fit its panel slot`)
  }

  const accessoryIds = new Set(design.flatMap(element =>
    element.type === "source_component" && element.ftype === "subassembly" ? [element.source_component_id] : [],
  ))
  const retained = design.filter(element => /^(pcb_|source_|cad_|schematic_|system_block_)/.test(element.type) &&
    !/(?:_error|_warning|_project_metadata)$/.test(element.type) &&
    !(element.type === "cad_component" && !element.pcb_component_id) &&
    !("source_component_id" in element && element.source_component_id && accessoryIds.has(element.source_component_id)))
  const ids = new Set<string>()
  for (const element of retained) {
    const fields = element as unknown as Record<string, unknown>
    for (const field of [`${element.type}_id`, "subcircuit_id"]) {
      if (typeof fields[field] === "string") ids.add(fields[field])
    }
  }
  // Keep every electrical reference inside its independent module namespace.
  const namespaced = JSON.parse(JSON.stringify(retained), (_key, value: unknown) =>
    typeof value === "string" && ids.has(value) ? `${value}__${name}` : value) as AnyCircuitElement[]
  const boardSpace = namespaced.filter(element => element.type.startsWith("pcb_") || element.type === "cad_component")
  const boardIndependent = namespaced.filter(element => !element.type.startsWith("pcb_") && element.type !== "cad_component")
  const dx = slot.center.x - board.center.x
  const dy = slot.center.y - board.center.y
  const matrix = { a: 1, b: 0, c: 0, d: 1, e: dx, f: dy }
  const isBrepPour = (element: AnyCircuitElement) =>
    element.type === "pcb_copper_pour" && element.shape === "brep"
  const translated = transformPCBElements(boardSpace.filter(element => !isBrepPour(element)), matrix)
  // This utility version handles pads, traces and drills. The BREP pours
  // also need their world-coordinate outer and antipad rings translated.
  const pours = boardSpace.filter(isBrepPour).map(pour => {
    const translateRing = (ring: typeof pour.brep_shape.outer_ring) => ({
      ...ring,
      vertices: ring.vertices.map(vertex => ({ ...vertex, x: vertex.x + dx, y: vertex.y + dy })),
    })
    return {
      ...pour,
      brep_shape: {
        outer_ring: translateRing(pour.brep_shape.outer_ring),
        inner_rings: pour.brep_shape.inner_rings?.map(translateRing),
      },
    }
  })
  return [...boardIndependent, ...translated, ...pours] as AnyCircuitElement[]
}

function isOnBoardEdge({ x, y }: { x: number; y: number }, board: PcbBoard) {
  if (board.width === undefined || board.height === undefined) return false
  const tolerance = 1e-6
  const dx = Math.abs(x - board.center.x) - board.width / 2
  const dy = Math.abs(y - board.center.y) - board.height / 2
  return (Math.abs(dx) < tolerance && dy <= tolerance) ||
    (Math.abs(dy) < tolerance && dx <= tolerance)
}

export function assemblePanel(layout: AnyCircuitElement[], boards: RoutedBoards) {
  const slots = layout.filter(element => element.type === "pcb_board")
  const frame = layout.filter(element =>
    element.type === "pcb_panel" || element.type === "pcb_cutout" ||
    // Drill the board edge of each tab so the panel rails remain intact.
    (element.type === "pcb_hole" && element.pcb_hole_id.startsWith("panel_mouse_bite_") &&
      slots.some(slot => isOnBoardEdge(element, slot))),
  )
  if (slots.length !== panelOrder.length || !frame.some(element => element.type === "pcb_cutout")) {
    throw new Error("The panel is missing board slots or routed cutouts")
  }
  // Use the panel generator for the frame and toolpaths. Use the already
  // checked standalone copper for each slot, preserving route and drill data.
  const panel = [...frame, ...panelOrder.flatMap((name, index) => translateBoard(boards[name], slots[index], name))]
  return [...panel, ...checkCopperToCutoutClearance(panel)]
}
