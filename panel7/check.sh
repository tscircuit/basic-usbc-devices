#!/bin/sh
set -eu
python3 verify-module-copper.py weather light motion field color pir weight power co2 thermocouple
bun compose.tsx
python3 verify-sensors.py
python3 proof.py
bun overview.ts
python3 review.py
