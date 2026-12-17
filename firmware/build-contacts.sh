#!/bin/sh
set -eu
# CH55xDuino 0.0.26. Reuse the repository's user-mode CDC driver.
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
mkdir -p firmware/build-contacts
for board in toggle button limit; do
  case "$board" in toggle) kind=1;; button) kind=2;; limit) kind=3;; esac
  mkdir "$stage/$board"
  cp firmware/contact/contact.ino "$stage/$board/$board.ino"
  cp firmware/contact/logic.h "$stage/$board/"
  cp -R firmware/buzzer/src "$stage/$board/"
  "${ARDUINO_CLI:-arduino-cli}" compile \
    --fqbn CH55xDuino:mcs51:ch552:clock=24internal,usb_settings=user148,bootloader_pin=p36 \
    --build-property "compiler.c.extra_flags=-DCONTACT_KIND=$kind" \
    --build-property "compiler.cpp.extra_flags=-DCONTACT_KIND=$kind" \
    --output-dir "$stage/$board-out" "$stage/$board"
  tr -d '\r' < "$stage/$board-out/$board.ino.hex" > "firmware/build-contacts/$board-1.0.0.hex"
done
