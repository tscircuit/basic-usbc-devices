import { pcb_pin1_location, type AnyCircuitElement } from "circuit-json"
import { convertCircuitJsonToPickAndPlaceRows } from "circuit-json-to-pnp-csv"
import { supplier } from "./components"
import snapshot from "./supplier-pin1.json"

const locations: Record<string, string> = snapshot

export function prepareJlcpcbPlacement(circuit: AnyCircuitElement[], substitutions: Record<string, string> = {}) {
  const selected = circuit.map((e): AnyCircuitElement => {
    if (e.type !== "source_component") return e
    const mpn = substitutions[e.name]
    if (!mpn) return e
    return {
      ...e,
      manufacturer_part_number: mpn,
      supplier_part_numbers: { ...e.supplier_part_numbers, jlcpcb: [supplier[mpn]] },
    }
  })
  const sources = new Map(selected.filter((e) => e.type === "source_component").map((e) => [e.source_component_id, e]))
  const json = selected.map((e): AnyCircuitElement => {
    if (e.type !== "pcb_component" || e.do_not_place) return e
    const part = sources.get(e.source_component_id)
    // Manually placed vias also have PCB components.
    if (!part || part.ftype === "simple_test_point") return e
    const mpn = part.manufacturer_part_number
    const sku = part.supplier_part_numbers?.jlcpcb?.[0]
    if (!mpn || !sku || sku !== supplier[mpn]) {
      throw new Error("Check JLCPCB part number for " + part.name)
    }
    const location = pcb_pin1_location.safeParse(locations[sku])
    if (!location.success) throw new Error(`Missing JLCPCB pin 1 for ${part.name} (${sku})`)
    return {
      ...e,
      supplier_pin1_location_map: { ...e.supplier_pin1_location_map, jlcpcb: location.data },
    }
  })
  const rows = convertCircuitJsonToPickAndPlaceRows(json, { supplier: "jlcpcb", requireSupplierRotation: true })
  const rotations = new Map(rows.map((row) => [row.designator, row.rotation]))
  return { json, rotations }
}
