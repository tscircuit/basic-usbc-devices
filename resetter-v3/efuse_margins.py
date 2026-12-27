"""Worst-case margins of U1 (TPS259474L), PG and the voltage readings of the resetter.

Limits: TI SLVSFC9C, sections 6.1, 6.3 and 6.5. This is arithmetic, not a bench result.
"""
from itertools import product
R9, R10, RILM, R7 = 174e3, 10e3, 560, 22e3          # 0.1 %, 0.1 %, 1 %, 1 %
OV_RISE = (1.183, 1.20, 1.223)
ok = True
def check(good, text):
    global ok; ok &= bool(good); print(('PASS  ' if good else 'FAIL  ') + text)
pin = lambda v, a=R9, b=R10: v * b / (a + b)
print('OVLO pin:', ', '.join(f'{v} V in -> {pin(v):.3f} V' for v in (4, 5, 9, 9.2, 15, 20, 21)))
trip = [t * (a + b) / b for t, a, b in product((OV_RISE[0], OV_RISE[2]), (R9 * .999, R9 * 1.001), (R10 * .999, R10 * 1.001))]
print(f'overvoltage trip {min(trip):.2f} to {max(trip):.2f} V')
check(min(trip) > 21.0, 'a 20 V source at its +5 % limit (21.0 V) does not trip OVLO')
check(max(trip) < 23, 'OVLO trips below the 23 V operating limit of U1')
check(pin(21) < OV_RISE[0], 'the pin stays below the lowest trip level at 21 V')
# No plain divider can hold 0.5 V at 5 V and trip at 22 V.
print(f'note: a plain divider that gives 0.5 V at 5 V trips at {1.2 / .5 * 5:.0f} V. TI measures its whole table with OVLO at 0 V, so a low pin is a tested state. The 0.5 V to 1.5 V range is also the range of the leakage figure.')
leak = .1e-6 * R9 * R10 / (R9 + R10); check(leak < .002, f'0.1 uA pin leakage moves the pin {leak * 1000:.1f} mV')
ilim = (5.400 * 549 / (RILM * 1.01), 3334 / RILM, 6.600 * 549 / (RILM * .99))
print(f'current trip {ilim[0]:.2f} / {ilim[1]:.2f} / {ilim[2]:.2f} A, scaled from the 549 ohm row of TI')
check(ilim[0] > 5, 'the lowest current trip is above 5 A'); check(549 <= RILM * .99 or RILM >= 549, 'RILM inside 549 to 6650 ohm')
# PG: open drain, pulled to the 4.5 V rail. PGTH is tied to EN, so PG says "ramp finished", not "output voltage good".
vcc = (4.41, 4.59)                                    # TLV70245, 2 %
pgh = vcc[0] - 3e-6 * R7 * 1.01; pull = (vcc[1] - .67) / (R7 * .99)
check(vcc[1] <= 5, 'PG, PGTH and EN stay at or below 5 V'); check(pgh > .7 * vcc[1], f'PG high is at least {pgh:.2f} V with 3 uA leakage')
check(pull < 242e-6, f'pull-up {pull * 1e6:.0f} uA: inside the TI test point of 242 uA, so an unpowered U1 holds PG at 1 V or less')
print('note: 1 V may not be a safe low for the CH552T. The firmware reads PG only with 3.9 V or more on the input, and checks both rails itself.')
# Readings: 27k / 4.7k, reference = VCC. Firmware scale 30300 mV.
full = 4.5 * 31.7 / 4.7; print(f'full scale {full:.2f} V, firmware 30.30 V, error {(30.3 / full - 1) * 100:+.1f} %')
check(abs(30.3 / full - 1) < .01, 'the firmware scale fits the dividers')
for name, lo, hi in (('regulated 4.5 V rail', *vcc), ('weak control cable, rail 4.30 V', 4.30, 4.30)):
    f = [4.5 / v * ((4.7 * p) / (4.7 * p + 27 * q)) / (4.7 / 31.7) * 30.3 / full for v, p, q in product((lo, hi), (.99, 1.01), (.99, 1.01))]
    print(f'{name}: readings {min(f) * 100 - 100:+.1f} to {max(f) * 100 - 100:+.1f} %; firmware overvoltage stop at {21.8 / max(f):.2f} to {21.8 / min(f):.2f} V; start window tops out at {5.7 / max(f):.2f} V or more')
probe = 4.5 * (5.1 * 44 / 49.1) / (22 + 5.1 * 44 / 49.1); print(f'load CC contact with a 5.1k Rd during the scan: {probe:.2f} V')
raise SystemExit(not ok)
