#!/bin/sh
set -eu
python3 verify-module-copper.py weather light motion field gesture touch weight power co2 thermal
bun compose.tsx
python3 proof.py
bun overview.ts
python3 review.py
