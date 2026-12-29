#!/bin/sh
set -eu
bun compose.tsx
temp=$(mktemp -d)
trap 'rm -f "$temp/panel7.zip" "$temp/cli.log"; rmdir "$temp"' EXIT
# The CLI reports generic placement warnings. Use our footprint checks below.
if ! ../node_modules/.bin/tsci export output/panel7.circuit.json -f gerbers -o "$temp/panel7.zip" >"$temp/cli.log" 2>&1; then
    cat "$temp/cli.log" >&2
    exit 1
fi
python3 cli-export.py "$temp/panel7.zip"
python3 package-panel.py
sh check.sh --building
python3 proof.py
bun overview.ts
python3 review.py
python3 manufacturing.py
python3 manufacturing.py --check
