import { Resvg } from '@resvg/resvg-js'
import { existsSync,readFileSync,writeFileSync } from 'node:fs'
for(const name of process.argv.slice(2)){
 for(const view of ['pcb','top.pcb','bottom.pcb']){
  const svgPath=`output/${name}.${view}.svg`
  if(view!=='pcb'&&!existsSync(svgPath))continue
  const r=new Resvg(readFileSync(svgPath,'utf8'),{fitTo:{mode:'width',value:1400}})
  writeFileSync(`output/${name}.${view}.png`,r.render().asPng())
 }
}
