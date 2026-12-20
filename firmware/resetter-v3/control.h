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
    uint32_t src_first, dst_first;
    uint32_t since, low_since, high_since, hold, started;
    bool low, high;
};
static const char *const state_name[] = {"off",     "release", "drain",  "dwell", "cc1", "cc2",
                                         "confirm", "arm",     "attach", "ramp",  "run", "fault"};
static const char *const trip_name[] = {"none",       "bus_still_live", "no_source",
                                        "bad_start",  "no_power_good",  "overvoltage",
                                        "power_loss", "ambiguous_cc"};
// All timers use unsigned differences. No code waits synchronously for a rail or command.
static inline bool relay(const struct ctrl *c) {
    return c->state == ATTACH || c->state == RAMP || c->state == RUN;
}
static inline bool enabled(const struct ctrl *c) { return c->state == RAMP || c->state == RUN; }
static inline bool drain(const struct ctrl *c) {
    return c->state == DISCHARGE || c->state == DWELL || c->state == OFF || c->state == FAULT;
}
static inline void change(struct ctrl *c, enum phase s, uint32_t now) {
    c->state = s;
    c->since = now;
    c->high = c->low = false;
}
static inline void command(struct ctrl *c, uint32_t now, bool restart, uint32_t ms) {
    c->restart = restart;
    c->fault = NONE;
    c->hold = ms < 100 ? 100 : ms;
    c->started = now;
    change(c, RELEASE, now);
}
static inline void stop(struct ctrl *c, enum trip t, uint32_t now) {
    c->fault = t;
    c->restart = false;
    change(c, RELEASE, now);
}
static inline bool probing(const struct ctrl *c) {
    return c->state == SCAN_CC1 || c->state == SCAN_CC2 || c->state == CONFIRM_CC;
}

// All readings in mV referred to the connector. Only the active cable
// conductor should see Rp on J1 and Rd on J2. Leave both Ra contacts alone.
// This is an orientation test only. It cannot identify a cable's ampacity.
static inline bool rp(uint32_t v) { return v >= 1600 && v <= 5600; }
static inline bool rd(uint32_t v) { return v >= 250 && v <= 650; }
static inline bool inactive_sink(uint32_t v) { return v < 180 || (v >= 2000 && v <= 3400); }
static inline void tick(struct ctrl *c, uint32_t t, uint32_t vin, uint32_t vout, bool pg,
                        uint32_t src_cc, uint32_t dst_cc) {
    uint32_t dt = t - c->since;
    bool zero = vin <= 550 && vout <= 550;
    if (relay(c) && (vin > 21800 || vout > 21800)) {
        stop(c, OVERVOLTAGE, t);
        return;
    }
    switch (c->state) {
    case OFF:
    case FAULT:
        break;
    case RELEASE:
        // Keep the CC selectors steady while the relay drops out.
        if (dt >= 15)
            change(c, c->fault ? FAULT : DISCHARGE, t);
        break;
    case DISCHARGE:
        if (!c->restart) {
            change(c, OFF, t);
            break;
        }
        if (t - c->started >= 3000) {
            stop(c, LIVE_BUS, t);
            break;
        }
        if (zero) {
            if (!c->low) {
                c->low = true;
                c->low_since = t;
            }
            if (t - c->low_since >= 50)
                change(c, DWELL, t);
        } else
            c->low = false;
        break;
    case DWELL:
        if (!zero)
            stop(c, LIVE_BUS, t);
        else if (dt >= c->hold) {
            c->src_cc2 = c->dst_cc2 = false;
            change(c, SCAN_CC1, t);
        }
        break;
    case SCAN_CC1:
        if (!zero) {
            stop(c, LIVE_BUS, t);
            break;
        }
        if (dt < 4)
            break;
        c->src_first = src_cc;
        c->dst_first = dst_cc;
        c->src_cc2 = c->dst_cc2 = true;
        change(c, SCAN_CC2, t);
        break;
    case SCAN_CC2:
        if (!zero) {
            stop(c, LIVE_BUS, t);
            break;
        }
        if (dt < 4)
            break;
        c->src_cc2 = rp(src_cc) && c->src_first < 450;
        c->dst_cc2 = rd(dst_cc) && inactive_sink(c->dst_first);
        if ((!c->src_cc2 && !(rp(c->src_first) && src_cc < 450)) ||
            (!c->dst_cc2 && !(rd(c->dst_first) && inactive_sink(dst_cc)))) {
            stop(c, BAD_CC, t);
            break;
        }
        change(c, CONFIRM_CC, t);
        break;
    case CONFIRM_CC:
        if (!zero) {
            stop(c, LIVE_BUS, t);
            break;
        }
        if (dt < 4)
            break;
        if (!rp(src_cc) || !rd(dst_cc)) {
            stop(c, BAD_CC, t);
            break;
        }
        // Release the test bias before the normally open contacts close.
        change(c, ARM, t);
        break;
    case ARM:
        // Confirm a low reading after disconnecting the bleeder as well.
        if (!zero)
            stop(c, LIVE_BUS, t);
        else if (dt >= 10)
            change(c, ATTACH, t);
        break;
    case ATTACH:
        // Do not enable the power path into a stale 9/15/20 V contract.
        if (vin > 5700 || vout > 650) {
            stop(c, BAD_START, t);
            break;
        }
        if (dt >= 2000) {
            stop(c, NO_SOURCE, t);
            break;
        }
        if (vin >= 4000 && dt >= 10) {
            if (!c->high) {
                c->high = true;
                c->high_since = t;
            }
            if (t - c->high_since >= 3)
                change(c, RAMP, t);
        } else
            c->high = false;
        break;
    case RAMP:
        if (pg && vin >= 3900 && vout >= 3700 && vin <= vout + 900 && vout <= vin + 900)
            change(c, RUN, t);
        else if (dt >= 80)
            stop(c, NO_GOOD, t);
        break;
    case RUN:
        if (!pg || vin < 3500 || vout < 3400 || vin > vout + 1300 || vout > vin + 1300) {
            if (!c->low) {
                c->low = true;
                c->low_since = t;
            }
            if (t - c->low_since >= 5)
                stop(c, POWER_LOSS, t);
        } else
            c->low = false;
        break;
    }
}
#endif
