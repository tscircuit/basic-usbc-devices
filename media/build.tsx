import { mkdir, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import type { AnyCircuitElement } from "circuit-json"
import { convertCircuitJsonToGerberFiles } from "circuit-json-to-gerber"
import { convertCircuitJsonToPcbSvg, convertCircuitJsonToSchematicSvg } from "circuit-to-svg"
import { RootCircuit } from "@tscircuit/core"
import Camera from "./camera.circuit"
import Audio from "./audio.circuit"
import MediaPanel from "./media-panel.circuit"
import { assemblePanel } from "./assemble-panel"
import { systemDiagram } from "./system-diagrams"

const output = fileURLToPath(new URL("../output/", import.meta.url))

async function render(element: React.ReactElement) {
  const circuit = new RootCircuit()
  circuit.add(element)
  await circuit.renderUntilSettled()
  return circuit.getCircuitJson()
}

async function writeArtifact(name: string, content: string) {
  const path = join(output, name)
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, content)
}

function circuitJson(elements: AnyCircuitElement[]) {
  return "[\n" + elements.map(element => "  " + JSON.stringify(element)).join(",\n") + "\n]\n"
}

async function writeDesign(name: "camera" | "audio" | "media-panel", elements: AnyCircuitElement[]) {
  const issues = elements.filter(({ type }) => /_(error|warning)$/.test(type))
  const errors = issues.filter(({ type }) => type.endsWith("_error"))
  if (errors.length) throw new Error(`${name} render failed: ${JSON.stringify(errors)}`)

  const panel = name === "media-panel"
  await writeArtifact(`${name}${panel ? ".viewer" : ""}.circuit.json`, circuitJson(elements))
  await writeArtifact(`${name}.checks.json`, JSON.stringify(issues, null, 2) + "\n")
  await writeArtifact(`${name}.pcb.svg`, convertCircuitJsonToPcbSvg(elements))
  if (panel) {
    const sheets = elements.filter(({ type }) => /^(schematic_|source_)/.test(type))
    await writeArtifact(`${name}.schematics.circuit.json`, circuitJson(sheets))
  } else {
    await writeArtifact(`${name}.schematic.svg`, convertCircuitJsonToSchematicSvg(elements))
    await writeArtifact(`${name}.system-diagram.svg`, systemDiagram(name))
  }

  const gerbers = convertCircuitJsonToGerberFiles(elements, { flip_y_axis: false })
  for (const [file, content] of Object.entries(gerbers)) {
    await writeArtifact(`${name}-gerbers/${file}`, content)
  }
  console.log(`${name}: ${elements.filter(({ type }) => type === "pcb_via").length} vias, ${issues.length} render warnings`)
}

const camera = await render(<Camera />)
await writeDesign("camera", camera)
const audio = await render(<Audio />)
await writeDesign("audio", audio)
const frame = await render(<MediaPanel routing={false} outlinesOnly />)
await writeDesign("media-panel", assemblePanel(frame, { camera, audio }))
