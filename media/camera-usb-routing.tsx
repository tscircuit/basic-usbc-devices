const traces: [string, [number, number][]][] = [
  ["J_USB.DP1", [[-13.25,-14.17],[-13.25,-13.30],[-13.04,-13.09],[-12.25,-13.09],[-12.25,-14.17]]],
  ["J_USB.DM1", [[-12.75,-14.17],[-12.75,-15.01],[-12.96,-15.22],[-13.54,-15.22],[-13.75,-15.01],[-13.75,-14.17]]],
  ["J_USB.DP2", [[-12.25,-14.17],[-12.25,-13.09],[-12.05,-12.89],[-12.05,-12.1375]]],
  ["J_USB.DM2", [[-13.75,-14.17],[-13.75,-13.09],[-13.95,-12.89],[-13.95,-12.1375]]],
  ["U_ESD.pin6", [[-12.05,-12.1375],[-12.05,-9.8625]]],
  ["U_ESD.pin4", [[-13.95,-12.1375],[-13.95,-9.8625]]],
  ["U_ESD.pin1", [[-12.05,-9.8625],[-12.05,-8.73],[-12.7999,-7.9801],[-12.7999,-3.9075]]],
  ["U_ESD.pin3", [[-13.95,-9.8625],[-13.95,-8.73],[-13.2000,-7.9800],[-13.2000,-3.9075]]],
]

export function CameraUsbRouting({ x, y }: { x: number; y: number }) {
  return <autoroutingphase name="USB data pair" phaseIndex={1} connections={[...traces.map(([port]) => port), "U_MCU.USBHS_DP", "U_MCU.USBHS_DM"]}
    pcbTracePaths={traces.map(([connection, points]) => ({
      connection,
      route: points.map(([px,py]) => ({ route_type: "wire", x: px + x, y: py + y, layer: "top", width: 0.15 })),
    }))} />
}
