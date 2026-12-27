import { Fragment } from "react"

// Measured from the upper-left corner, in millimeters.
const legends: [text: string, x: number, y: number, size: number][] = [
  ["tscircuit", 30.0, 1.0, 0.75],
  ["PD RESET", 31.1, 2.05, 0.69],
  ["V3D R4", 3.0, 1.05, 0.72],
  ["SOURCE", 32.45, 23.05, 0.65],
  ["LOAD", 3, 23.05, 0.65],
  ["CTRL", 24.65, 1.04, 0.68],
  ["BOOT", 9, 5, 0.59],
  ["4V5", 31.59, 8.15, 0.55],
  ["IN", 29.84, 26, 0.56],
  ["G", 29.84, 28.15, 0.56],
  ["EN", 25.95, 27.8, 0.56],
  ["PG", 25.95, 25.7, 0.56],
  ["OUT", 11.98, 25, 0.54],
  ["SPR ONLY", 32.9, 29.1, 0.61],
]
const firstPins = [
  [19.65, 25.55], [14.58, 14.10], [4.9, 6.84], [15.9, 12.3],
  [22.18, 10], [24.65, 22.10], [5.84, 23.15], [28.28, 4.55]
]
const bars = [
  [9.67, 22.23, 9.67, 22.9],
  [0.38, 9.30, 0.95, 9.30],
  [2.91, 9.30, 3.48, 9.30],
]
export function Artwork() {
  return (
    <>
      {legends.map(([text, x, y, size], i) => (
        <Fragment key={i}>
          <silkscreentext text={text} pcbX={x - 18} pcbY={15 - y} fontSize={size} />
        </Fragment>
      ))}
      {firstPins.map(([x, y], i) => (
        <Fragment key={i}>
          <silkscreencircle pcbX={x - 18} pcbY={15 - y} radius={0.13} isFilled />
        </Fragment>
      ))}
      {bars.map(([x, y, u, v], i) => (
        <Fragment key={i}>
          <silkscreenpath
            strokeWidth={0.15}
            route={[
              { x: x - 18, y: 15 - y },
              { x: u - 18, y: 15 - v },
            ]}
          />
        </Fragment>
      ))}
      <silkscreentext layer="bottom" text="tscircuit" pcbY={11} fontSize={1.6} />
      <silkscreentext layer="bottom" text="USB-C PD RESETTER   V3D" pcbY={4.2} fontSize={1.1} />
      <silkscreentext layer="bottom" text="BENCH PROTOTYPE   /   SPR ONLY" pcbY={3} fontSize={0.82} />
      <silkscreentext layer="bottom" text="USE TWO VERIFIED 5A CABLES" pcbY={0.5} fontSize={0.85} />
      <silkscreentext layer="bottom" text="CONTROL 5V ONLY" pcbY={-9} fontSize={0.82} />
      <silkscreentext layer="bottom" text="devices.tscircuit.com" pcbY={-11} fontSize={0.95} />
    </>
  )
}
