#ifdef SDCC
#include "src/userUsbCdc/USBCDC.h"
#endif
#include "frame.h"
#include "contract.h"
#ifdef SDCC
#include "pd.h"

extern __xdata volatile uint8_t UsbConfig, USBByteCountEP2;
extern volatile __bit UpPoint2BusyFlag;
#endif
#define WAKE P3_2
#define PHASE P3_1
#define FAULT_N P3_0
#define POWER_LED P1_0
#define PDO_LED P1_1
#define DRIVER_LED P3_5

static volatile uint8_t resetPending;
static uint8_t target;
static uint16_t duration;
static uint32_t started, lastByte, lastSample;

static void disableBridge(void) {
  WAKE = 0;
  PWM_CTRL &= ~bPWM1_OUT_EN;
  P1_5 = 0;
  duration = 0;
  target = 0;
}

// Reuse the relay variant of the repository's CDC reset/suspend callbacks.
// In the ISR, only touch registers and a flag. The loop discards parser state.
void relayUsbStop(void) {
  WAKE = 0;
  PWM_CTRL &= ~bPWM1_OUT_EN;
  P1_5 = 0;
  resetPending = 1;
  USBByteCountEP2 = 0;
  UpPoint2BusyFlag = 0;
  UEP2_T_LEN = 0;
  UEP2_CTRL = (UEP2_CTRL & ~(MASK_UEP_R_RES | MASK_UEP_T_RES)) | UEP_R_RES_ACK | UEP_T_RES_NAK;
}

void setup(void) {
  disableBridge();
  pinMode(32, OUTPUT); pinMode(15, OUTPUT);
  PHASE = 0; pinMode(31, OUTPUT);
  pinMode(30, INPUT); pinMode(14, INPUT);
  SDA = 1; SCL = 1;
  pinMode(16, OUTPUT_OD); pinMode(17, OUTPUT_OD);
  POWER_LED = 1; PDO_LED = 1; DRIVER_LED = 1;
  pinMode(10, OUTPUT); pinMode(11, OUTPUT); pinMode(35, OUTPUT);
  USBInit();
}

static uint8_t connected(void) {
  return !resetPending && UsbConfig == 1 && !(USB_MIS_ST & bUMS_SUSPEND);
}

static uint8_t powerValid(uint8_t volts) {
  uint8_t status = readPD(0);
  return contractOK(voltageCode(volts), status, readPD(1)) && railOK(volts, analogRead(14));
}

// Only negotiate while asleep. A separate run frame must arrive within 1.5 s
// after this ACK so even a late PD transition cannot start the motor by itself.
static uint8_t prepare(uint8_t volts) {
  uint8_t code = voltageCode(volts);
  uint32_t since;
  if (duration || !code) return 4;
  disableBridge();
  PDO_LED = 1; DRIVER_LED = 1;
  if (analogRead(14) < 30) { POWER_LED = 0; return 5; }
  if (!offered(readPD(1 + code)) || !writePD(8, selection(code)) || !writePD(9, 1))
    goto failed;
  since = millis();
  while (connected() && (uint32_t)(millis() - since) < 1100) {
    delay(10);
    if (powerValid(volts)) {
      delay(30);
      if (connected() && powerValid(volts)) {
        target = volts;
        started = millis();
        return 0;
      }
    }
  }
failed:
  PDO_LED = 0;
  return 6;
}

static uint8_t runMotor(void) {
  uint16_t ms = (uint16_t)payload[3] | ((uint16_t)payload[4] << 8);
  if (duration || !target || payload[0] != target || payload[1] > 1 || !payload[2] ||
      ms < 20 || ms > 10000 || (uint32_t)(millis() - started) >= 1500) return 4;
  if (!powerValid(target)) { disableBridge(); PDO_LED = 0; return 6; }
  EA = 0;
  if (connected()) { PHASE = payload[1]; WAKE = 1; }
  EA = 1;
  delay(2);  // DRV8876 tWAKE <= 1 ms
  if (!FAULT_N) { disableBridge(); DRIVER_LED = 0; return 7; }
  started = millis();
  EA = 0;
  if (connected()) {
    duration = ms;
    PWM_DATA1 = payload[2];
    PWM_CTRL |= bPWM1_OUT_EN;
  }
  EA = 1;
  return 0;
}

static uint8_t command(void) {
  if (opcode == 0x50 && length == 0) {
    disableBridge();
    PDO_LED = 1; DRIVER_LED = 1;
    return 0;
  }
  if (opcode == 0x51 && length == 1) return prepare(payload[0]);
  if (opcode == 0x52 && length == 5) return runMotor();
  return 4;
}

void loop(void) {
  uint32_t now = millis();
  uint8_t result;
  if (!connected()) {
    disableBridge();
    POWER_LED = 1; PDO_LED = 1; DRIVER_LED = 1;
    frame_reset();
    resetPending = 0;
    if (USB_MIS_ST & bUMS_SUSPEND) {
      SAFE_MOD = 0x55; SAFE_MOD = 0xaa; WAKE_CTRL = bWAK_BY_USB; SAFE_MOD = 0;
      if (USB_MIS_ST & bUMS_SUSPEND) PCON |= PD;
      SAFE_MOD = 0x55; SAFE_MOD = 0xaa; WAKE_CTRL = 0; SAFE_MOD = 0;
    }
    return;
  }

  if (duration && !FAULT_N) { disableBridge(); DRIVER_LED = 0; }
  if (target && (uint32_t)(now - started) >= (duration ? duration : 1500)) disableBridge();
  if ((uint32_t)(now - lastSample) >= 5) {
    lastSample = now;
    POWER_LED = analogRead(14) >= 30;
    if (target && !powerValid(target)) { disableBridge(); PDO_LED = 0; }
  }

  if (state && (uint32_t)(now - lastByte) > 250) frame_reset();
  if (UpPoint2BusyFlag || !USBSerial_available()) return;
  EA = 0;
  result = 0;
  if (connected()) {
    lastByte = now;
    result = frame_byte((uint8_t)USBSerial_read());
  }
  EA = 1;
  if (!result) return;
  if (result == 1) result = command();
  EA = 0;
  if (connected()) {
    USBSerial_write(0xac);
    USBSerial_write(sequence);
    USBSerial_write(result);
    USBSerial_flush();
  }
  EA = 1;
}
