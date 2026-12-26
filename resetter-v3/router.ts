import { copper } from "./routing"

type Connection = {
  name: string
  netConnectionName?: string
  source_trace_id?: string
  pointsToConnect: { x: number; y: number }[]
}

// Bind routes to the live circuit by a pad on each net, independent of ID order.
// Reject changed anchors or unmatched nets before the copper pour phase.
export function createRouter() {
  return async (input: { connections: Connection[] }): Promise<any> => {
    const matched = new Set<string>()
    const traces: {
      type: string
      pcb_trace_id: string
      connection_name: string
      source_trace_id: string
      route: object[]
    }[] = []
    for (const [net, group] of Object.entries(copper)) {
      const [x, y] = group.anchor
      const connection = input.connections.find(
        (c) => !c.netConnectionName && c.pointsToConnect.some((p) => Math.hypot(p.x - x, p.y - y) < 1e-5),
      )
      if (!connection || matched.has(connection.name)) throw new Error("Check placement and routing for " + net)
      matched.add(connection.name)
      const id = connection.source_trace_id ?? connection.name
      for (const layer of ["top", "inner2", "bottom"] as const) {
        for (const [width, ...coords] of group[layer] ?? []) {
          if (coords.length < 4 || coords.length % 2) throw new Error("Invalid path for " + net)
          // End a trace at every intermediate land so both PCB ports are explicit.
          let path: { route_type: string; x: number; y: number; width: number; layer: string }[] = []
          for (let i = 0; i < coords.length; i += 2) {
            const x = coords[i],
              y = coords[i + 1]
            const point = { route_type: "wire", x, y, width, layer }
            path.push(point)
            if (path.length < 2) continue
            if (i + 2 < coords.length && !connection.pointsToConnect.some((p) => Math.hypot(p.x - x, p.y - y) < 0.04))
              continue
            const route: object[] = [...path]
            // An escape into an internal plane ends at its through via. The
            // standalone via owns the drill and all four physical annuli.
            const plane =
              net === "GND" ? "inner1" : ["CTRL_3V3", "VBUS_IN", "VBUS_OUT"].includes(net) ? "inner2" : null
            if (layer === "top" && plane) {
              for (const end of [path[0], point]) {
                const hole = group.vias?.find(([vx, vy]) => Math.hypot(vx - end.x, vy - end.y) < 0.001)
                if (!hole) continue
                const [vx, vy, outer_diameter, hole_diameter] = hole
                const via = {
                  route_type: "via",
                  x: vx,
                  y: vy,
                  outer_diameter,
                  hole_diameter,
                  layers: ["top", "inner1", "inner2", "bottom"],
                }
                if (end === point) route.push({ ...via, from_layer: layer, to_layer: plane })
                else route.unshift({ ...via, from_layer: plane, to_layer: layer })
              }
            }
            traces.push({
              type: "pcb_trace",
              pcb_trace_id: "v3_" + traces.length,
              connection_name: id,
              source_trace_id: id,
              route,
            })
            path = [point]
          }
        }
      }
    }
    // Crystal constraints are also supplied as single-port subpaths of XIN
    // and XTAL_OUT. Their length and via limits are checked in verify.py.
    for (const c of input.connections) {
      if (!matched.has(c.netConnectionName ?? c.name)) throw new Error("Unrouted V3 connection " + c.name)
    }
    const handlers: Record<string, (event: unknown) => void> = {}
    return {
      input,
      isRouting: false,
      on(event: string, handler: (event: unknown) => void) {
        handlers[event] = handler
      },
      start() {
        handlers.complete?.({ type: "complete", traces })
      },
      stop() {},
      solveSync() {
        return traces
      },
    }
  }
}
