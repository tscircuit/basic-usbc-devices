# USB media firmware bring-up

The Rev G camera board uses the CH32V317WCU6, and the audio board uses the RP2354A with 2 MiB of internal flash. Both draw power and communicate through J_USB. The device firmware and hardware validation remain pending.

## Flash and test the camera

1. Hold **BOOT** while connecting a USB data cable to a laptop. BOOT0 is active high and BOOT1 is pulled low. Use WCHISPStudio with the CH32V31x family, CH32V317WCU6 model, and USB download. Reconnect without holding BOOT to start the application. [WCH evaluation-board guide](https://img.wch.cn/uploads/file/20220327/1648348521180114.pdf#page=5)
2. Initialise the OV5640 over I²C2 using the [camera pin map](camera-pins.csv). Provide XCLK from TIM4_CH3, preserve the 1.8 V then 2.8 V camera rail sequence, and load the autofocus firmware and registers. Begin with 320 × 240 JPEG frames and a low pixel clock. [Seeed camera guide](https://wiki.seeedstudio.com/xiao_esp32s3_camera_usage/)
3. The 68-pin package leaves hardware DVP_D2 and DVP_D3 unbonded. The PCB brings D0–D7 to PA0–PA7 and the pixel clock to PA8 (TIM1_CH1). Validate timer capture requests driving DMA reads of GPIOA input data. Use HREF and VSYNC in bits 9 and 10 to qualify data and frame boundaries. Budget the 64 KiB of SRAM for DMA buffers and UVC transfers. Pass sensor-generated JPEG in bounded chunks and measure the capture rate and dropped frames. [WCH pin table](https://www.wch.cn/downloads/CH32V20x_30xDS0_PDF.html) · [WCH SDK](https://github.com/openwch/ch32v307)
4. Start on a laptop with the USB Video Class device firmware. Verify both plug orientations, autofocus, suspend behavior, and sustained video before changing the advertised resolutions or frame rates. Qualify USB high-speed signal integrity on the manufactured stackup.

## Flash and test audio

1. Hold **BOOT** while connecting the audio board to a laptop. Copy the application UF2 to the BOOTSEL drive. Select an RP2354A target with 2 MiB of flash. [Raspberry Pi hardware guide](https://datasheets.raspberrypi.com/rp2350/hardware-design-with-rp2350.pdf)
2. Use Pico SDK and the TinyUSB audio examples with the [audio pin map](audio-pins.csv). Drive BCLK and WS on adjacent PIO pins GP4 and GP5, use 32-bit I²S slots, and read the microphone's left slot. Hold AMP_EN low through reset, configuration, and suspend. [Pico SDK examples](https://github.com/raspberrypi/pico-examples#tinyusb-device-examples)
3. Verify microphone capture with the amplifier disabled. With USB disconnected, plug the Same Sky CES-30207-158L120-67 into J_SPK, reconnect USB, and start playback at low volume. Measure current at the intended playback limit.

## Motherboard host

The stock RP2350 motherboard firmware handles USB CDC. It needs UVC host support for the camera and USB Audio host support for the audio board. Its downstream design budget is 100 mA per port. Measure attach inrush, configured current, suspend current, autofocus peaks, and speaker peaks before connecting the modules to it. The amplifier can exceed the port budget at high volume. [Motherboard documentation](https://github.com/tscircuit/devices.tscircuit.com/blob/main/documentation/pages/motherboard.mdx) · [MAX98357A datasheet](https://www.analog.com/media/en/technical-documentation/data-sheets/max98357a-max98357b.pdf)
