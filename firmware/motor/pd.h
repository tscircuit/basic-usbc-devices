// HUSB238 at 7-bit address 0x08. P1.6 and P1.7 are open-drain.
// Abort a stuck bus instead of blocking the motor timeout on clock stretch.
#define SDA P1_6
#define SCL P1_7
static void halfClock(void) { delayMicroseconds(5); }

static uint8_t highClock(void) {
  SCL = 1;
  halfClock();
  return SCL;
}

static void busStop(void) {
  SCL = 0; SDA = 0; halfClock();
  highClock(); SDA = 1; halfClock();
}

static uint8_t sendByte(uint8_t dataByte) {
  uint8_t i, ack;
  for (i = 0; i < 8; ++i) {
    SDA = (dataByte & 0x80) != 0;
    halfClock();
    if (!highClock()) return 0;
    SCL = 0;
    dataByte <<= 1;
  }
  SDA = 1; halfClock();
  if (!highClock()) return 0;
  ack = !SDA;
  SCL = 0;
  return ack;
}

static uint8_t addressBus(uint8_t address) {
  SDA = 1; halfClock();
  if (!highClock() || !SDA) return 0;
  SDA = 0; halfClock(); SCL = 0;
  return sendByte(address);
}

static uint8_t writePD(uint8_t reg, uint8_t value) {
  uint8_t ok = addressBus(0x10) && sendByte(reg) && sendByte(value);
  busStop();
  return ok;
}

// 0xff is invalid for all contract and capability registers used here.
static uint8_t readPD(uint8_t reg) {
  uint8_t value = 0, i;
  if (!addressBus(0x10) || !sendByte(reg) || !addressBus(0x11)) goto failed;
  SDA = 1;
  for (i = 0; i < 8; ++i) {
    halfClock();
    if (!highClock()) goto failed;
    value = (value << 1) | (SDA ? 1 : 0);
    SCL = 0;
  }
  halfClock();
  if (!highClock()) goto failed;  // NACK the final byte
  busStop();
  return value;
failed:
  busStop();
  return 0xff;
}
