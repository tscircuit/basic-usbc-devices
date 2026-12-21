"""Component-level sanity checks. No USB PHY, eFuse, TVS or silicon model."""

import json
import re
import subprocess
import tempfile
from pathlib import Path


def run(net):
    with tempfile.TemporaryDirectory() as d:
        p = Path(d) / "trial.cir"
        p.write_text(net)
        s = subprocess.check_output(
            ["ngspice", "-b", str(p)], cwd=d, text=True, stderr=subprocess.STDOUT
        )
        return float(re.search(r"^result\s+=\s+([.e0-9+-]+)", s, re.MULTILINE)[1])


res = {"bleed_seconds_to_550mV": {}, "unclamped_peak_V": {}}
for c in [10, 100, 220, 470, 1000, 2200]:
    t = run(f"""Discharge from 20 V through 680 ohm and drain FET plus divider
Cload out 0 {c}u ic=20
C8 out 0 2.2u ic=20
R13 out b 680
Rfet b 0 0.051
R2 out adc 18k
R3 adc 0 2.2k
C2 adc 0 10n ic=2.178218
.tran 0.1m 7 uic
.measure tran result WHEN v(out)=0.55 FALL=1
.end
""")
    res["bleed_seconds_to_550mV"][c] = t
for L in [0.5, 1, 2, 4]:
    res["unclamped_peak_V"][L] = {}
    for c in [1, 2.2, 3.3, 4.4]:
        v = run(f"""Cable interruption sensitivity, VIN 21 V, 5 A load removed in 100 ns, TVS deliberately omitted
Vpd source 0 21
Rlead source u 0.05
Lcable u in {L}u
Ceff in 0 {c}u
Iload in 0 PWL(0 5 1u 5 1.1u 0)
.tran 1n 32u
.measure tran result MAX v(in)
.end
""")
        res["unclamped_peak_V"][L][c] = v
# Review threshold for cable-only overshoot. Check effective C6 + C7 at
# DC bias and temperature in hardware before assuming this case applies.
assert res["unclamped_peak_V"][4][3.3] < 27
assert res["unclamped_peak_V"][4][1] > 28
Path("output/resetter-v3-transients.json").write_text(json.dumps(res, indent=2) + "\n")
print(res)
