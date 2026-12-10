import {expect, test} from 'bun:test'
import {normalizeRouteAngles} from './route-angle-cleanup'

const fixture = () => ({
  bounds:{minX:-20,maxX:20,minY:-20,maxY:20},
  minTraceToPadEdgeClearance:.15,
  minViaEdgeToPadEdgeClearance:.15,
  obstacles:[{layers:['top'],center:{x:0,y:0},width:1,height:1,connectedTo:['source_net_1']}],
  traces:[{connection_name:'source_net_1',pcb_trace_id:'signal',route:[
    {route_type:'wire',x:0,y:0,layer:'top',width:.15,start_pcb_port_id:'from'},
    {route_type:'wire',x:2,y:8,layer:'top',width:.15,end_pcb_port_id:'to'},
  ]}],
})

test('keeps endpoints and net attribution while replacing an odd-angle run',()=>{
  const input=fixture(), before=structuredClone(input)
  const output=normalizeRouteAngles(input)
  expect(output[0].route[0]).toEqual(input.traces[0].route[0])
  expect(output[0].route.at(-1)).toEqual(input.traces[0].route.at(-1))
  expect(output[0].connection_name).toBe('source_net_1')
  expect(input).toEqual(before)
  const points=output[0].route
  for(let i=1;i<points.length;i++){
    const dx=Math.abs(points[i].x-points[i-1].x),dy=Math.abs(points[i].y-points[i-1].y)
    expect(Math.min(dx,dy,Math.abs(dx-dy))).toBeLessThan(1e-8)
  }
})

test('avoids a foreign trace instead of taking the first 45-degree candidate',()=>{
  const input=fixture()
  const other={connection_name:'source_net_2',route:[
    {route_type:'wire',x:.8,y:3.8,layer:'top',width:.15},
    {route_type:'wire',x:1.2,y:4.2,layer:'top',width:.15},
  ]}
  const output=normalizeRouteAngles({...input,traces:[...input.traces,other]})
  expect(output[0].route).not.toEqual(normalizeRouteAngles(input)[0].route)
  expect(output[1]).toEqual(other)
})

test('reserves the through-via barrel even when its signal uses other layers',()=>{
  const input=fixture()
  const via={connection_name:'source_net_2',route:[
    {route_type:'via',x:1,y:4,via_diameter:.6,from_layer:'bottom',to_layer:'inner1'},
  ]}
  const output=normalizeRouteAngles({...input,traces:[...input.traces,via]})
  expect(output[0].route).not.toEqual(normalizeRouteAngles(input)[0].route)
  expect(output[1]).toEqual(via)
})

test('fails when no candidate clears a keepout',()=>{
  const input=fixture()
  input.obstacles=[{layers:['top'],center:{x:1,y:4},width:20,height:20,connectedTo:[]}]
  expect(()=>normalizeRouteAngles(input)).toThrow('No clear 45-degree path')
})

test('leaves an existing 45-degree run unchanged',()=>{
  const input=fixture()
  input.traces[0].route[1].x=8
  expect(normalizeRouteAngles(input)).toEqual(input.traces)
})
