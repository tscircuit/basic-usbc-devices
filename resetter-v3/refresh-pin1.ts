import { analyzePcbPin1Location } from "@tscircuit/circuit-json-util"
import { EasyEdaJsonSchema, convertEasyEdaJsonToCircuitJson, fetchEasyEDAComponent } from "easyeda"
import { anodeFirst, packages, supplier } from "./components"

// Regenerate the offline snapshot from the unrotated supplier footprints.
// A cached directory can contain the original easy-Cxxxx.json API responses.
const directory = process.argv[2]
const locations: Record<string, string> = {}
for (const [mpn, sku] of Object.entries(supplier)) {
  const raw = directory
    ? (await Bun.file(`${directory}/easy-${sku}.json`).json()).result
    : await fetchEasyEDAComponent(sku, { includeModelMetadata: false })
  if (raw.lcsc?.number !== sku) throw new Error("Unexpected supplier part for " + sku)
  const cad = convertEasyEdaJsonToCircuitJson(EasyEdaJsonSchema.parse(raw))
  const pads = cad.filter((e) => e.type === "pcb_smtpad")
  let location = analyzePcbPin1Location(cad)
  if (packages[mpn] === "USBC") {
    // The numbered shell tabs differ between suppliers. The TSX footprint
    // starts at the A1/B12 ground contact and proceeds toward A4/B9.
    const ports = cad.filter((e) => e.type === "source_port")
    const contacts = ["A1B12", "A4B9"].map((label, i) => {
      const port = ports.find((p) => p.port_hints?.includes(label))
      if (!port?.pin_number) throw new Error(`Missing contact ${label} for ${sku}`)
      const pad = pads.find((p) => p.port_hints?.includes("pin" + port.pin_number))
      if (!pad) throw new Error(`Missing ${label} for ${sku}`)
      return { ...pad, port_hints: ["pin" + (i + 1)] }
    })
    location = analyzePcbPin1Location(contacts)
  }
  if (sku === "C2864845") {
    // The RPW10 L-shaped corner and its neighbor differ by 0.01 mm in X.
    // Align the columns to a 0.05 mm grid for orientation analysis only.
    const snap = (x: number) => Math.round(x * 20) / 20
    location = analyzePcbPin1Location(pads.map((p) => p.shape === "polygon"
      ? { ...p, points: p.points.map((v) => ({ ...v, x: snap(v.x) })) }
      : { ...p, x: snap(p.x) }))
  }
  if (packages[mpn] === "SMA" || packages[mpn] === "LED0603") {
    const pin1 = pads.find((p) => p.port_hints?.includes("pin1"))
    const polarity = anodeFirst(mpn) ? "anode" : "cathode"
    if (!pin1?.port_hints?.includes(polarity)) throw new Error(`Check ${sku} pin 1 polarity`)
  }
  if (!location) throw new Error(`Cannot determine pin 1 for ${mpn} (${sku})`)
  locations[sku] = location
}
await Bun.write(import.meta.dir + "/supplier-pin1.json", JSON.stringify(locations, null, 2) + "\n")
