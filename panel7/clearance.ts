// Clip the final pour against an oversize polygon. The original 32-sided
// approximation of a 2.30 mm circle only inscribes a 2.289 mm circle.
import clip from 'polygon-clipping'
export function trim(json:any[]){
 const masks=json.filter(i=>i.type==='pcb_hole'&&i.hole_diameter===2.2).map(h=>[Array.from({length:65},(_,k)=>{
 const a=(k%64)*Math.PI/32
 return [h.x+2.33*Math.cos(a),h.y+2.33*Math.sin(a)] as [number,number]
 })])
 if(masks.length!==4)throw Error('missing mounts')
 // The router can place a VBUS via against the left USB alignment peg.
 // Pull that via inward, move both trace endpoints and reopen the plane.
 const peg=json.find(e=>e.type==='pcb_hole'&&e.hole_diameter<.7&&e.x<0)
 if(!peg)throw Error('missing USB peg')
 for(const v of json.filter(e=>e.type==='pcb_via')){
   if(Math.hypot(v.x-peg.x,v.y-peg.y)>=.78)continue
   const net=json.find(e=>e.type==='source_net'&&e.name==='VBUS')
   if(v.subcircuit_connectivity_map_key!==net.subcircuit_connectivity_map_key)
     throw Error('unexpected net near USB peg')
   const target={x:peg.x+.82,y:v.y>peg.y?v.y-.10:peg.y}
   let count=0
   for(const t of json.filter(e=>e.type==='pcb_trace')){
     for(const [i,p] of t.route.entries()){
       if(p.route_type!=='via'||Math.hypot(p.x-v.x,p.y-v.y)>.00001)continue
       for(const end of t.route.slice(i-1,i+2)){
         if(Math.hypot(end.x-v.x,end.y-v.y)>.00001)throw Error('via endpoint mismatch')
         Object.assign(end,target)
       }
       count++
     }
   }
   if(!count)throw Error('detached USB via')
   Object.assign(v,target)
   masks.push([Array.from({length:65},(_,k)=>{
     const a=(k%64)*Math.PI/32
     return [v.x+.51*Math.cos(a),v.y+.51*Math.sin(a)] as [number,number]
   })])
 }
 for(const item of json.filter(i=>i.type==='pcb_copper_pour')){
 const g=item.brep_shape
 const rings=[g.outer_ring,...g.inner_rings].map(r=>r.vertices.map((p:{x:number,y:number})=>[p.x,p.y]))
 const polys=clip.difference(rings,...masks)
 if(polys.length!==1)throw Error('split pour')
 const [outer_ring,...inner_rings]=polys[0].map(r=>({vertices:r.slice(0,-1).map(([x,y])=>({x,y}))}))
 item.brep_shape={outer_ring,inner_rings}
 }
}
