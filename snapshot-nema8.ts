import { mkdir, readFile, writeFile, copyFile } from "node:fs/promises"
import type { AnyCircuitElement } from "circuit-json"
import {
  convertCircuitJsonToPcbSvg,
  convertCircuitJsonToSchematicSvg,
  convertCircuitJsonToStackedSchematicSheetsSvg,
} from "circuit-to-svg"
import { Resvg } from "@resvg/resvg-js"
import { runAllChecks } from "@tscircuit/checks"

const circuitJson: AnyCircuitElement[] = JSON.parse(
  await readFile("dist/nema8/circuit.json", "utf8"),
)
const errors = circuitJson.filter((element) => element.type.endsWith("_error"))
if (errors.length) throw new Error(`NEMA8 build contains ${errors.length} errors`)
const checks = await runAllChecks(circuitJson)
if (checks.some((finding) => finding.type.endsWith("_error"))) {
  throw new Error("NEMA8 generated circuit failed design checks")
}

await mkdir("output", { recursive: true })
await writeFile("output/nema8.circuit.json", JSON.stringify(circuitJson, null, 2))
await writeFile(
  "output/nema8.checks.json",
  JSON.stringify({
    render: circuitJson.filter((element) => element.type.endsWith("_warning")),
    checks,
  }, null, 2),
)

for (const layer of ["top", "bottom"] as const) {
  const pcbSvg = convertCircuitJsonToPcbSvg(circuitJson, { layer })
  await writeFile(`output/nema8.${layer}.pcb.svg`, pcbSvg)
  await writeFile(
    `output/nema8.${layer}.pcb.png`,
    new Resvg(pcbSvg, { fitTo: { mode: "width", value: 1400 } }).render().asPng(),
  )
}

await writeFile(
  "output/nema8.schematic.svg",
  convertCircuitJsonToStackedSchematicSheetsSvg(circuitJson),
)
for (const sheet of circuitJson.filter((element) => element.type === "schematic_sheet")) {
  await writeFile(
    `output/nema8.${sheet.name}.schematic.svg`,
    convertCircuitJsonToSchematicSvg(circuitJson, { schematicSheetId: sheet.schematic_sheet_id }),
  )
}
await copyFile("dist/nema8/3d.png", "output/nema8.3d.png")
console.log("Wrote NEMA8 PCB, three-sheet schematic, and 3D snapshots")
