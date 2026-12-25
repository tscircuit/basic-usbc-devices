import {readFileSync,writeFileSync} from 'node:fs'
import {convertCircuitJsonTo3dGlb,getDefaultCameraForCircuitJson} from 'circuit-json-to-3d-png'
import {renderGLTFToPNGFromGLB} from 'poppygl'
for(const name of process.argv.slice(2)){
 const j=JSON.parse(readFileSync(`output/${name}.circuit.json`,'utf8'))
 const [glb,base]=await Promise.all([convertCircuitJsonTo3dGlb(j, ['relay','motor'].includes(name)?{boardTextureResolution:2048}:{}),getDefaultCameraForCircuitJson(j)])
 // Default thumbnails frame the PCB only and crop tall shafts. GLTF uses Y up.
 const lookAt:[number,number,number]=[base.lookAt[0],base.lookAt[1]+9,base.lookAt[2]]
 const camPos=base.camPos.map((v,i)=>lookAt[i]+1.2*(v-base.lookAt[i])) as [number,number,number]
 const camera=name==='electromagnet'
   ? {camPos:[-21,56,-52],lookAt:[0,4,0],fov:40,width:1024,height:1080} as const
   : name==='motor'
   ? {camPos:[-21,54,-40],lookAt:[0,2,0],fov:41,width:1180,height:1050} as const
   : name==='relay'
   ? {camPos:[-16,47,-32],lookAt:[0,1.1,0],fov:41.5,width:1100,height:1040} as const
   : {camPos,lookAt,fov:base.fov,width:720,height:600}
 const png=await renderGLTFToPNGFromGLB(glb,{...camera,supersampling:2,realistic:true})
 writeFileSync(`output/${name}.3d.png`,Buffer.from(png));console.log(name,'3D preview rendered')
}
