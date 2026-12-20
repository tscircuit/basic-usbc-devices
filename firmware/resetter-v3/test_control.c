#include "control.h"
#include <assert.h>
#include <stdio.h>
static struct ctrl c;
static uint32_t t;
static uint32_t src[2] = {4000, 0}, dst[2] = {405, 90};
static void step(unsigned ms, unsigned a, unsigned b, bool pg) {
    for (unsigned i = 0; i < ms; i++) {
        bool was_on = enabled(&c);
        tick(&c, ++t, a, b, pg, src[c.src_cc2], dst[c.dst_cc2]);
        assert(!probing(&c) || (!drain(&c) && !relay(&c) && !enabled(&c)));
        assert(!drain(&c) || (!enabled(&c) && !relay(&c)));
        assert(!enabled(&c) || relay(&c));
        if (!was_on && enabled(&c))
            assert(a >= 4000 && a <= 5700 && b <= 650);
    }
}
static void run(unsigned mv) {
    command(&c, t, true, 100);
    step(186, 0, 0, 0);
    assert(!relay(&c));
    step(2, 0, 0, 0);
    assert(c.state == ATTACH);
    step(20, 5000, 0, 0);
    assert(c.state == RAMP);
    step(10, 5000, 4950, 1);
    assert(c.state == RUN);
    step(250, mv, mv - 120, 1);
    assert(c.state == RUN);
}
int main(void) {
    assert(c.state == OFF && !relay(&c) && !enabled(&c));
    puts("PASS  Boot disconnected");
    for (int i = 0; i < 2; i++)
        for (int j = 0; j < 2; j++) {
            src[i] = 3800;
            src[!i] = 30;
            dst[j] = 390;
            dst[!j] = 95;
            run(20000);
            assert(c.src_cc2 == i && c.dst_cc2 == j && !probing(&c));
        }
    puts("PASS  All four independent CC orientations");
    uint32_t cases[][4] = {{3500, 3500, 400, 95}, {100, 0, 400, 95},  {3900, 700, 400, 0},
                           {4000, 0, 400, 450},   {4000, 0, 80, 100}, {4000, 0, 950, 100},
                           {4000, 0, 2770, 2770}, {4000, 0, 0, 4000}};
    for (unsigned i = 0; i < sizeof(cases) / sizeof(*cases); i++) {
        src[0] = cases[i][0];
        src[1] = cases[i][1];
        dst[0] = cases[i][2];
        dst[1] = cases[i][3];
        command(&c, t, true, 100);
        step(230, 0, 0, 0);
        assert(c.state == FAULT && c.fault == BAD_CC && !probing(&c));
    }
    puts("PASS  Missing, reversed or ambiguous endpoints refused");
    src[0] = 3800;
    src[1] = 0;
    dst[0] = 390;
    dst[1] = 90;
    command(&c, t, true, 100);
    step(175, 0, 0, 0);
    assert(c.state == CONFIRM_CC);
    dst[0] = 2750;
    step(25, 0, 0, 0);
    assert(c.fault == BAD_CC);
    dst[0] = 390;
    command(&c, t, true, 100);
    step(170, 0, 0, 0);
    assert(probing(&c));
    step(30, 800, 0, 0);
    assert(c.fault == LIVE_BUS);
    puts("PASS  Interrupted scan and rail rebound refused");
    for (unsigned i = 5; i <= 20; i++)
        run(1000 * i);
    puts("PASS  Default attach then 5 through 20 V with PG");
    command(&c, t, true, 1000);
    assert(!relay(&c) && !enabled(&c));
    step(620, 20000, 18000, 0);
    step(600, 0, 1000, 0);
    step(1045, 0, 0, 0);
    assert(!relay(&c));
    step(30, 0, 0, 0);
    assert(c.state == ATTACH);
    puts("PASS  Full timed dwell starts after both rails decay");
    step(15, 9000, 0, 0);
    step(20, 0, 0, 0);
    assert(c.fault == BAD_START && c.state == FAULT);
    puts("PASS  Stale 9 V attach refused");
    command(&c, t, true, 0);
    step(3050, 5000, 0, 0);
    assert(c.fault == LIVE_BUS && c.state == FAULT);
    puts("PASS  Always-on supply refused");
    command(&c, t, true, 0);
    step(3050, 0, 4800, 0);
    assert(c.fault == LIVE_BUS && c.state == FAULT);
    puts("PASS  Sink backfeed refused");
    command(&c, t, true, 1000);
    step(250, 0, 0, 0);
    step(20, 600, 0, 0);
    assert(c.fault == LIVE_BUS);
    puts("PASS  Rail rebound refused");
    command(&c, t, true, 100);
    step(190, 0, 0, 0);
    step(110, 5000, 4800, 0);
    assert(c.fault == BAD_START);
    puts("PASS  Output already live before EN");
    command(&c, t, true, 100);
    step(190, 0, 0, 0);
    step(104, 5000, 0, 0);
    assert(c.fault == NO_GOOD);
    puts("PASS  No supply-good at start");
    command(&c, t, true, 100);
    step(2300, 0, 0, 0);
    assert(c.fault == NO_SOURCE);
    puts("PASS  No source timeout");
    run(20000);
    step(20, 22600, 22500, 1);
    assert(c.fault == OVERVOLTAGE && c.state == FAULT);
    puts("PASS  Overvoltage trip");
    run(20000);
    step(20, 20000, 1000, 0);
    assert(c.fault == POWER_LOSS);
    puts("PASS  Loss of power-good");
    run(15000);
    command(&c, t, true, 60000);
    step(1100, 0, 0, 0);
    command(&c, t, false, 0);
    step(65000, 0, 0, 0);
    assert(c.state == OFF && !relay(&c));
    puts("PASS  OFF cancels restart");
    t = UINT32_MAX - 150;
    run(20000);
    puts("PASS  Timer rollover");
    command(&c, t, true, 60000);
    step(60050, 0, 0, 0);
    assert(!relay(&c));
    step(45, 0, 0, 0);
    assert(relay(&c));
    puts("PASS  Maximum hold");
    for (int j = 0; j < 10000; j++) {
        run(20000);
        command(&c, t, true, 10);
        step(350, 20000, 0, 0);
        step(189, 0, 0, 0);
        assert(!enabled(&c));
        step(20, 5000, 0, 0);
        step(20, 5000, 4980, 1);
        assert(c.state == RUN);
    }
    puts("PASS  10,000 simulated detach/reattach cycles with minimum hold");
}
