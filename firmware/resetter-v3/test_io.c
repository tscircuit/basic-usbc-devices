// Exercise the device sketch through its serial and digital pin interfaces.
#include <assert.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include "pins.h"

#define __xdata
enum { INPUT = 0, OUTPUT = 1, LOW = 0, HIGH = 1 };
static uint8_t WDOG_COUNT, EA, SAFE_MOD, GLOBAL_CFG;
#define bWDOG_EN 1
static uint32_t now;
static uint8_t adc[40], level[40], mode[40];
static const char *rx = "";
static char tx[200];
static unsigned sent;
static uint32_t millis(void) { return now; }
static bool USBSerial_available(void) { return *rx != 0; }
static char USBSerial_read(void) { return *rx++; }
static void USBSerial_flush(void) { tx[sent] = 0; }
static bool USBSerial_write(char ch) {
    assert(sent + 1 < sizeof(tx));
    tx[sent++] = ch;
    return true;
}
static void pinMode(uint8_t pin, uint8_t value) { mode[pin] = value; }
static void digitalWrite(uint8_t pin, uint8_t value) {
    level[pin] = value;
    if (level[PIN_POWER_EN])
        assert(!level[PIN_BLEED]);
    if (level[PIN_LINK] && !level[PIN_SW_OFF])
        assert(mode[PIN_PROBE] == INPUT && !level[PIN_BLEED]);
}
static uint8_t digitalRead(uint8_t pin) { return level[pin]; }
static uint8_t analogRead(uint8_t pin) {
    assert(mode[pin] == INPUT);
    if (pin == PIN_CC_SRC_ADC || pin == PIN_CC_DST_ADC) {
        assert(!level[PIN_SW_OFF] && !level[PIN_LINK] && !level[PIN_POWER_EN]);
        assert(mode[PIN_PROBE] == OUTPUT && level[PIN_PROBE]);
        if (pin == PIN_CC_SRC_ADC)
            return level[PIN_SEL_SRC] ? 86 : 0;
        return level[PIN_SEL_DST] ? 6 : 22;
    }
    return adc[pin];
}
#include "resetter.ino"

static void advance(unsigned ms) {
    while (ms--) {
        now++;
        loop();
    }
}
static void send(const char *text, const char *reply) {
    rx = text;
    sent = 0;
    advance(strlen(text));
    assert(strstr(tx, reply) != NULL);
}
int main(void) {
    setup();
    assert(level[PIN_SW_OFF] && !level[PIN_POWER_EN]);
    send("id\r\n", "DEVICE tscircuit resetter 3.3.0");
    send("on\n", "OK out=off");
    advance(191);
    assert(level[PIN_LINK] && !level[PIN_SW_OFF] && !level[PIN_POWER_EN]);
    adc[PIN_SENSE_IN] = 42; // 4.99 V
    advance(15);
    assert(level[PIN_POWER_EN]);
    level[PIN_PG] = 1;
    adc[PIN_SENSE_OUT] = 41;
    advance(5);
    adc[PIN_SENSE_IN] = 168;
    adc[PIN_SENSE_OUT] = 167;
    send("detail\n", "state=run fault=none cc=1 pg=1 bleed=0 src_cc=2 dst_cc=1");
    send("cycle 60.001\n", "ERR duration");
    assert(level[PIN_POWER_EN]);
    send("reset 0.1\n", "OK cycling");
    assert(level[PIN_SW_OFF] && !level[PIN_LINK] && !level[PIN_POWER_EN]);
    advance(16);
    assert(level[PIN_BLEED]);
    send("off\n", "OK out=off");
    adc[PIN_SENSE_IN] = adc[PIN_SENSE_OUT] = level[PIN_PG] = 0;
    advance(500);
    assert(level[PIN_SW_OFF] && !level[PIN_POWER_EN] && level[PIN_BLEED]);
    send("on                                            \n", "ERR invalid line");
    advance(500);
    assert(level[PIN_SW_OFF]);
    puts("PASS  CH552T sketch with simulated ADC, pins and USB serial");
}
