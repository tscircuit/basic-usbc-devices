import { addLegPaste } from "./leg-paste"
import { prepareJlcpcbPlacement } from "./resetter-v3/placement"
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
const rendered = circuit.getCircuitJson()
const { json: raw, rotations } = prepareJlcpcbPlacement(rendered)
const { rotations: smallRotations } = prepareJlcpcbPlacement(rendered, smallRunParts)
const prefix = "output/resetter-v3"
const parts = raw.filter((e) => e.type === "source_component" && e.ftype !== "simple_test_point")
const components = raw.filter((e) => e.type === "pcb_component")
type Bom = Map<string, { value: string; refs: string[] }>
const volume: Bom = new Map()
const small: Bom = new Map()
const placements: unknown[][] = [["Designator", "Mid X", "Mid Y", "Layer", "Rotation"]]
// The TSX origin is the connector body center. JLCPCB's footprint origins
// are closer to the contact row. Align the four plated slots and the two
// locating pegs in local coordinates, then rotate into board coordinates.
const jlcInwardMm: Record<string, number> = {
  "GT-USB-7010C": 1.2975, // C2843967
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
  const jlcRow = (choice: string, rotation: number | undefined) => {
    if (rotation === undefined) throw new Error("Missing JLCPCB rotation for " + part.name)
    const localY = jlcInwardMm[choice] ?? 0
    if (localY && angle % 90) throw new Error("Check edge connector orientation")
    const radians = angle * Math.PI / 180
    const midX = x - localY * Math.round(Math.sin(radians))
    const midY = y + localY * Math.round(Math.cos(radians))
    return [part.name, midX.toFixed(4) + "mm", midY.toFixed(4) + "mm", "Top", rotation]
  }
  jlcPlacements.push(jlcRow(mpn, rotations.get(part.name)))
  smallJlcPlacements.push(jlcRow(smallRunParts[part.name] ?? mpn, smallRotations.get(part.name)))
}
if (populated.size !== 51) throw new Error("Check population for V3")
for (const [suffix, bom] of [["-bom", volume], ["-small-bom", small]] as const) {
  const rows = [...bom].map(([mpn, { refs, value }]) =>
    [mpn, packages[mpn], value, refs.join(","), refs.length, supplier[mpn]])
  await Bun.write(prefix + suffix + ".csv", csv([["MPN", "Package", "Value", "Designators", "Quantity", "LCSC"], ...rows]))
}
await Bun.write(prefix + "-cpl.csv", csv(placements))
await Bun.write(prefix + "-jlc-cpl.csv", csv(jlcPlacements))
await Bun.write(prefix + "-small-jlc-cpl.csv", csv(smallJlcPlacements))

// The pinned exporter otherwise requests an inner solder mask film for a
// buried plane. Keep surface paste off probe pads. The four shell
// legs of each USB socket get paste, so they are soldered in the oven.
const json = addLegPaste(raw as any[]).flatMap((e: any): any => {
  if (e.type === "pcb_copper_pour" && e.layer.startsWith("inner")) {
    return [{ ...e, covered_with_solder_mask: true }]
  }
  if (e.type !== "pcb_solder_paste") return [e]
  const shellLeg = !e.pcb_smtpad_id && e.shape === "rotated_pill" && e.layer === "top"
  if ((!e.pcb_smtpad_id && !shellLeg) || !populated.has(e.pcb_component_id ?? "")) return []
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
