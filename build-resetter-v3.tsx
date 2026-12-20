import { drawAssembly } from "./resetter-v3/assembly"
import { Circuit } from "tscircuit"
import { convertCircuitJsonToPcbSvg, convertCircuitJsonToSchematicSvg } from "circuit-to-svg"
import { runAllChecks } from "@tscircuit/checks"
import { convertCircuitJsonToGerberFiles } from "circuit-json-to-gerber"
import { csv } from "./assembly-bom"
import { ResetterV3Board } from "./resetter-v3.circuit"
import { packages } from "./resetter-v3/components"

const circuit = new Circuit()
circuit.add(<ResetterV3Board />)
await circuit.renderUntilSettled()
const raw = circuit.getCircuitJson()
const prefix = "output/resetter-v3"
const parts = raw.filter((e) => e.type === "source_component" && e.ftype !== "simple_test_point")
const components = raw.filter((e) => e.type === "pcb_component")
const bom = new Map<string, { value: string; refs: string[] }>()
const placements: unknown[][] = [["Designator", "Mid X", "Mid Y", "Layer", "Rotation"]]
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
  const entry = bom.get(mpn) ?? { value: String(value ?? ""), refs: [] as string[] }
  entry.refs.push(part.name)
  bom.set(mpn, entry)
  populated.add(pcb.pcb_component_id)
  // For an edge connector the land-pattern bounding box is offset from the body.
  const { x, y } = pcb.footprint_origin ?? pcb.center
  placements.push([part.name, x.toFixed(4) + "mm", y.toFixed(4) + "mm", "Top", pcb.rotation ?? 0])
}
if (populated.size !== 80) throw new Error("Check population for V3")
const rows = [...bom].map(([mpn, { refs, value }]) => [mpn, packages[mpn], value, refs.join(","), refs.length])
await Bun.write(prefix + "-bom.csv", csv([["MPN", "Package", "Value", "Designators", "Quantity"], ...rows]))
await Bun.write(prefix + "-cpl.csv", csv(placements))

// The pinned exporter otherwise requests an inner solder mask film for a
// buried plane. Keep surface paste off probe pads and solder shell tabs by hand.
const json = raw.flatMap((e): typeof raw => {
  if (e.type === "pcb_copper_pour" && e.layer.startsWith("inner")) {
    return [{ ...e, covered_with_solder_mask: true }]
  }
  if (e.type !== "pcb_solder_paste") return [e]
  if (!e.pcb_smtpad_id || !populated.has(e.pcb_component_id ?? "")) return []
  // Four windows on the RP2040 exposed pad, ~65% area, 0.3 mm web.
  if (e.shape === "rect" && e.width === 3.1 && e.height === 3.1) {
    return [-1, 1].flatMap((x) =>
      [-1, 1].map((y) => ({
        ...e,
        pcb_solder_paste_id: e.pcb_solder_paste_id + "_" + (x + 1) + "_" + (y + 1),
        x: e.x + x * 0.775,
        y: e.y + y * 0.775,
        width: 1.25,
        height: 1.25,
      })),
    )
  }
  return [e]
})
const findings = json.filter((e) => e.type.endsWith("_error") || e.type.endsWith("_warning"))
const checks = await runAllChecks(json)
await Bun.write(prefix + ".checks.json", JSON.stringify({ render: findings, checks }, null, 2) + "\n")
const errors = [...findings, ...checks].filter((e) => e.type.endsWith("_error"))
if (errors.length) throw new Error(JSON.stringify(errors.slice(0, 3)))
console.log("V3C. Render and DRC errors", errors.length, "warnings", findings.length, checks.length)
await Bun.write(prefix + ".circuit.json", JSON.stringify(json) + "\n")
await Bun.write(prefix + ".pcb.svg", convertCircuitJsonToPcbSvg(json))
await Bun.write(prefix + ".schematic.svg", convertCircuitJsonToSchematicSvg(json, { width: 3200, height: 2263 }))
const plots = convertCircuitJsonToGerberFiles(json)
for (const [name, text] of Object.entries(plots)) {
  await Bun.write(prefix + "-gerbers/" + name, text)
}
await drawAssembly(json, prefix)
