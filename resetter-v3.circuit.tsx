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
        outline={polygon([-22.7, 22.7], [22.7, 22.7], [22.7, -22.7], [-22.7, -22.7])}
      />
      <copperpour
        name="Logic"
        layer="inner2"
        connectsTo="net.CTRL_3V3"
        {...fill}
        outline={polygon([-22.7, 22.7], [22.7, 22.7], [22.7, 12.65], [13.6, 12.65], [13.6, -0.5], [-22.7, -0.5])}
      />
      <copperpour
        name="Supply"
        layer="inner2"
        connectsTo="net.VBUS_IN"
        {...fill}
        outline={polygon(
          [14, 12.35],
          [22.7, 12.35],
          [22.7, -22.7],
          [-0.86, -22.7],
          [-0.86, -2.35],
          [17.3, -2.35],
          [17.3, 9.7],
          [14, 9.7],
        )}
      />
      <copperpour
        name="Load"
        layer="inner2"
        connectsTo="net.VBUS_OUT"
        {...fill}
        outline={polygon(
          [-22.7, -0.78],
          [13.95, -0.78],
          [13.95, 9.32],
          [16.9, 9.32],
          [16.9, -2.03],
          [-1.14, -2.03],
          [-1.14, -22.7],
          [-22.7, -22.7],
        )}
      />
      <copperpour
        name="SupplyBack"
        layer="bottom"
        connectsTo="net.VBUS_IN"
        {...fill}
        clearance={0.22}
        outline={polygon([-0.86, -1], [22.64, -1], [22.64, -22.65], [-0.86, -22.65])}
      />
      <copperpour
        name="LoadBack"
        layer="bottom"
        connectsTo="net.VBUS_OUT"
        {...fill}
        clearance={0.22}
        outline={polygon([-22.64, -1], [-1.14, -1], [-1.14, -22.65], [-22.64, -22.65])}
      />
    </>
  )
}

export function ResetterV3Board() {
  return (
    <board
      name="resetter_v3"
      width={46}
      height={46}
      layers={4}
      thickness={1.6}
      defaultSolderPasteMargin={0}
      minTraceWidth={0.15}
      minPadEdgeToPadEdgeClearance={0.12}
      minTraceToPadEdgeClearance={0.12}
      minViaEdgeToPadEdgeClearance={0.12}
      minViaHoleDiameter={0.2}
      minViaPadDiameter={0.4}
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
        displayName="USB-C resetter V3C    /    20 V   5 A    /    Engineering prototype"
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
        {[-20, 20].flatMap((x) =>
          [-20, 20].map((y) => (
            <Fragment key={x + "," + y}>
              <hole name={"mount_" + (x + 20) + "_" + (y + 20)} pcbX={x} pcbY={y} diameter={2.3} />
            </Fragment>
          )),
        )}
      </schematicsheet>
    </board>
  )
}
export default ResetterV3Board
