#!/bin/sh
set -eu
mode=${1:-}
set -- infrared light motion field color pir weight power angle thermocouple
python3 verify-sensors.py
python3 ../verify-module-copper.py --panel7 "$@"
bun ../verify-regulator.ts panel7
python3 ../verify-spacing.py panel7 "$@"
python3 verify-panel.py
python3 package-panel.py --check
python3 verify-assembly.py
if [ "$mode" != "--building" ]; then python3 manufacturing.py --check; fi
