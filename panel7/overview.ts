import {Resvg} from '@resvg/resvg-js'
const r=new Resvg(await Bun.file('output/overview.svg').text())
await Bun.write('output/overview.png',r.render().asPng())
