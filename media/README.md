# USB-C camera and audio

The Rev G boards are independent USB devices in the top row of the [main Panel4](../panel4.tsx). The 104.2 × 56.2 mm media-only panel remains available for a smaller build. Each board uses four copper layers, a nominal thickness of 1.6 mm, and vias with a 0.30 mm drill and a 0.45 mm pad. The panel has 5 mm handling rails and breakaway tabs.

| Board | Outline | Ø2.2 mm mounting-hole grid | Signal path |
| --- | --- | --- | --- |
| Camera | 49 × 43 mm | 42.8 × 36.8 mm | Seeed 114993115 OV5640 autofocus flex → CH32V317WCU6 → USB |
| Audio | 40 × 40 mm | 33.8 × 33.8 mm | SPH0645 microphone → RP2354A → USB. USB playback → MAX98357A → optional 8 Ω speaker. |

## Design files

| Board | Source | Schematic | System diagram | Routed board | Gerbers |
| --- | --- | --- | --- | --- | --- |
| Camera | [TSX](camera.circuit.tsx) | [SVG](../output/camera.schematic.svg) | [SVG](../output/camera.system-diagram.svg) | [Circuit JSON](../output/camera.circuit.json) | [Files](../output/camera-gerbers/) |
| Audio | [TSX](audio.circuit.tsx) | [SVG](../output/audio.schematic.svg) | [SVG](../output/audio.system-diagram.svg) | [Circuit JSON](../output/audio.circuit.json) | [Files](../output/audio-gerbers/) |
| Panel | [TSX](media-panel.circuit.tsx) | [Two-sheet Circuit JSON](../output/media-panel.schematics.circuit.json) | System tab in the panel viewer | [Viewer Circuit JSON](../output/media-panel.viewer.circuit.json) | [Files](../output/media-panel-gerbers/) |

Open the standalone Circuit JSON in tscircuit and select **3D** to see the fabricated-part models and the nominal mating positions. Both show a USB-C plug. The camera shows the flex seated in its Hirose connector, and the audio shows the right-edge PicoBlade plug on the Same Sky CES-30207-158L120-67 speaker. The [catalog map](jlcpcb-parts.json) records the JLCPCB part numbers and alignment used for the on-board models. The accessory meshes are dimensional references. Check the actual flex tail, speaker harness clearance, and assembler component orientations before ordering.

From the repository root, install the media toolchain and regenerate its outputs. The media package pins its own tscircuit stack because its assembly, System view and panel APIs depend on that version.

```sh
(cd media && bun install --frozen-lockfile)
bun run build:media
bun run check:media
```

## Connection and bring-up

1. Depanelize the board. With USB unplugged, seat the camera flex in **J_CAMERA** with bottom contacts and pin 1 on the right in the top view. On the audio module, the Same Sky speaker plugs into **J_SPK** from the right using its factory PicoBlade plug. Pin 1 is speaker + and pin 2 is speaker −. The microphone is onboard.
2. Hold **BOOT** while connecting a USB-C data cable to a computer. Use WCHISPStudio for the camera or the RP2354A BOOTSEL drive for audio. [Firmware starting points](../firmware/USB-MEDIA.md)
3. Measure USB inrush, configured current and suspend current with the actual firmware. Check the camera rail order and autofocus. Verify the microphone's bottom acoustic aperture and bring up playback at low volume.
4. After firmware bring-up, select the UVC camera or USB Audio input/output on the host. The RP2350 motherboard's stock application uses USB CDC and budgets 100 mA per downstream port. The media modules need UVC/UAC host support and measured current within that limit for direct use. [RP2350 motherboard documentation](https://github.com/tscircuit/devices.tscircuit.com/blob/main/documentation/pages/motherboard.mdx)

Device firmware, host-class integration, and hardware bring-up are pending. Copper land dimensions in `kicad-lands.json` are derived from [KiCad library footprints](https://gitlab.com/kicad/libraries/kicad-footprints) under [CC BY-SA 4.0 with the KiCad library exception](https://www.kicad.org/libraries/license/).
