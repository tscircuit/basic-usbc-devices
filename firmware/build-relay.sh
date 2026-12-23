#!/bin/sh
set -eu
# Run from the repository root with CH55xDuino 0.0.26 installed.
# Stage the existing user-mode CDC implementation without another vendored copy.
# Both variants use the same USB shutdown hooks and physical boot pads.
target=${1:-relay}
flags=-DUSB_RELAY
case "$target" in
  relay) ;;
  electromagnet) flags="$flags -DUSB_ELECTROMAGNET" ;;
  *) echo "Usage: $0 [relay|electromagnet]" >&2; exit 2 ;;
esac
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
mkdir "$stage/relay"
cp firmware/relay/relay.ino firmware/shared/frame.h "$stage/relay/"
cp -R firmware/buzzer/src "$stage/relay/"
"${ARDUINO_CLI:-arduino-cli}" compile \
  --fqbn CH55xDuino:mcs51:ch552:clock=24internal,usb_settings=user148,bootloader_pin=p36 \
  --build-property "compiler.c.extra_flags=$flags" --build-property "compiler.cpp.extra_flags=$flags" \
  --output-dir "$stage/build" "$stage/relay"
mkdir -p "firmware/build-$target"
for ext in hex mem; do
  cp "$stage/build/relay.ino.$ext" "firmware/build-$target/$target.ino.$ext"
done
