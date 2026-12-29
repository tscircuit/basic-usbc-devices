// OBJ and STEP share a model ID. Offsets include the PCB land orientation.
const models: Record<string, [string, string, number, number, number, number]> = {
  "MLX90632": ["C7541116", "fed36c77af234c88ac4438aa031d765a", 0, 0.0, 0.275, -0.02],
  "VEML7700": ["C1850416", "10989c365deb427c83ad7f5b618a8102", 0, 0.0, -1.043, -1.0],
  "BMI270": ["C2836813", "1e27b85210a0453eb361fa5def23f788", 0, -2.5e-05, 8.9e-05, -0.21],
  "TMAG5273A1": ["C3716049", "229b69761e2c45dba6a83d8866dec72d", 0, 2.5e-05, -8.9e-05, -0.048939],
  "NAU7802": ["C2614351", "4032c2dd225248d78b434b8d8cc76e9d", 0, -1.3e-05, 0.0, -0.8625],
  "INA260": ["C2155885", "b59f40f7d9804f4f87a352e4193ad8e9", 270, 0.0, 0.0, -0.6],
  "AS5600-ASOM": ["C79815", "7abc64c95a1a4a04a4ef38f9097c870b", 0, 1.3e-05, 0.0, 0.0],
  "MAX31856": ["C2653162", "5377177da492449fa1a3111d646cac17", 0, -1.3e-05, 0.0, -0.069083],
  "10nF": ["C57112", "ac9b32e974bc448eab36b1293f859dcb", 0, 0.0, 0.0, -0.4],
  "100nF": ["C14663", "ac9b32e974bc448eab36b1293f859dcb", 0, 0.0, 0.0, -0.4],
  "1uF": ["C15849", "ac9b32e974bc448eab36b1293f859dcb", 0, 0.0, 0.0, -0.4],
  "4.7uF": ["C19666", "ac9b32e974bc448eab36b1293f859dcb", 0, 0.0, 0.0, -0.4],
  "47": ["C23182", "6bd5cd867e9542ebae21caaf5d2d4c4d", 90, -0.005, 0.0, -0.01],
  "100": ["C22775", "6bd5cd867e9542ebae21caaf5d2d4c4d", 90, -0.005, 0.0, -0.01],
  "10k": ["C25804", "6bd5cd867e9542ebae21caaf5d2d4c4d", 90, -0.005, 0.0, -0.01],
}

export function cadModel(part: string) {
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
