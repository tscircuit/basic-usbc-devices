import { smallModel } from '../common'

// OBJ and STEP share a model ID. Offsets include the PCB land orientation.
const models: Record<string, [string, string, number, number, number, number]> = {
  "BMI270": ["C2836813", "1e27b85210a0453eb361fa5def23f788", 0, -2.5e-05, 8.9e-05, -0.21],
  "TMAG5273A1": ["C3716049", "229b69761e2c45dba6a83d8866dec72d", 0, 2.5e-05, -8.9e-05, -0.048939],
  "NAU7802": ["C2614351", "4032c2dd225248d78b434b8d8cc76e9d", 0, -1.3e-05, 0.0, -0.8625],
  "INA260": ["C2155885", "b59f40f7d9804f4f87a352e4193ad8e9", 270, 0.0, 0.0, -0.6],
  "AS5600-ASOM": ["C79815", "7abc64c95a1a4a04a4ef38f9097c870b", 0, 1.3e-05, 0.0, 0.0],
}

const capacitors: Record<string, string> = { '100nF': 'C14663', '1uF': 'C15849' }
const resistors: Record<string, string> = { '47': 'C23182' }

export function cadModel(part: string) {
  if (capacitors[part]) return smallModel(capacitors[part], 'C0603')
  if (resistors[part]) return {
    ...smallModel(resistors[part], 'R0603'),
    modelOriginPosition: { x: -0.005, y: 0, z: -0.01 },
  }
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
