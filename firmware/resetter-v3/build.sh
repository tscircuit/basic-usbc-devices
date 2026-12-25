#!/bin/sh
# Run with CH55xDuino 0.0.26 installed. Stage only the device source for SDCC.
set -eu
cd "$(dirname "$0")"
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
mkdir "$stage/resetter"
cp resetter.ino pins.h control.h commands.h "$stage/resetter/"
"${ARDUINO_CLI:-arduino-cli}" compile \
  --fqbn CH55xDuino:mcs51:ch552:clock=12internal,usb_settings=usbcdc,bootloader_pin=p36 \
  --build-property compiler.c.extra_flags=--opt-code-size \
  --output-dir "$stage/build" "$stage/resetter"
cp "$stage/build/resetter.ino.hex" pd-resetter-v3d-ch552t.hex
cat "$stage/build/resetter.ino.mem"
