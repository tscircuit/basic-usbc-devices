import { mkdir, writeFile } from "node:fs/promises"
import type { AnyCircuitElement } from "circuit-json"
import { convertCircuitJsonToGerberFiles } from "circuit-json-to-gerber"
import { RootCircuit } from "@tscircuit/core"
import Camera from "./camera.circuit"
import Audio from "./audio.circuit"

const output = new URL("../output/panel4-build/", import.meta.url)
const fabrication = new URL("../dist/media/", import.meta.url)

async function render(element: React.ReactElement) {
  const circuit = new RootCircuit()
  circuit.add(element)
  await circuit.renderUntilSettled()
  return circuit.getCircuitJson()
}

function circuitJson(elements: AnyCircuitElement[]) {
  return "[\n" + elements.map(element => "  " + JSON.stringify(element)).join(",\n") + "\n]\n"
}

async function writeDesign(name: "camera" | "audio", elements: AnyCircuitElement[]) {
  const issues = elements.filter(({ type }) => /_(error|warning)$/.test(type))
  const errors = issues.filter(({ type }) => type.endsWith("_error"))
  if (errors.length) throw new Error(`${name} render failed: ${JSON.stringify(errors)}`)

  await writeFile(new URL(`${name}.circuit.json`, output), circuitJson(elements))

  const gerberDirectory = new URL(`${name}-gerbers/`, fabrication)
  await mkdir(gerberDirectory, { recursive: true })
  const gerbers = convertCircuitJsonToGerberFiles(elements, { flip_y_axis: false })
  for (const [file, content] of Object.entries(gerbers)) {
    await writeFile(new URL(file, gerberDirectory), content)
  }
  console.log(`${name}: ${elements.filter(({ type }) => type === "pcb_via").length} vias, ${issues.length} render warnings`)
}

await mkdir(output, { recursive: true })
await writeDesign("camera", await render(<Camera />))
await writeDesign("audio", await render(<Audio />))
