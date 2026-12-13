// KEFA KF350, pitch 3.50 mm. Drill centered in the 1.00 to 1.10 mm drawing tolerance.
import type { ConnectorProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["pin1"],
  pin2: ["pin2"],
  pin3: ["pin3"]
} as const

export const KF350_3_5_3P = (props: ConnectorProps) => {
  return (
    <connector
      pinLabels={pinLabels}
      supplierPartNumbers={{
  "jlcpcb": [
    "C474893"
  ]
}}
      manufacturerPartNumber="KF350-3.5-3P"
      footprint={<footprint insertionDirection="from_y_neg">
        <platedhole  portHints={["pin1"]} pcbX="-3.5mm" pcbY="0mm" outerDiameter="2mm" holeDiameter="1.05mm" shape="circle" />
<platedhole  portHints={["pin2"]} pcbX="0mm" pcbY="0mm" outerDiameter="2mm" holeDiameter="1.05mm" shape="circle" />
<platedhole  portHints={["pin3"]} pcbX="3.5mm" pcbY="0mm" outerDiameter="2mm" holeDiameter="1.05mm" shape="circle" />
<silkscreenpath route={[{"x":-5.25000220000004,"y":3.4999930000000177},{"x":5.250002199999926,"y":3.4999930000000177}]} />
<silkscreenpath route={[{"x":-5.249976800000013,"y":3.4999930000000177},{"x":-5.249976800000013,"y":-3.4000186000000667}]} />
<silkscreenpath route={[{"x":5.249976799999899,"y":3.4999930000000177},{"x":5.249976799999899,"y":-3.4000186000000667}]} />
<silkscreenpath route={[{"x":-5.249976800000013,"y":-3.4000186000000667},{"x":5.249976799999899,"y":-3.4000186000000667}]} />
<silkscreenpath route={[{"x":-5.249976800000013,"y":1.505178600000022},{"x":5.249976799999899,"y":1.505178600000022}]} />
<silkscreenpath route={[{"x":-5.249976800000013,"y":-1.6933417999999847},{"x":5.249976799999899,"y":-1.6933417999999847}]} />
<silkscreenpath route={[{"x":-5.249976800000013,"y":-3.4000186000000667},{"x":-5.70001400000001,"y":-3.4000186000000667},{"x":-5.70001400000001,"y":-2.5999947999998767},{"x":-5.249976800000013,"y":-2.5999947999998767}]} />
<silkscreenpath route={[{"x":5.299989400000072,"y":3.4999930000000177},{"x":5.750026600000069,"y":3.4999930000000177},{"x":5.750026600000069,"y":2.699969200000055},{"x":5.299989400000072,"y":2.699969200000055}]} />
<courtyardoutline outline={[{"x":-5.899976000000038,"y":3.7499930000000177},{"x":5.900001399999837,"y":3.7499930000000177},{"x":5.900001399999837,"y":-3.649993199999926},{"x":-5.899976000000038,"y":-3.649993199999926},{"x":-5.899976000000038,"y":3.7499930000000177}]} />
      </footprint>}
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C474893.obj?uuid=a6d10b2601d74a258b64d15e2b47770a",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C474893.step?uuid=a6d10b2601d74a258b64d15e2b47770a",
        pcbRotationOffset: 0,
        modelOriginPosition: { x: -0.000012699999842880061, y: -0.04999990000010257, z: 0.09999300000000044 },
      }}
      {...props}
    />
  )
}
