#ifndef RESET_V3_CONTROL_H
#define RESET_V3_CONTROL_H
#include <stdbool.h>
#include <stdint.h>
enum phase {
    OFF,
    RELEASE,
    DISCHARGE,
    DWELL,
    SCAN_CC1,
    SCAN_CC2,
    CONFIRM_CC,
    ARM,
    ATTACH,
    RAMP,
    RUN,
    FAULT
};
enum trip { NONE, LIVE_BUS, NO_SOURCE, BAD_START, NO_GOOD, OVERVOLTAGE, POWER_LOSS, BAD_CC };
struct ctrl {
    enum phase state;
    enum trip fault;
    bool restart;
    bool src_cc2, dst_cc2;
    uint16_t src_first, dst_first;
    uint16_t since, low_since, high_since, hold, started;
    bool low, high;
};
// One fixture per controller. Direct storage avoids generic pointer accesses on 8051.
static struct ctrl device;
static const char *const state_name[] = {"off",     "release", "drain",  "dwell", "cc1", "cc2",
                                         "confirm", "arm",     "attach", "ramp",  "run", "fault"};
static const char *const trip_name[] = {"none",       "bus_still_live", "no_source",
                                        "bad_start",  "no_power_good",  "overvoltage",
                                        "power_loss", "ambiguous_cc"};
// All timers use unsigned differences. No code waits synchronously for a rail or command.
static bool linked(void) {
    return device.state == ATTACH || device.state == RAMP || device.state == RUN;
}
static bool enabled(void) { return device.state == RAMP || device.state == RUN; }
static bool drain(void) {
    return device.state == DISCHARGE || device.state == DWELL || device.state == OFF ||
           device.state == FAULT;
}
static void change(enum phase s, uint16_t now) {
    device.state = s;
    device.since = now;
    device.high = device.low = false;
}
static void command(uint16_t now, bool restart, uint16_t ms) {
    device.restart = restart;
    device.fault = NONE;
    device.hold = ms < 100 ? 100 : ms;
    device.started = now;
    change(RELEASE, now);
}
static void stop(enum trip t, uint16_t now) {
    device.fault = t;
    device.restart = false;
    change(RELEASE, now);
}
static bool probing(void) {
    return device.state == SCAN_CC1 || device.state == SCAN_CC2 || device.state == CONFIRM_CC;
}

// All readings in mV referred to the connector. Only the active cable
// conductor should see Rp on J1 and Rd on J2. Leave both Ra contacts alone.
// This is an orientation test only. It cannot identify a cable's ampacity.
static bool rp(uint16_t v) { return v >= 1600 && v <= 5600; }
static bool rd(uint16_t v) { return v >= 340 && v <= 860; }
static bool inactive_sink(uint16_t v) { return v < 280 || (v >= 1700 && v <= 3400); }
// The 16-bit millisecond counter wraps every 65.536 s. The longest interval
// is 60 s and the watchdog enforces a loop period well below the wrap margin.
static void tick(uint16_t t, uint16_t vin, uint16_t vout, bool pg, uint16_t src_cc,
                 uint16_t dst_cc) {
    uint16_t dt = t - device.since;
    bool zero = vin <= 550 && vout <= 550;
    if (linked() && (vin > 21800 || vout > 21800)) {
        stop(OVERVOLTAGE, t);
        return;
    }
    switch (device.state) {
    case OFF:
    case FAULT:
        break;
    case RELEASE:
        // Keep the CC selectors steady while the analog switch opens.
        if (dt >= 15)
            change(device.fault ? FAULT : DISCHARGE, t);
        break;
    case DISCHARGE:
        if (!device.restart) {
            change(OFF, t);
            break;
        }
        if ((uint16_t)(t - device.started) >= 3000) {
            stop(LIVE_BUS, t);
            break;
        }
        if (zero) {
            if (!device.low) {
                device.low = true;
                device.low_since = t;
            }
            if ((uint16_t)(t - device.low_since) >= 50)
                change(DWELL, t);
        } else
            device.low = false;
        break;
    case DWELL:
        if (!zero)
            stop(LIVE_BUS, t);
        else if (dt >= device.hold) {
            device.src_cc2 = device.dst_cc2 = false;
            change(SCAN_CC1, t);
        }
        break;
    case SCAN_CC1:
        if (!zero) {
            stop(LIVE_BUS, t);
            break;
        }
        if (dt < 4)
            break;
        device.src_first = src_cc;
        device.dst_first = dst_cc;
        device.src_cc2 = device.dst_cc2 = true;
        change(SCAN_CC2, t);
        break;
    case SCAN_CC2:
        if (!zero) {
            stop(LIVE_BUS, t);
            break;
        }
        if (dt < 4)
            break;
        device.src_cc2 = rp(src_cc) && device.src_first < 450;
        device.dst_cc2 = rd(dst_cc) && inactive_sink(device.dst_first);
        if ((!device.src_cc2 && !(rp(device.src_first) && src_cc < 450)) ||
            (!device.dst_cc2 && !(rd(device.dst_first) && inactive_sink(dst_cc)))) {
            stop(BAD_CC, t);
            break;
        }
        change(CONFIRM_CC, t);
        break;
    case CONFIRM_CC:
        if (!zero) {
            stop(LIVE_BUS, t);
            break;
        }
        if (dt < 4)
            break;
        if (!rp(src_cc) || !rd(dst_cc)) {
            stop(BAD_CC, t);
            break;
        }
        // Release the test bias before selecting the through path.
        change(ARM, t);
        break;
    case ARM:
        // Confirm a low reading after disconnecting the bleeder as well.
        if (!zero)
            stop(LIVE_BUS, t);
        else if (dt >= 10)
            change(ATTACH, t);
        break;
    case ATTACH:
        // Do not enable the power path into a stale 9/15/20 V contract.
        if (vin > 5700 || vout > 650) {
            stop(BAD_START, t);
            break;
        }
        if (dt >= 2000) {
            stop(NO_SOURCE, t);
            break;
        }
        if (vin >= 4000 && dt >= 10) {
            if (!device.high) {
                device.high = true;
                device.high_since = t;
            }
            if ((uint16_t)(t - device.high_since) >= 3)
                change(RAMP, t);
        } else
            device.high = false;
        break;
    case RAMP:
        if (pg && vin >= 3900 && vout >= 3700 && vin <= vout + 900 && vout <= vin + 900)
            change(RUN, t);
        else if (dt >= 80)
            stop(NO_GOOD, t);
        break;
    case RUN:
        if (!pg || vin < 3500 || vout < 3400 || vin > vout + 1300 || vout > vin + 1300) {
            if (!device.low) {
                device.low = true;
                device.low_since = t;
            }
            if ((uint16_t)(t - device.low_since) >= 5)
                stop(POWER_LOSS, t);
        } else
            device.low = false;
        break;
    }
}
#endif
