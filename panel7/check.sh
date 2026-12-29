#!/bin/sh
set -eu
set -- infrared light motion field color pir weight power angle thermocouple
python3 verify-sensors.py
python3 verify-module-copper.py "$@"
bun ../verify-regulator.ts panel7
python3 ../verify-spacing.py panel7 "$@"
python3 verify-panel.py
python3 package-panel.py --check
