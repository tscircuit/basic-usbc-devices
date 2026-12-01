import { SOLVERS } from "@tscircuit/core"
import { viaLimits } from "./via-limits"

type Trace = ReturnType<InstanceType<typeof SOLVERS.AutoroutingPipelineSolver9_PreloadedTraceGraph>["getOutputSimplifiedPcbTraces"]>[number]

type RoutingInput = ConstructorParameters<typeof SOLVERS.AutoroutingPipelineSolver9_PreloadedTraceGraph>[0]
type RoutePoint = { x: number; y: number }
export const routeCamera = (bypassPads: readonly [RoutePoint, RoutePoint]) =>
  (input: RoutingInput) => routeMedia(input, 0.48, bypassPads)
export const routeAudio = (input: RoutingInput) => routeMedia(input, viaLimits.minViaPadDiameter)

async function routeMedia(input: RoutingInput, viaKeepoutDiameter: number, bypassPads?: readonly [RoutePoint, RoutePoint]) {
  // Treat the authored, top-layer USB pair as occupied copper in the remaining phase.
  const locked = (input.traces ?? []).flatMap(trace => trace.route.flatMap((a, index) => {
    const b = trace.route[index + 1]
    if (a.route_type !== "wire" || b?.route_type !== "wire" || a.layer !== b.layer) return []
    return [{
      type: "rect" as const, layers: [a.layer], connectedTo: [],
      center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      width: Math.hypot(b.x - a.x, b.y - a.y) + a.width, height: a.width,
      ccwRotationDegrees: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI,
    }]
  }))
  const solver = new SOLVERS.AutoroutingPipelineSolver9_PreloadedTraceGraph({
    ...input, defaultObstacleMargin: 0.18, obstacles: [...input.obstacles, ...locked],
    minViaDiameter: viaKeepoutDiameter, minViaPadDiameter: viaKeepoutDiameter, min_via_pad_diameter: viaKeepoutDiameter,
  }, { effort: 1 })
  await solver.solveAsync()
  if (solver.failed) throw new Error(solver.error || "Media routing failed")
  // The camera translator bypass branch only carries capacitor current. Keep its
  // escape at signal width through the gap beside the control buffer's ground trace.
  const atPad = (point: Trace["route"][number] | undefined, pad: RoutePoint) =>
    point?.route_type === "wire" && point.layer === "top" && Math.hypot(point.x - pad.x, point.y - pad.y) < 0.025
  // Reserve extra routing space before writing the specified fabrication apertures.
  const traces = solver.getOutputSimplifiedPcbTraces().map(trace => {
    const start = trace.route[0]
    const end = trace.route.at(-1)
    const isBypass = bypassPads && (atPad(start, bypassPads[0]) && atPad(end, bypassPads[1]) ||
      atPad(start, bypassPads[1]) && atPad(end, bypassPads[0]))
    return {
      ...trace, route: trace.route.map(point => {
        if (point.route_type === "via") return {
          ...point, via_diameter: viaLimits.minViaPadDiameter, via_hole_diameter: viaLimits.minViaHoleDiameter,
        }
        if (isBypass && point.route_type === "wire") return { ...point, width: 0.15 }
        return point
      }),
    }
  })
  let complete: ((result: { traces: Trace[] }) => void) | undefined
  return {
    input, isRouting: false,
    on(event: string, callback: typeof complete) { if (event === "complete") complete = callback },
    start() { complete?.({ traces }) },
    stop() {},
    solveSync() { return traces },
  }
}
