import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { runAllChecks } from "@tscircuit/checks"
import type { AnyCircuitElement } from "circuit-json"
import { cameraSize } from "./camera.circuit"
import { audioSize } from "./audio.circuit"
import { viaLimits } from "./via-limits"

const output = new URL("../output/", import.meta.url)
const cli = fileURLToPath(new URL("./node_modules/@tscircuit/cli/dist/cli/main.js", import.meta.url))
const expected = {
  camera: { ...cameraSize, sheet: "USB Camera", accessory: "J_CAMERA" },
  audio: { ...audioSize, sheet: "USB Audio", accessory: "J_SPK" },
}

async function readCircuit(name: string): Promise<AnyCircuitElement[]> {
  return JSON.parse(await readFile(new URL(name, output), "utf8"))
}

async function checkLayout(name: string, file: string, elements: AnyCircuitElement[]) {
  assert.deepEqual(elements.filter(({ type }) => type.endsWith("_error")), [], name)
  assert.ok(elements.some(({ type }) => type === "pcb_trace"), `${name} has no routed copper`)
  const vias = elements.filter(({ type }) => type === "pcb_via")
  assert.ok(vias.length, `${name} has no vias`)
  for (const via of vias) {
    assert.equal(via.hole_diameter, viaLimits.minViaHoleDiameter, via.pcb_via_id)
    assert.equal(via.outer_diameter, viaLimits.minViaPadDiameter, via.pcb_via_id)
  }
  for (const gerber of ["F_Cu.gbr", "In1_Cu.gbr", "In2_Cu.gbr", "B_Cu.gbr", "Edge_Cuts.gbr"]) {
    const content = await readFile(new URL(`${name}-gerbers/${gerber}`, output), "utf8")
    assert.ok(content.includes("M02*"), `${name}/${gerber} is incomplete`)
    if (gerber.endsWith("_Cu.gbr")) {
      const pads = [...content.matchAll(/ViaPad\*%\s*\n%ADD\d+C,([\d.]+)/g)]
      assert.deepEqual(new Set(pads.map(match => Number(match[1]))), new Set([viaLimits.minViaPadDiameter]), `${name}/${gerber}`)
    }
  }
  for (const drill of ["drill-L1-L4.drl", "drill_npth.drl"]) {
    const content = await readFile(new URL(`${name}-gerbers/${drill}`, output), "utf8")
    assert.ok(content.includes("M30"), `${name}/${drill} is incomplete`)
    if (drill === "drill-L1-L4.drl") {
      const tools = [...content.matchAll(/ViaDrill\s*\nT\d+C([\d.]+)/g)]
      assert.deepEqual(new Set(tools.map(match => Number(match[1]))), new Set([viaLimits.minViaHoleDiameter]), name)
    }
  }
  const result = spawnSync(process.execPath, [cli, "check", "shorts", fileURLToPath(new URL(file, output)), "--layer", "all"], { encoding: "utf8" })
  assert.equal(result.status, 0, result.stderr || result.stdout)
  assert.match(result.stdout, /No shorts detected/)
  console.log(`${name}: ${vias.length} checked vias, four copper layers, no shorts`)
}

for (const [name, { width, height, sheet, accessory }] of Object.entries(expected)) {
  const file = `${name}.circuit.json`
  const elements = await readCircuit(file)
  const boards = elements.filter(({ type }) => type === "pcb_board")
  assert.deepEqual(boards.map(board => [board.width, board.height, board.num_layers, board.thickness]), [[width, height, 4, 1.6]])
  const sheets = elements.filter(({ type }) => type === "schematic_sheet")
  assert.deepEqual(sheets.map(entry => entry.name), [sheet])
  assert.ok(elements.filter(({ type }) => type === "schematic_component").every(component => component.schematic_sheet_id === sheets[0].schematic_sheet_id))
  assert.deepEqual(elements.filter(({ type }) => type === "system_block_page").map(page => page.name), [name])
  const physical = elements.filter(({ type }) => type === "pcb_component")
  const placedIds = new Set(physical.map(part => part.source_component_id))
  const parts = elements.filter(({ type }) => type === "source_component")
    .filter(part => placedIds.has(part.source_component_id))
  assert.deepEqual(parts.filter(part => part.name?.startsWith("J_")).map(part => part.name).sort(), [accessory, "J_USB"].sort())
  assert.ok(parts.every(part => part.supplier_part_numbers?.jlcpcb?.length))
  const cad = elements.filter(({ type }) => type === "cad_component")
  assert.ok(physical.every(part => cad.some(model => model.pcb_component_id === part.pcb_component_id &&
    model.model_obj_url?.startsWith("https://modelcdn.tscircuit.com/easyeda_models/"))))
  assert.equal(cad.filter(model => !model.pcb_component_id && model.model_jscad).length, 2)
  const errors = (await runAllChecks(elements)).filter(({ type }) => type.endsWith("_error"))
  assert.deepEqual(errors, [], name)
  await checkLayout(name, file, elements)
}

const panelFile = "media-panel.viewer.circuit.json"
const panel = await readCircuit(panelFile)
const frames = panel.filter(({ type }) => type === "pcb_panel")
assert.equal(frames.length, 1)
assert.deepEqual([frames[0].width, frames[0].height].map(size => Number(size?.toFixed(1))), [104.2, 56.2])
assert.equal(panel.filter(({ type }) => type === "pcb_board").length, 2)
assert.equal(panel.filter(({ type }) => type === "pcb_cutout").length, 16)
assert.equal(panel.filter(element => element.type === "pcb_hole" && element.pcb_hole_id.startsWith("panel_mouse_bite_")).length, 40)
assert.deepEqual(panel.filter(({ type }) => type === "system_block_page").map(page => page.name).sort(), ["audio", "camera"])
assert.ok(panel.filter(({ type }) => type === "cad_component").every(model => model.pcb_component_id))
const sheets = await readCircuit("media-panel.schematics.circuit.json")
assert.deepEqual(sheets.filter(({ type }) => type === "schematic_sheet").map(sheet => sheet.name).sort(), ["USB Audio", "USB Camera"])
await checkLayout("media-panel", panelFile, panel)
