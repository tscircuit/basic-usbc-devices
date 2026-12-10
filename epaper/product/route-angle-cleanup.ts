type Point = {x: number; y: number}
type RoutePoint = Point & {
  route_type: string
  layer?: string
  width?: number
  via_diameter?: number
}
type RoutedTrace = {
  connection_name?: string
  source_trace_id?: string
  route: RoutePoint[]
}
type Obstacle = {
  layers: string[]
  center: Point
  width: number
  height: number
  connectedTo?: string[]
  isHole?: boolean
}
type RoutingInput = {
  traces?: RoutedTrace[]
  obstacles: Obstacle[]
  bounds: {minX: number; maxX: number; minY: number; maxY: number}
  minTraceWidth?: number
  minTraceToPadEdgeClearance?: number
  minViaEdgeToPadEdgeClearance?: number
  minTraceToHoleEdgeClearance?: number
  minBoardEdgeClearance?: number
}

const epsilon = 1e-7
const distance = (a: Point, b: Point) => Math.hypot(a.x-b.x, a.y-b.y)
const cross = (a: Point, b: Point, c: Point) => (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)
function pointToSegment(p: Point, a: Point, b: Point) {
  const lengthSquared = (b.x-a.x)**2+(b.y-a.y)**2
  if (!lengthSquared) return distance(p,a)
  const t = Math.max(0,Math.min(1,((p.x-a.x)*(b.x-a.x)+(p.y-a.y)*(b.y-a.y))/lengthSquared))
  return Math.hypot(p.x-a.x-t*(b.x-a.x),p.y-a.y-t*(b.y-a.y))
}
function segmentDistance(a: Point, b: Point, c: Point, d: Point) {
  if (Math.max(a.x,b.x)+epsilon>=Math.min(c.x,d.x) && Math.max(c.x,d.x)+epsilon>=Math.min(a.x,b.x)
    && Math.max(a.y,b.y)+epsilon>=Math.min(c.y,d.y) && Math.max(c.y,d.y)+epsilon>=Math.min(a.y,b.y)
    && cross(a,b,c)*cross(a,b,d)<=0 && cross(c,d,a)*cross(c,d,b)<=0) return 0
  return Math.min(pointToSegment(a,c,d),pointToSegment(b,c,d),pointToSegment(c,a,b),pointToSegment(d,a,b))
}
function rectangleDistance(a: Point, b: Point, obstacle: Obstacle) {
  const {x,y} = obstacle.center, w = obstacle.width/2, h = obstacle.height/2
  const inside = (p: Point) => Math.abs(p.x-x)<=w && Math.abs(p.y-y)<=h
  if (inside(a)||inside(b)) return 0
  const corners = [{x:x-w,y:y-h},{x:x+w,y:y-h},{x:x+w,y:y+h},{x:x-w,y:y+h}]
  return Math.min(...corners.map((p,i)=>segmentDistance(a,b,p,corners[(i+1)%4])))
}
const netOf = (trace: RoutedTrace) => (trace.connection_name??trace.source_trace_id??'')
  .match(/source_net_\d+/)?.[0] ?? trace.connection_name ?? trace.source_trace_id

// Use conservative rectangular pad/keepout bounds and full through-via barrels.
// The normal tscircuit checks and Gerber short checks validate the final copper.
function isClear(input: RoutingInput, traces: RoutedTrace[], trace: RoutedTrace, points: RoutePoint[]) {
  const net = netOf(trace), clearance = input.minTraceToPadEdgeClearance??.15
  const viaClearance = input.minViaEdgeToPadEdgeClearance??clearance
  for (let i=0;i<points.length-1;i++) {
    const a=points[i], b=points[i+1], radius=(a.width??input.minTraceWidth??.15)/2
    const edge=(input.minBoardEdgeClearance??.3)+radius
    if ([a,b].some(p=>p.x<input.bounds.minX+edge-epsilon || p.x>input.bounds.maxX-edge+epsilon
      || p.y<input.bounds.minY+edge-epsilon || p.y>input.bounds.maxY-edge+epsilon)) return false
    for (const obstacle of input.obstacles) {
      if (!obstacle.layers.includes(a.layer!) || net && obstacle.connectedTo?.includes(net)) continue
      const margin=obstacle.isHole ? input.minTraceToHoleEdgeClearance??clearance : clearance
      if (rectangleDistance(a,b,obstacle)<radius+margin-epsilon) return false
    }
    for (const other of traces) {
      if (netOf(other)===net) continue
      for (let k=0;k<other.route.length;k++) {
        const c=other.route[k], d=other.route[k+1]
        if (c.route_type==='via' && pointToSegment(c,a,b)<radius+(c.via_diameter??.6)/2+viaClearance-epsilon) return false
        if (!d || c.route_type!=='wire' || d.route_type!=='wire' || c.layer!==a.layer || d.layer!==a.layer) continue
        const otherRadius=Math.max(c.width??.15,d.width??.15)/2
        if (segmentDistance(a,b,c,d)<radius+otherRadius+clearance-epsilon) return false
      }
    }
  }
  return true
}

/** Replace long odd-angle runs with clearance-checked 45/90-degree bends. */
export function normalizeRouteAngles(input: RoutingInput): RoutedTrace[] {
  const traces=structuredClone(input.traces??[])
  for (const trace of traces) {
    if (!netOf(trace)) throw new Error('Routing cleanup requires net attribution on every trace')
    for (let i=0;i<trace.route.length-1;i++) {
      const a=trace.route[i], b=trace.route[i+1]
      if (a.route_type!=='wire' || b.route_type!=='wire' || a.layer!==b.layer || a.width!==b.width || distance(a,b)<5) continue
      const angle=Math.abs(Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI)
      if (Math.abs(angle-Math.round(angle/45)*45)<=4) continue
      const dx=b.x-a.x, dy=b.y-a.y, sx=Math.sign(dx), sy=Math.sign(dy)
      let replacement: RoutePoint[]|undefined
      for (const fraction of [.5,.25,.75,0,1,.375,.125,.625,.875]) {
        const bends=Math.abs(dx)<Math.abs(dy)
          ? [{x:a.x,y:a.y+sy*(Math.abs(dy)-Math.abs(dx))*fraction},
             {x:b.x,y:a.y+sy*((Math.abs(dy)-Math.abs(dx))*fraction+Math.abs(dx))}]
          : [{x:a.x+sx*(Math.abs(dx)-Math.abs(dy))*fraction,y:a.y},
             {x:a.x+sx*((Math.abs(dx)-Math.abs(dy))*fraction+Math.abs(dy)),y:b.y}]
        const candidate=[a,...bends.filter(p=>distance(p,a)>epsilon && distance(p,b)>epsilon)
          .map(p=>({...p,route_type:'wire',layer:a.layer,width:a.width})),b]
        if (isClear(input,traces,trace,candidate)) {replacement=candidate;break}
      }
      if (!replacement) throw new Error(`No clear 45-degree path for ${trace.connection_name??trace.source_trace_id}`)
      trace.route.splice(i,2,...replacement)
      i+=replacement.length-2
    }
  }
  return traces
}

// A post-routing phase receives fresh router output, never a saved layout cache.
export async function angleCleanupRouter(input: RoutingInput) {
  const traces=normalizeRouteAngles(input)
  const handlers: Record<string,(event: unknown)=>void>={}
  return {input,isRouting:false,on:(name:string,handler:(event:unknown)=>void)=>{handlers[name]=handler},
    start(){handlers.complete?.({type:'complete',traces})},stop(){},solveSync(){return traces}}
}
