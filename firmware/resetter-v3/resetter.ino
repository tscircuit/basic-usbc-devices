// V3D. Direct USB CDC on J3, 12 MHz internal clock, 4.5 V supply.
#include <string.h>
#include "pins.h"
#include "control.h"
#include "commands.h"

static __xdata char line[40];
static uint8_t used, led_mode;
static bool reject_line, pg;
static uint16_t vin, vout;

// The CH552 ADC uses VCC. Discard the first sample after switching channels.
// Four readings, 8 bits each. The scales are for 18k/2.2k and 22k/22k at 3.3 V.
// 27k/4.7k and 22k/47k at 4.5 V give the same counts within 1%. CC_DST is ratiometric.
static uint16_t read_mv(uint8_t pin, uint16_t scale) {
    uint16_t sum = 0;
    (void)analogRead(pin);
    for (uint8_t i = 0; i < 4; i++)
        sum += analogRead(pin);
    return ((uint32_t)sum * scale + 510) / 1020;
}

static void drive(void) {
    bool through = linked();
    bool scan = probing();
    bool waiting = !device.fault && device.state != RUN && device.state != OFF;
    // While attached, never pulse SW_OFF or change a selector between reads.
    if (!through && !scan)
        digitalWrite(PIN_SW_OFF, HIGH);
    if (!enabled())
        digitalWrite(PIN_POWER_EN, LOW);
    digitalWrite(PIN_BLEED, drain());
    digitalWrite(PIN_SEL_SRC, device.src_cc2);
    digitalWrite(PIN_SEL_DST, device.dst_cc2);
    pinMode(PIN_PROBE, scan ? OUTPUT : INPUT);
    if (scan)
        digitalWrite(PIN_PROBE, HIGH);
    digitalWrite(PIN_LINK, through);
    if (through || scan)
        digitalWrite(PIN_SW_OFF, LOW);
    if (enabled())
        digitalWrite(PIN_POWER_EN, HIGH);
    digitalWrite(PIN_LED_RED, !(led_mode == 0 && (device.fault || waiting)));
    digitalWrite(PIN_LED_GREEN,
                 !(led_mode == 1 || (led_mode == 0 && (device.state == RUN || waiting))));
}

static void put_s(const char *s) {
    while (*s && USBSerial_write(*s))
        s++;
}
static void voltage(uint16_t mv) {
    if (mv >= 10000)
        USBSerial_write('0' + mv / 10000);
    USBSerial_write('0' + (mv / 1000) % 10);
    USBSerial_write('.');
    USBSerial_write('0' + (mv / 100) % 10);
    USBSerial_write('0' + (mv / 10) % 10);
    USBSerial_write('0' + mv % 10);
}
static void status_line(bool detail) {
    put_s(enabled() ? "OK out=on vin=" : "OK out=off vin=");
    voltage(vin);
    put_s(" vout=");
    voltage(vout);
    if (detail) {
        put_s(" state=");
        put_s(state_name[device.state]);
        put_s(" fault=");
        put_s(trip_name[device.fault]);
        put_s(" cc=");
        USBSerial_write('0' + linked());
        put_s(" pg=");
        USBSerial_write('0' + pg);
        put_s(" bleed=");
        USBSerial_write('0' + drain());
        put_s(" src_cc=");
        USBSerial_write(linked() ? '1' + device.src_cc2 : '0');
        put_s(" dst_cc=");
        USBSerial_write(linked() ? '1' + device.dst_cc2 : '0');
    }
}
static void execute_line(void) {
    char *arg = line;
    while (*arg && *arg != ' ' && *arg != '\t')
        arg++;
    if (*arg)
        *arg++ = 0;
    while (*arg == ' ' || *arg == '\t')
        arg++;
    if (!strcmp(line, "cycle") || !strcmp(line, "reset")) {
        uint16_t ms = duration_ms(arg);
        if (!ms) {
            put_s("ERR duration 0.01-60 seconds");
            return;
        }
        command(millis(), true, ms);
        drive();
        put_s("OK cycling");
    } else if (!strcmp(line, "led")) {
        if (!strcmp(arg, "auto"))
            led_mode = 0;
        else if (!strcmp(arg, "on"))
            led_mode = 1;
        else if (!strcmp(arg, "off"))
            led_mode = 2;
        else {
            put_s("ERR led on|off|auto");
            return;
        }
        drive();
        put_s("OK led=");
        put_s(arg);
    } else if (*arg)
        put_s("ERR unexpected argument");
    else if (!strcmp(line, "off") || !strcmp(line, "on")) {
        bool start = line[1] == 'n';
        if (!start || device.state != RUN) {
            command(millis(), start, 0);
            drive();
        }
        status_line(false);
    } else if (!strcmp(line, "status") || !strcmp(line, "detail"))
        status_line(line[0] == 'd');
    else if (!strcmp(line, "id"))
        put_s("DEVICE tscircuit resetter 3.3.0");
    else if (!strcmp(line, "help") || !strcmp(line, "?"))
        put_s("id | status | detail | on | off | cycle [seconds] | reset [seconds] | led "
              "on|off|auto");
    else
        put_s("ERR unknown command");
}

static void output_pin(uint8_t pin, bool high) {
    digitalWrite(pin, high);
    pinMode(pin, OUTPUT);
    digitalWrite(pin, high);
}
void setup(void) {
    output_pin(PIN_SW_OFF, HIGH);
    output_pin(PIN_POWER_EN, LOW);
    output_pin(PIN_LINK, LOW);
    output_pin(PIN_BLEED, LOW);
    output_pin(PIN_SEL_SRC, LOW);
    output_pin(PIN_SEL_DST, LOW);
    output_pin(PIN_LED_RED, HIGH);
    output_pin(PIN_LED_GREEN, HIGH);
    pinMode(PIN_PROBE, INPUT);
    pinMode(PIN_PG, INPUT);
    pinMode(PIN_CC_SRC_ADC, INPUT);
    pinMode(PIN_CC_DST_ADC, INPUT);
    pinMode(PIN_SENSE_IN, INPUT);
    pinMode(PIN_SENSE_OUT, INPUT);
    // One watchdog tick every 65536 CPU clocks. Reload at 210 for about 251 ms.
    WDOG_COUNT = 210;
    EA = 0;
    SAFE_MOD = 0x55;
    SAFE_MOD = 0xaa;
    GLOBAL_CFG |= bWDOG_EN;
    SAFE_MOD = 0;
    EA = 1;
    drive();
}
void loop(void) {
    uint16_t src = 0, dst = 0;
    vin = read_mv(PIN_SENSE_IN, 30300);
    vout = read_mv(PIN_SENSE_OUT, 30300);
    pg = digitalRead(PIN_PG);
    if (probing()) {
        src = read_mv(PIN_CC_SRC_ADC, 6600);
        dst = read_mv(PIN_CC_DST_ADC, 6600);
    }
    tick(millis(), vin, vout, pg, src, dst);
    drive();
    WDOG_COUNT = 210;
    if (USBSerial_available()) {
        char ch = USBSerial_read();
        if (ch == '\r' || ch == '\n') {
            if (used || reject_line) {
                line[used] = 0;
                if (reject_line)
                    put_s("ERR invalid line");
                else
                    execute_line();
                USBSerial_write('\n');
                USBSerial_flush();
            }
            used = 0;
            reject_line = false;
        } else if (used >= sizeof(line) - 1 || (!ch || (ch < ' ' && ch != '\t')))
            reject_line = true;
        else
            line[used++] = ch;
    }
}
