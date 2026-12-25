#ifndef RESET_V3_COMMANDS_H
#define RESET_V3_COMMANDS_H
#include <stdint.h>

// Parse seconds without pulling a floating-point library into the 8051 image.
// Zero is the invalid sentinel. The state machine enforces a 100 ms low dwell.
static uint16_t duration_ms(const char *s) {
    uint16_t value = 0;
    uint8_t scale = 100;
    if (!*s)
        return 1000;
    while (*s >= '0' && *s <= '9') {
        value = value * 10 + (*s++ - '0');
        if (value > 60)
            return 0;
    }
    value *= 1000;
    if (*s == '.') {
        s++;
        while (*s >= '0' && *s <= '9' && scale) {
            value += (*s++ - '0') * scale;
            scale /= 10;
        }
    }
    return !*s && value >= 10 && value <= 60000 ? value : 0;
}
#endif
