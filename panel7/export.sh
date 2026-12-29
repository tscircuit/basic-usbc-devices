#!/bin/sh
set -eu
bun compose.tsx
bun ../export-panel6.ts output/panel7
python3 package-panel.py
sh check.sh
python3 proof.py
bun overview.ts
python3 review.py
