// Clip the final pour against an oversize polygon. The original 32-sided
// approximation of a 2.30 mm circle only inscribes a 2.289 mm circle.
import clip from 'polygon-clipping'
export function trim(json:any[]){
 const masks=json.filter(i=>i.type==='pcb_hole'&&i.hole_diameter===2.2).map(h=>[Array.from({length:65},(_,k)=>{
 const a=(k%64)*Math.PI/32
 return [h.x+2.33*Math.cos(a),h.y+2.33*Math.sin(a)] as [number,number]
 })])
 if(masks.length!==4)throw Error('missing mounts')
 for(const item of json.filter(i=>i.type==='pcb_copper_pour')){
 const g=item.brep_shape
 const rings=[g.outer_ring,...g.inner_rings].map(r=>r.vertices.map((p:{x:number,y:number})=>[p.x,p.y]))
 const polys=clip.difference(rings,...masks)
 if(polys.length!==1)throw Error('split pour')
 const [outer_ring,...inner_rings]=polys[0].map(r=>({vertices:r.slice(0,-1).map(([x,y])=>({x,y}))}))
 item.brep_shape={outer_ring,inner_rings}
 }
}
