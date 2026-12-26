import saved from './mini-routes.json'

const layers = ['top', 'inner1', 'inner2', 'bottom']
/**
 * Replays the saved traces in mini-routes.json, so every build gives the same board.
 * `turned` gives the copper of a board that lies on its left side.
 * Each row is [net, width, [layer, x, y, layer, x, y, ...]]. A layer change is a via.
 */
export const savedRoutes = (id: string, turned = false) => ({
  local: true, groupMode: 'subcircuit',
  algorithmFn: async (problem: any) => {
    const { minX, maxX, minY, maxY } = problem.bounds, cx = (minX + maxX) / 2, cy = (minY + maxY) / 2
    const traces = ((saved as any)[id] as [string, number, number[]][]).map(([connection_name, width, p], n) => {
      const route: any[] = []
      for (let i = 0; i < p.length; i += 3) {
        const layer = layers[p[i]], x = (turned ? -p[i + 2] : p[i + 1]) + cx, y = (turned ? p[i + 1] : p[i + 2]) + cy, before = i && layers[p[i - 3]]
        if (before && before !== layer) route.push({ route_type: 'via', x, y, from_layer: before, to_layer: layer, via_diameter: 0.45, via_hole_diameter: 0.3 })
        route.push({ route_type: 'wire', x, y, width, layer })
      }
      const ends = [route[0], route.at(-1)]
      ends.forEach((end, i) => {
        const pad = problem.obstacles.find((o: any) => o.circuitJsonMetadata?.pcb_port_id && o.layers.includes(end.layer) && Math.abs(end.x - o.center.x) <= o.width / 2 && Math.abs(end.y - o.center.y) <= o.height / 2)
        if (pad) end[i ? 'end_pcb_port_id' : 'start_pcb_port_id'] = pad.circuitJsonMetadata.pcb_port_id
      })
      return { type: 'pcb_trace', pcb_trace_id: `${id}_${n}`, connection_name, source_trace_id: connection_name, route }
    })
    const listeners: Record<string, (event: any) => void> = {}
    return { on: (name: string, fn: any) => { listeners[name] = fn }, start: () => listeners.complete({ type: 'complete', traces }), stop() {}, getOutputSimpleRouteJson: () => undefined }
  },
}) as any
