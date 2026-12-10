import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {fetchJlcStock} from './product/supplier-stock'

// Discover supplier codes from component TSX; no built board is an input.
const skus=new Set<string>()
for(const name of readdirSync('imports').filter(name=>name.endsWith('.tsx'))){
  const source=readFileSync(`imports/${name}`,'utf8')
  for(const match of source.matchAll(/(?:"jlcpcb"|jlcpcb)\s*:\s*\[\s*"(C\d+)"/g))skus.add(match[1])
}
if(!skus.size)throw new Error('No supplier parts found in component sources')
const records:Record<string,Awaited<ReturnType<typeof fetchJlcStock>>>={}
for(const sku of [...skus].sort()){
  try{records[sku]=await fetchJlcStock(sku)}
  catch(error){
    if(!String(error).includes('429'))throw error
    console.log(sku,'supplier rate limit; retrying after 60 seconds')
    await new Promise(resolve=>setTimeout(resolve,60000))
    records[sku]=await fetchJlcStock(sku)
  }
  console.log(sku,records[sku].stock,'supplier warehouse units')
  await new Promise(resolve=>setTimeout(resolve,2200))
}
writeFileSync('stock-snapshot.json',JSON.stringify(records,null,2)+'\n')
