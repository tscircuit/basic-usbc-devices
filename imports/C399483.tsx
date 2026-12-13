// Hongfa HFD23 1Z. Pin numbers follow the EasyEDA top view.
// The drawing shows the underside, so the NC throw is the lower left pad here.
import { relayModel } from '../mechanical/relay-model'
import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["NO"],
  pin2: ["COIL_A"],
  pin3: ["COM_A"],
  pin4: ["COM_B"],
  pin5: ["COIL_B"],
  pin6: ["NC_CONTACT"]
} as const

export const HFD23_005_1ZS = (props: ChipProps) => {
  return (
    <chip
      pinLabels={pinLabels}
      internallyConnectedPins={[["pin3","pin4"]]}
      supplierPartNumbers={{
  "jlcpcb": [
    "C399483"
  ]
}}
      manufacturerPartNumber="HFD23/005-1ZS"
      footprint={<footprint>
        <platedhole  portHints={["pin3"]} pcbX="5.08mm" pcbY="2.54mm" outerDiameter="1.8mm" holeDiameter="1.05mm" shape="circle" />
<platedhole  portHints={["pin2"]} pcbX="-2.54mm" pcbY="2.54mm" outerDiameter="1.8mm" holeDiameter="1.05mm" shape="circle" />
<platedhole  portHints={["pin1"]} pcbX="-5.08mm" pcbY="2.54mm" outerDiameter="1.8mm" holeDiameter="1.05mm" shape="circle" />
<platedhole  portHints={["pin6"]} pcbX="-5.08mm" pcbY="-2.54mm" outerDiameter="1.8mm" holeDiameter="1.05mm" shape="circle" />
<platedhole  portHints={["pin5"]} pcbX="-2.54mm" pcbY="-2.54mm" outerDiameter="1.8mm" holeDiameter="1.05mm" shape="circle" />
<platedhole  portHints={["pin4"]} pcbX="5.08mm" pcbY="-2.54mm" outerDiameter="1.8mm" holeDiameter="1.05mm" shape="circle" />
<silkscreenpath route={[{"x":-6.629984200000081,"y":3.8999668000001293},{"x":-6.629984200000081,"y":-3.8999921999999287}]} />
<silkscreenpath route={[{"x":6.6299841999998534,"y":3.8999668000001293},{"x":6.6299841999998534,"y":-3.8999921999999287}]} />
<silkscreenpath route={[{"x":-6.629984200000081,"y":3.8999668000001293},{"x":6.6299841999998534,"y":3.8999922000000424}]} />
<silkscreenpath route={[{"x":-6.629984200000081,"y":-3.8999668000001293},{"x":6.6299841999998534,"y":-3.8999921999999287}]} />
<courtyardoutline outline={[{"x":-6.329998000000046,"y":3.924998999999957},{"x":6.329997999999932,"y":3.924998999999957},{"x":6.329997999999932,"y":-3.924998999999957},{"x":-6.329998000000046,"y":-3.924998999999957},{"x":-6.329998000000046,"y":3.924998999999957}]} />
      </footprint>}
      cadModel={relayModel}
      {...props}
    />
  )
}
