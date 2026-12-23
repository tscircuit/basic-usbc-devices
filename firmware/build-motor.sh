#!/bin/sh
set -eu
# Run from the repository root with CH55xDuino 0.0.26 installed.
# Stage the existing user-mode CDC implementation without another vendored copy.
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
mkdir "$stage/motor"
cp firmware/motor/motor.ino firmware/motor/*.h firmware/shared/frame.h "$stage/motor/"
cp -R firmware/buzzer/src "$stage/motor/"
"${ARDUINO_CLI:-arduino-cli}" compile \
  --fqbn CH55xDuino:mcs51:ch552:clock=24internal,usb_settings=user148,bootloader_pin=p36 \
  --build-property compiler.c.extra_flags=-DUSB_RELAY \
  --output-dir "$stage/build" "$stage/motor"
mkdir -p firmware/build-motor
cp "$stage/build/motor.ino.hex" "$stage/build/motor.ino.mem" firmware/build-motor/
