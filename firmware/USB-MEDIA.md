# Firmware starting points

The camera and audio boards use USB-C for both power and data. Configure ESP-IDF for the ESP32-S3-WROOM-1U-N16R8 with 16 MiB flash and octal PSRAM. USB D+ and D− use the internal PHY on GPIO20 and GPIO19. Keep Wi-Fi disabled during wired bring-up.

Hold **BOOT** while plugging the board into a computer to enter the ESP32-S3 ROM downloader. Select the module's USB serial port for `idf.py -p <port> flash`. Release BOOT and reconnect the cable to start the application. Use this same procedure to recover an application that takes over the native USB interface. [Espressif USB download guide](https://docs.espressif.com/projects/esp-hardware-design-guidelines/en/latest/esp32s3/download-guidelines.html)

| Module | ESP-IDF examples | Adaptation |
| --- | --- | --- |
| Camera | [Espressif USB webcam](https://github.com/espressif/esp-iot-solution/tree/master/examples/usb/device/usb_webcam), [esp32-camera](https://github.com/espressif/esp32-camera) | Apply the [DVP GPIO map](camera-pins.csv), OV5640 JPEG configuration and autofocus initialization. Begin at 10 MHz XCLK and use one PSRAM frame buffer. Keep the imager in power-down until USB configuration and start capture on demand. |
| Audio | [Espressif I²S USB audio](https://github.com/espressif/esp-idf/tree/master/examples/peripherals/i2s/i2s_advance/i2s_usb) | Set the [I²S GPIOs](audio-pins.csv), use 32-bit I²S slots, and take the left mic slot. Hold AMP_EN low until playback is active, mute it on reset or suspend, and limit playback to the measured USB current budget. |
| Both | [ESP32-S3 USB device guide](https://docs.espressif.com/projects/esp-usb/en/latest/esp32s3/usb_device.html) | Configure TinyUSB as bus-powered and set the USB configuration descriptor from measured worst-case current. Check initial and suspend current with the actual firmware. |

The RP2350 motherboard's stock application uses USB CDC and its downstream design budget is 100 mA per port. UVC and UAC need host class support. Use a computer for first bring-up and qualify current before powering either module from a 100 mA port. [RP2350 motherboard documentation](https://github.com/tscircuit/devices.tscircuit.com/blob/main/documentation/pages/motherboard.mdx)
