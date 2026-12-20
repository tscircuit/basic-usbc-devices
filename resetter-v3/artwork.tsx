import { Fragment } from "react"

// Artwork measured from the upper-left corner of the 46 mm outline.
const legends: [text: string, x: number, y: number, size: number][] = [
  ["tscircuit", 41.8, 13.8, 0.78],
  ["PD RESET", 41.8, 16, 0.79],
  ["V3C  EVT", 41.8, 17.7, 0.61],
  ["20V  5A", 41.8, 19.3, 0.75],
  ["SOURCE", 41.6, 22.44, 0.86],
  ["LOAD", 2.85, 22.45, 0.86],
  ["USB CTRL", 33.64, 1.23, 0.8],
  ["RESET", 8.25, 5.97, 0.7],
  ["BOOT", 14.9, 5.97, 0.7],
  ["FLT", 32, 9.64, 0.6],
  ["ON", 35.65, 9.64, 0.6],
  ["WAIT", 39.3, 9.64, 0.6],
  ["IN", 36.3, 35.45, 0.66],
  ["G", 39, 35.45, 0.66],
  ["EN", 33.5, 37.15, 0.66],
  ["PG", 36.3, 41.65, 0.66],
  ["CC", 33.5, 43.15, 0.66],
  ["OUT", 16.5, 44.5, 0.66],
  ["CC", 8.2, 23.42, 0.69],
  ["SPR ONLY", 23.5, 43, 0.82],
]
const firstPins = [
  [23.62, 36.17],
  [23.35, 29.93],
  [28.86, 32.5],
  [5.5, 12.75],
  [6.19, 7.51],
  [6.14, 33.65],
  [18.54, 14.66],
  [16.09, 11.68],
  [32.02, 2.99],
  [22.06, 12.13],
  [18.05, 22.91],
  [10.45, 23.23],
]
const bars = [
  [38.8, 14.9, 44.8, 14.9],
  [11.95, 30.95, 16.65, 30.95],
  [11.95, 30.95, 11.95, 31.8],
  [6.74, 11.03, 6.74, 11.99],
  ...[32, 35.65, 39.3].map((x) => [x - 1.43, 7.7, x - 1.43, 8.6]),
]
export function Artwork() {
  return (
    <>
      {legends.map(([text, x, y, size], i) => (
        <Fragment key={i}>
          <silkscreentext text={text} pcbX={x - 23} pcbY={23 - y} fontSize={size} />
        </Fragment>
      ))}
      {["CK", "IO", "RST", "3V3", "1V1", "G"].map((name, i) => (
        <Fragment key={name}>
          <silkscreentext text={name} pcbX={2.3 + i * 1.93} pcbY={-4.3} fontSize={0.53} />
        </Fragment>
      ))}
      {firstPins.map(([x, y], i) => (
        <Fragment key={i}>
          <silkscreencircle pcbX={x - 23} pcbY={23 - y} radius={0.13} isFilled />
        </Fragment>
      ))}
      {bars.map(([x, y, u, v], i) => (
        <Fragment key={i}>
          <silkscreenpath
            strokeWidth={0.15}
            route={[
              { x: x - 23, y: 23 - y },
              { x: u - 23, y: 23 - v },
            ]}
          />
        </Fragment>
      ))}
      <silkscreentext layer="bottom" text="tscircuit" pcbY={13} fontSize={2.5} />
      <silkscreentext layer="bottom" text="USB-C PD RESETTER   V3C" pcbY={9} fontSize={1.32} />
      <silkscreentext layer="bottom" text="BENCH PROTOTYPE   /   SPR ONLY" pcbY={3} fontSize={1.0} />
      <silkscreentext layer="bottom" text="USE TWO VERIFIED 5A CABLES" pcbY={0.5} fontSize={1.04} />
      <silkscreentext layer="bottom" text="CONTROL 5V ONLY" pcbY={-16.5} fontSize={1.0} />
      <silkscreentext layer="bottom" text="devices.tscircuit.com" pcbY={-19} fontSize={0.95} />
    </>
  )
}
