// The PDO selection field (08h) and the negotiated voltage field (00h)
// use different encodings at 15 and 20 V. Never choose the nearest PDO.
#include <stdint.h>
static uint8_t voltageCode(uint8_t volts) {
  switch (volts) {
    case 5: return 1;
    case 9: return 2;
    case 12: return 3;
    case 15: return 4;
    case 20: return 6;
    default: return 0;
  }
}

static uint8_t selection(uint8_t code) {
  return (code < 4 ? code : code + 4) << 4;
}

static uint8_t offered(uint8_t capability) {
  // Detected bit, at least 1.25 A. A failed bus read returns 0xff.
  return capability != 0xff && (capability & 0x80) && (capability & 15) >= 3;
}

static uint8_t contractOK(uint8_t code, uint8_t status, uint8_t attach) {
  return code && (status >> 4) == code && (status & 15) >= 3 &&
         (attach & 0x78) == 0x48;  // CC attached and PD response = success
}

static uint8_t railOK(uint8_t volts, uint8_t adc) {
  // 82k / 13k divider, VCC = 4.5 V, 8-bit ADC. Same counts as 91k / 10k at
  // 3.3 V within 1.4%. Allow about +/- 8%.
  uint16_t scaled = (uint16_t)adc * 13;
  return volts && scaled >= (uint16_t)volts * 92 && scaled <= (uint16_t)volts * 108;
}
