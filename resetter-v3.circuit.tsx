import { Fragment } from "react"
import { Artwork } from "./resetter-v3/artwork"
import { Components } from "./resetter-v3/components"
import { copper } from "./resetter-v3/routing"
import { createRouter } from "./resetter-v3/router"

const polygon = (...points: [number, number][]) => points.map(([x, y]) => ({ x, y }))
const fill = { boardEdgeMargin: 0.3, clearance: 0.18, coveredWithSolderMask: true, useThermalReliefs: false }
function Planes() {
  return (
    <>
      <copperpour
        name="Reference"
        layer="inner1"
        connectsTo="net.GND"
        {...fill}
        outline={polygon([-17.7, 14.7], [17.7, 14.7], [17.7, -14.7], [-17.7, -14.7])}
      />
      <copperpour
        name="Logic"
        layer="inner2"
        connectsTo="net.CTRL_3V3"
        {...fill}
        outline={polygon([-17.7, 14.7], [17.7, 14.7], [17.7, 0.5], [-17.7, 0.5])}
      />
      <copperpour
        name="Supply"
        layer="inner2"
        connectsTo="net.VBUS_IN"
        {...fill}
        outline={polygon([0.15, 0.2], [17.7, 0.2], [17.7, -14.7], [0.15, -14.7])}
      />
      <copperpour
        name="Load"
        layer="inner2"
        connectsTo="net.VBUS_OUT"
        {...fill}
        outline={polygon([-17.7, 0.2], [-0.15, 0.2], [-0.15, -14.7], [-17.7, -14.7])}
      />
      <copperpour
        name="SupplyBack"
        layer="bottom"
        connectsTo="net.VBUS_IN"
        {...fill}
        outline={polygon([0.15, 0.2], [17.7, 0.2], [17.7, -14.7], [0.15, -14.7])}
      />
      <copperpour
        name="LoadBack"
        layer="bottom"
        connectsTo="net.VBUS_OUT"
        {...fill}
        outline={polygon([-17.7, 0.2], [-0.15, 0.2], [-0.15, -14.7], [-17.7, -14.7])}
      />
    </>
  )
}

export function ResetterV3Board() {
  return (
    <board
      name="resetter_v3"
      width={36}
      height={30}
      layers={4}
      thickness={0.8}
      defaultSolderPasteMargin={0}
      minTraceWidth={0.15}
      minPadEdgeToPadEdgeClearance={0.12}
      minTraceToPadEdgeClearance={0.12}
      minViaEdgeToPadEdgeClearance={0.12}
      minViaHoleDiameter={0.3}
      minViaPadDiameter={0.6}
      minViaHoleEdgeToViaHoleEdgeClearance={0.25}
      minBoardEdgeClearance={0.25}
      autorouter={{ local: true, algorithmFn: createRouter() }}
      routeRemaining
      schLayout={{ layoutMode: "none" }}
      schMaxTraceDistance={0.35}
      schStyle={{ defaultPassiveSize: "xs" }}
      pcbSx={{
        "& footprint silkscreentext": { visibility: "hidden" },
        "& testpoint silkscreentext": { visibility: "hidden" },
      }}
    >
      <schematicsheet
        name="resetter_v3_sheet"
        displayName="USB-C resetter V3D    /    20 V   5 A    /    Engineering prototype"
        sheetWidth={594}
        sheetHeight={420}
      >
        {Object.keys(copper).map((name) => (
          <Fragment key={name}>
            <net name={name} />
          </Fragment>
        ))}
        <Components />
        {Object.entries(copper).flatMap(
          ([net, group]) =>
            group.vias?.map(([x, y, outer, hole], i) => (
              <Fragment key={net + i}>
                <via
                  name={net + "_via_" + i}
                  connectsTo={"net." + net}
                  pcbX={x}
                  pcbY={y}
                  outerDiameter={outer}
                  holeDiameter={hole}
                  tented
                />
              </Fragment>
            )) ?? [],
        )}
        <Planes />
        <Artwork />
        {[-15, 15].flatMap((x) =>
          [-10, 10].map((y) => (
            <Fragment key={x + "," + y}>
              <hole name={"mount_" + (x + 15) + "_" + (y + 10)} pcbX={x} pcbY={y} diameter={2.3} />
            </Fragment>
          )),
        )}
      </schematicsheet>
    </board>
  )
}
export default ResetterV3Board
