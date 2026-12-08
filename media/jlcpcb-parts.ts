import parts from "./jlcpcb-parts.json"

type PartKind = keyof typeof parts
type CatalogPart = {
  manufacturerPartNumber: string
  supplierNumber: string
  asset: string
  rotation: number
  origin: { x: number; y: number; z: number }
  stepAsset?: string
}

const catalog: Record<PartKind, Record<string, CatalogPart>> = parts
const modelDirectory = "https://modelcdn.tscircuit.com/easyeda_models/assets"

export function catalogProps(kind: PartKind, key: string) {
  const part = catalog[kind][key]
  if (!part) throw new Error(`Missing JLCPCB import for ${kind} ${key}`)

  // Pin the capacitor model to the exact EasyEDA mesh used for the alignment.
  const objAsset = part.asset === "C1779.obj"
    ? "C1779.obj?uuid=b87ab0c5465a48b3a1c9a6dac8d30bc5"
    : part.asset

  return {
    manufacturerPartNumber: part.manufacturerPartNumber,
    supplierPartNumbers: { jlcpcb: [part.supplierNumber] },
    cadModel: {
      objUrl: `${modelDirectory}/${objAsset}`,
      stepUrl: part.stepAsset ? `${modelDirectory}/${part.stepAsset}` : undefined,
      pcbRotationOffset: part.rotation,
      modelOriginPosition: part.origin,
    },
  }
}
