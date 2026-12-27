import { expect, test } from "bun:test"
import type { AnyCircuitElement } from "circuit-json"
import { smallRunParts } from "./components"
import { prepareJlcpcbPlacement } from "./placement"

const circuit: AnyCircuitElement[] = await Bun.file(import.meta.dir + "/../output/resetter-v3.circuit.json").json()

function source(json: AnyCircuitElement[], ref: string) {
  const part = json.find((e) => e.type === "source_component" && e.name === ref)
  if (part?.type !== "source_component") throw new Error("Missing part " + ref)
  return part
}

test("both BOMs derive rotations from the selected supplier footprint", () => {
  const volume = prepareJlcpcbPlacement(circuit)
  const small = prepareJlcpcbPlacement(circuit, smallRunParts)
  expect(source(volume.json, "Q2").supplier_part_numbers?.jlcpcb).toEqual(["C20634976"])
  expect(source(small.json, "Q2").supplier_part_numbers?.jlcpcb).toEqual(["C20917"])
  expect(source(volume.json, "J3").supplier_part_numbers?.jlcpcb).toEqual(["C2843967"])
  expect(source(small.json, "J3").supplier_part_numbers?.jlcpcb).toEqual(["C2843967"])
  for (const { rotations } of [volume, small]) {
    expect(rotations.size).toBe(51)
    expect(rotations.get("U6")).toBe(270)
    expect(rotations.get("Q2")).toBe(180)
  }
})

test("placement stops if pin 1 is missing or the BOM disagrees with the footprint", () => {
  const copy = structuredClone(circuit)
  const u6 = source(copy, "U6")
  const pcb = copy.find((e) => e.type === "pcb_component" && e.source_component_id === u6.source_component_id)
  if (pcb?.type !== "pcb_component") throw new Error("Missing U6 footprint")
  delete pcb.pin1_location
  expect(() => prepareJlcpcbPlacement(copy)).toThrow(/U6.*missing_pin1_location/)
  u6.supplier_part_numbers = { jlcpcb: ["C20917"] }
  expect(() => prepareJlcpcbPlacement(copy)).toThrow(/part number for U6/)
})
