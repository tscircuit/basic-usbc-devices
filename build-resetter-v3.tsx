import { drawAssembly } from "./resetter-v3/assembly"
import { Circuit } from "tscircuit"
import { convertCircuitJsonToPcbSvg, convertCircuitJsonToSchematicSvg } from "circuit-to-svg"
import { runAllChecks } from "@tscircuit/checks"
import { convertCircuitJsonToGerberFiles } from "circuit-json-to-gerber"
import { csv } from "./assembly-bom"
import { ResetterV3Board } from "./resetter-v3.circuit"
import { packages, smallRunParts, supplier } from "./resetter-v3/components"

const circuit = new Circuit()
circuit.add(<ResetterV3Board />)
await circuit.renderUntilSettled()
const raw = circuit.getCircuitJson()
const prefix = "output/resetter-v3"
const parts = raw.filter((e) => e.type === "source_component" && e.ftype !== "simple_test_point")
const components = raw.filter((e) => e.type === "pcb_component")
type Bom = Map<string, { value: string; refs: string[] }>
const volume: Bom = new Map()
const small: Bom = new Map()
const placements: unknown[][] = [["Designator", "Mid X", "Mid Y", "Layer", "Rotation"]]
// JLCPCB measures rotation relative to its component library. Our TSX
// patterns start with pin 1 at top left for each of these packages.
// BL = pin 1 at bottom left in the library, BR = bottom right.
const jlcOffsets: Record<string, number> = {
  ESTVS2200DRVR: 270, // BL, C42400188
  TMUX1574PWR: 270, // BL
  TMUX1072DGSR: 270, // BL
  CH552T: 270, // BL
  "XC6206P332MR-G": 180, // BR
  "USBLC6-4SC6Y-ES": 180, // BR
  AO3400: 180, // BR
  AO3400A: 180, // BR
}
// The TSX origin is the connector body center. JLCPCB's footprint origins
// are closer to the contact row. Align the four plated slots and the two
// locating pegs in local coordinates, then rotate into board coordinates.
const jlcInwardMm: Record<string, number> = {
  "GT-USB-7010AN": 1.2975, // C963370
  "GT-USB-7010ASV": 1.325, // C2988369
}
const jlcPlacements = [placements[0]]
const smallJlcPlacements = [placements[0]]
const populated = new Set<string>()
for (const part of parts) {
  if (part.type !== "source_component") continue
  const mpn = part.manufacturer_part_number
  const pcb = components.find((e) => e.source_component_id === part.source_component_id)
  if (!mpn || !packages[mpn] || !pcb) throw new Error("Missing data for " + part.name)
  const value =
    "display_resistance" in part
      ? part.display_resistance
      : "display_capacitance" in part
        ? part.display_capacitance
        : ""
  const add = (bom: Bom, choice: string) => {
    if (!supplier[choice] || packages[choice] !== packages[mpn]) {
      throw new Error("Missing supplier or incompatible footprint for " + choice)
    }
    const entry = bom.get(choice) ?? { value: String(value ?? ""), refs: [] as string[] }
    entry.refs.push(part.name)
    bom.set(choice, entry)
  }
  add(volume, mpn)
  add(small, smallRunParts[part.name] ?? mpn)
  populated.add(pcb.pcb_component_id)
  // For an edge connector the land-pattern bounding box is offset from the body.
  const { x, y } = pcb.footprint_origin ?? pcb.center
  const center = [part.name, x.toFixed(4) + "mm", y.toFixed(4) + "mm", "Top"]
  const angle = pcb.rotation ?? 0
  placements.push([...center, angle])
  const jlcRow = (choice: string) => {
    const localY = jlcInwardMm[choice] ?? 0
    if (localY && angle % 90) throw new Error("Check edge connector orientation")
    const radians = angle * Math.PI / 180
    const midX = x - localY * Math.round(Math.sin(radians))
    const midY = y + localY * Math.round(Math.cos(radians))
    const rotation = (angle + (jlcOffsets[choice] ?? 0) + 360) % 360
    return [part.name, midX.toFixed(4) + "mm", midY.toFixed(4) + "mm", "Top", rotation]
  }
  jlcPlacements.push(jlcRow(mpn))
  smallJlcPlacements.push(jlcRow(smallRunParts[part.name] ?? mpn))
}
if (populated.size !== 50) throw new Error("Check population for V3")
for (const [suffix, bom] of [["-bom", volume], ["-small-bom", small]] as const) {
  const rows = [...bom].map(([mpn, { refs, value }]) =>
    [mpn, packages[mpn], value, refs.join(","), refs.length, supplier[mpn]])
  await Bun.write(prefix + suffix + ".csv", csv([["MPN", "Package", "Value", "Designators", "Quantity", "LCSC"], ...rows]))
}
await Bun.write(prefix + "-cpl.csv", csv(placements))
await Bun.write(prefix + "-jlc-cpl.csv", csv(jlcPlacements))
await Bun.write(prefix + "-small-jlc-cpl.csv", csv(smallJlcPlacements))

// The pinned exporter otherwise requests an inner solder mask film for a
// buried plane. Keep surface paste off probe pads and solder shell tabs by hand.
const json = raw.flatMap((e): typeof raw => {
  if (e.type === "pcb_copper_pour" && e.layer.startsWith("inner")) {
    return [{ ...e, covered_with_solder_mask: true }]
  }
  if (e.type !== "pcb_solder_paste") return [e]
  if (!e.pcb_smtpad_id || !populated.has(e.pcb_component_id ?? "")) return []
  return [e]
})
const findings = json.filter((e) => e.type.endsWith("_error") || e.type.endsWith("_warning"))
const checks = await runAllChecks(json)
await Bun.write(prefix + ".checks.json", JSON.stringify({ render: findings, checks }, null, 2) + "\n")
const errors = [...findings, ...checks].filter((e) => e.type.endsWith("_error"))
if (errors.length) throw new Error(JSON.stringify(errors.slice(0, 3)))
console.log("V3D. Render and DRC errors", errors.length, "warnings", findings.length, checks.length)
await Bun.write(prefix + ".circuit.json", JSON.stringify(json) + "\n")
await Bun.write(prefix + ".pcb.svg", convertCircuitJsonToPcbSvg(json))
await Bun.write(prefix + ".schematic.svg", convertCircuitJsonToSchematicSvg(json, { width: 3200, height: 2263 }))
const plots = convertCircuitJsonToGerberFiles(json)
for (const [name, text] of Object.entries(plots)) {
  await Bun.write(prefix + "-gerbers/" + name, text)
}
await drawAssembly(json, prefix)
