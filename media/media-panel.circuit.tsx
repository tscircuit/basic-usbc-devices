import { CameraBoard, cameraSize } from "./camera.circuit"
import { AudioBoard, audioSize } from "./audio.circuit"

export default function MediaPanel({ routing = true, outlinesOnly = false }: {
  routing?: boolean
  outlinesOnly?: boolean
}) {
  // The outer routing slots leave 5 mm of material at the panel edge.
  return <panel layoutMode="grid" row={1} col={2} boardGap={2} edgePadding={6.6}
    panelizationMethod="tab-routing" tabWidth={1.6} tabLength={5.6} mouseBites>
    {outlinesOnly ? (
      <>
        <board name="USB_CAMERA" {...cameraSize} layers={4} thickness={1.6} />
        <board name="USB_AUDIO" {...audioSize} layers={4} thickness={1.6} />
      </>
    ) : (
      <>
        <CameraBoard routing={routing} />
        <AudioBoard routing={routing} />
      </>
    )}
  </panel>
}
