#include "control.h"
#include "hardware/adc.h"
#include "hardware/watchdog.h"
#include "pico/stdlib.h"
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#ifndef TSCIRCUIT_RESETTER_V3C
#error "Use the V3C RP2040 pin definition"
#endif
enum {
    LINK = RESET_LINK,
    EN = RESET_EN,
    BLEED = RESET_BLEED,
    DATA_OFF = RESET_DATA_OFF,
    PG = RESET_PG,
    RED = RESET_RED,
    GREEN = RESET_GREEN,
    YELLOW = RESET_YELLOW
};
static struct ctrl device;
static uint32_t vin, vout;
static bool pg;
static enum { AUTO, ON, DARK } led;
static uint32_t now_ms(void) { return (uint32_t)(time_us_64() / 1000); }
static uint32_t read_mv(unsigned ch) {
    adc_select_input(ch);
    (void)adc_read();
    uint32_t sum = 0;
    for (int i = 0; i < 16; i++)
        sum += adc_read();
    // Rails use 100k / 12k. CC uses 100k / 100k. Nominal 3.3 V reference.
    const unsigned scale = (ch == RESET_ADC_VIN || ch == RESET_ADC_VOUT) ? 30800u : 6600u;
    return (sum * scale + 32760u) / 65520u;
}
static void drive(void) {
    if (device.state != RUN)
        gpio_put(DATA_OFF, 1);
    if (!relay(&device))
        gpio_put(LINK, 0);
    if (!enabled(&device))
        gpio_put(EN, 0);
    gpio_put(BLEED, drain(&device));
    gpio_put(RESET_SEL_SRC, device.src_cc2);
    gpio_put(RESET_SEL_DST, device.dst_cc2);
    gpio_set_dir(RESET_PROBE, probing(&device) ? GPIO_OUT : GPIO_IN);
    if (relay(&device))
        gpio_put(LINK, 1);
    if (enabled(&device))
        gpio_put(EN, 1);
    if (device.state == RUN)
        gpio_put(DATA_OFF, 0);
    gpio_put(RED, !(led == AUTO && device.fault));
    gpio_put(GREEN, !(led == ON || (led == AUTO && device.state == RUN)));
    gpio_put(YELLOW, !(led == AUTO && !device.fault && device.state != RUN && device.state != OFF));
}
static void status(bool details) {
    printf("OK out=%s vin=%u.%03u vout=%u.%03u", enabled(&device) ? "on" : "off", vin / 1000,
           vin % 1000, vout / 1000, vout % 1000);
    if (details)
        printf(" state=%s fault=%s cc=%u pg=%u bleed=%u src_cc=%u dst_cc=%u",
               state_name[device.state], trip_name[device.fault], relay(&device), pg,
               drain(&device), relay(&device) ? 1u + device.src_cc2 : 0,
               relay(&device) ? 1u + device.dst_cc2 : 0);
    putchar('\n');
}
static void execute(char *line) {
    char *cmd = strtok(line, " \t"), *arg = strtok(NULL, " \t");
    if (!cmd)
        return;
    if (strtok(NULL, " \t")) {
        puts("ERR too many arguments");
        return;
    }
    if (!strcmp(cmd, "cycle") || !strcmp(cmd, "reset")) {
        char *end = NULL;
        double s = arg ? strtod(arg, &end) : 1.;
        if ((arg && *end) || !isfinite(s) || s < .01 || s > 60) {
            puts("ERR duration 0.01-60 seconds");
            return;
        }
        command(&device, now_ms(), true, (uint32_t)(1000 * s + .5));
        drive();
        puts("OK cycling");
    } else if (!strcmp(cmd, "led")) {
        if (arg && !strcmp(arg, "auto"))
            led = AUTO;
        else if (arg && !strcmp(arg, "on"))
            led = ON;
        else if (arg && !strcmp(arg, "off"))
            led = DARK;
        else {
            puts("ERR led on|off|auto");
            return;
        }
        drive();
        printf("OK led=%s\n", arg);
    } else if (arg)
        puts("ERR unexpected argument");
    else if (!strcmp(cmd, "off")) {
        command(&device, now_ms(), false, 0);
        drive();
        status(false);
    } else if (!strcmp(cmd, "on")) {
        if (device.state != RUN) {
            command(&device, now_ms(), true, 0);
            drive();
        }
        status(false);
    } else if (!strcmp(cmd, "status"))
        status(false);
    else if (!strcmp(cmd, "detail"))
        status(true);
    else if (!strcmp(cmd, "id"))
        puts("DEVICE tscircuit resetter 3.2.0");
    else if (!strcmp(cmd, "help") || !strcmp(cmd, "?"))
        puts("id | status | detail | on | off | cycle [seconds] | reset [seconds] | led "
             "on|off|auto");
    else
        puts("ERR unknown command");
}
int main(void) {
    const unsigned outs[] = {DATA_OFF, LINK,          EN,           BLEED, RED, GREEN,
                             YELLOW,   RESET_SEL_SRC, RESET_SEL_DST};
    for (unsigned n = 0; n < sizeof(outs) / sizeof(*outs); n++) {
        unsigned pin = outs[n];
        gpio_init(pin);
        gpio_put(pin, pin == DATA_OFF || pin == RED || pin == GREEN || pin == YELLOW);
        gpio_set_dir(pin, GPIO_OUT);
    }
    gpio_init(RESET_PROBE);
    gpio_disable_pulls(RESET_PROBE);
    gpio_put(RESET_PROBE, 1);
    gpio_init(PG);
    gpio_disable_pulls(PG);
    adc_init();
    adc_gpio_init(26 + RESET_ADC_VIN);
    adc_gpio_init(26 + RESET_ADC_VOUT);
    adc_gpio_init(26 + RESET_ADC_SRC_CC);
    adc_gpio_init(26 + RESET_ADC_DST_CC);
    drive();
    stdio_init_all();
    watchdog_enable(250, true);
    char line[82];
    unsigned used = 0;
    bool discard = false;
    for (;;) {
        vin = read_mv(RESET_ADC_VIN);
        vout = read_mv(RESET_ADC_VOUT);
        pg = gpio_get(PG);
        uint32_t src = 0, dst = 0;
        if (probing(&device)) {
            src = read_mv(RESET_ADC_SRC_CC);
            dst = read_mv(RESET_ADC_DST_CC);
        }
        tick(&device, now_ms(), vin, vout, pg, src, dst);
        drive();
        watchdog_update();
        int c = getchar_timeout_us(250);
        if (c < 0)
            continue;
        if (c == '\r' || c == '\n') {
            if (discard)
                puts("ERR invalid or long command");
            else if (used) {
                line[used] = 0;
                execute(line);
            }
            used = 0;
            discard = false;
        } else if (c < 32 || c > 126 || used >= sizeof(line) - 1)
            discard = true;
        else if (!discard)
            line[used++] = (char)c;
    }
}
