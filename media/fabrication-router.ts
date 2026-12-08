import { SOLVERS } from "@tscircuit/core"
import { viaLimits } from "./via-limits"

type Trace = ReturnType<InstanceType<typeof SOLVERS.AutoroutingPipelineSolver9_PreloadedTraceGraph>["getOutputSimplifiedPcbTraces"]>[number]

type RoutingInput = ConstructorParameters<typeof SOLVERS.AutoroutingPipelineSolver9_PreloadedTraceGraph>[0]
type RoutePoint = { x: number; y: number }
type TraceWidthLimit = { pads: readonly [RoutePoint, RoutePoint?]; maxWidth: number }
export const routeCamera = (traceWidthLimits: readonly TraceWidthLimit[]) =>
  (input: RoutingInput) => routeMedia(input, 0.48, traceWidthLimits)
export const routeAudio = (input: RoutingInput) => routeMedia(input, 0.50)

async function routeMedia(input: RoutingInput, viaKeepoutDiameter: number, traceWidthLimits: readonly TraceWidthLimit[] = []) {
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
  // Match the authored width limits to the copper lands at each branch endpoint.
  const atPad = (point: Trace["route"][number] | undefined, pad: RoutePoint) =>
    point?.route_type === "wire" && point.layer === "top" && Math.hypot(point.x - pad.x, point.y - pad.y) < 0.025
  // Reserve extra routing space before writing the specified fabrication apertures.
  const traces = solver.getOutputSimplifiedPcbTraces().map(trace => {
    const start = trace.route[0]
    const end = trace.route.at(-1)
    const limit = traceWidthLimits.find(({ pads: [first, second] }) =>
      (atPad(start, first) && (!second || atPad(end, second))) ||
      (atPad(end, first) && (!second || atPad(start, second))))
    return {
      ...trace, route: trace.route.map(point => {
        if (point.route_type === "via") return {
          ...point, via_diameter: viaLimits.minViaPadDiameter, via_hole_diameter: viaLimits.minViaHoleDiameter,
        }
        if (limit && point.route_type === "wire" && point.width > limit.maxWidth) return { ...point, width: limit.maxWidth }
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
