#!/usr/bin/env bash
set -euo pipefail
bun new-devices/check.tsx speaker compact-resetter small-ips
bun p4-display/inspect.tsx video-player
bun build-panel5-buzzer.tsx
python3 panel5-mechanics.py
bun export-panel5.ts
python3 verify-module-copper.py --check-shorts --directory output/panel5-build panel5
bun -e 'import {Resvg} from "@resvg/resvg-js";import {readFileSync,writeFileSync} from "node:fs";const r=new Resvg(readFileSync("output/panel5-build/panel5.pcb.svg"),{fitTo:{mode:"width",value:2000}});writeFileSync("output/panel5-build/panel5.pcb.png",r.render().asPng())'
