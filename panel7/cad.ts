import { smallModel } from '../common'

// OBJ and STEP share a model ID. Offsets include the PCB land orientation.
const models: Record<string, [string, string, number, number, number, number]> = {
  "BMI270": ["C2836813", "1e27b85210a0453eb361fa5def23f788", 0, -2.5e-05, 8.9e-05, -0.21],
  "TMAG5273A1": ["C3716049", "229b69761e2c45dba6a83d8866dec72d", 0, 2.5e-05, -8.9e-05, -0.048939],
  "VEML3328": ["C509073", "4776902cb1f64947a912919142f47b73", 0, 0, 0, -0.03],
  "VCNL4040M3OE": ["C142526", "263d838dce3c462a9139718e05588e07", 270, 0, 0, -0.03],
  "INA260": ["C2155885", "b59f40f7d9804f4f87a352e4193ad8e9", 270, 0.0, 0.0, -0.6],
  "AS5600-ASOM": ["C79815", "7abc64c95a1a4a04a4ef38f9097c870b", 0, 1.3e-05, 0.0, 0.0],
}

const capacitors: Record<string, string> = { '100nF': 'C14663', '1uF': 'C15849' }

export function cadModel(part: string) {
  if (capacitors[part]) return smallModel(capacitors[part], 'C0603')
  const model = models[part]
  if (!model) return undefined
  const [id, uuid, pcbRotationOffset, x, y, z] = model
  const base = "https://modelcdn.tscircuit.com/easyeda_models/assets/" + id
  return {
    objUrl: base + ".obj?uuid=" + uuid,
    stepUrl: base + ".step?uuid=" + uuid,
    pcbRotationOffset,
    modelOriginPosition: { x, y, z },
  }
}
