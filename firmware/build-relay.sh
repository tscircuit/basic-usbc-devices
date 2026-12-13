#!/bin/sh
set -eu
# Run from the repository root with CH55xDuino 0.0.26 installed.
# Stage the existing user-mode CDC implementation without another vendored copy.
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
mkdir "$stage/relay"
cp firmware/relay/relay.ino firmware/shared/frame.h "$stage/relay/"
cp -R firmware/buzzer/src "$stage/relay/"
"${ARDUINO_CLI:-arduino-cli}" compile \
  --fqbn CH55xDuino:mcs51:ch552:clock=24internal,usb_settings=user148,bootloader_pin=p36 \
  --build-property compiler.c.extra_flags=-DUSB_RELAY \
  --output-dir "$stage/build" "$stage/relay"
mkdir -p firmware/build-relay
cp "$stage/build/relay.ino.hex" "$stage/build/relay.ino.mem" firmware/build-relay/
