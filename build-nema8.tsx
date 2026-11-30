import { Circuit } from "tscircuit"
import { Nema8Board } from "./nema8.circuit"
import { mkdir, writeFile } from "node:fs/promises"
import {
  convertCircuitJsonToPcbSvg,
  convertCircuitJsonToSchematicSvg,
  convertCircuitJsonToStackedSchematicSheetsSvg,
} from "circuit-to-svg"
import { runAllChecks } from "@tscircuit/checks"

const circuit = new Circuit()
circuit.add(<Nema8Board />)
await circuit.renderUntilSettled()
const circuitJson = circuit.getCircuitJson()
const renderFindings = circuitJson.filter((element) =>
  element.type.endsWith("_error") || element.type.endsWith("_warning"),
)
const checks = await runAllChecks(circuitJson)

await mkdir("output", { recursive: true })
await writeFile("output/nema8.circuit.json", JSON.stringify(circuitJson, null, 2))
await writeFile("output/nema8.checks.json", JSON.stringify({ render: renderFindings, checks }, null, 2))
await writeFile("output/nema8.pcb.svg", convertCircuitJsonToPcbSvg(circuitJson))
for (const layer of ["top", "bottom"] as const) {
  await writeFile(`output/nema8.${layer}.pcb.svg`, convertCircuitJsonToPcbSvg(circuitJson, { layer }))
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

// Preserve the published board's advisory warnings in the report and console.
// Electrical and layout errors stop the build, as they do in tsci build.
const findings = [...renderFindings, ...checks]
for (const finding of findings) {
  if ("message" in finding) console.log(`${finding.type}: ${finding.message}`)
}
if (findings.some((finding) => finding.type.endsWith("_error"))) process.exitCode = 1
