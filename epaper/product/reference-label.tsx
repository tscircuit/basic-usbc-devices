// Keep references upright and move connector labels outside their bodies.
const offsets: Record<string, readonly [number, number]> = {
  J1: [6, 0], J2: [10, .9], U1: [5.5, 1], U5: [0, 2.8],
}
export function ReferenceLabel({name}: {name?: string}) {
  if (name === "SW1" || name === "SW2") return null
  const [pcbX, pcbY] = offsets[name ?? ""] ?? [0, 1.1]
  return <silkscreentext text={name ?? "{NAME}"} layer="top" pcbX={pcbX} pcbY={pcbY}
    pcbRotation={360} anchorAlignment="center" fontSize={0.7} />
}
