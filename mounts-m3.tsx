import { Fragment } from 'react'

// Normal M3 clearance with space on both faces for a 6 mm screw head or standoff.
export function M3Mounts({width, height}: {width: number, height: number}) {
  return <>{[-1,1].flatMap(sx => [-1,1].map(sy => {
    const x = sx * (width/2 - 3.2)
    const y = sy * (height/2 - 3.2)
    return <Fragment key={sx + ',' + sy}>
      <hole name={`H${sx}_${sy}`} diameter={3.4} pcbX={x} pcbY={y} />
      <keepout shape="circle" radius={3.1} pcbX={x} pcbY={y} layers={['top','bottom']} />
    </Fragment>
  }))}</>
}
