// CH552E at 5 V. P1.4 drives the FET, P1.5 sinks the independent status LED.
#include "src/userUsbCdc/USBCDC.h"
#include "frame.h"

extern __xdata volatile uint8_t UsbConfig, USBByteCountEP2;
extern volatile __bit UpPoint2BusyFlag;
static volatile uint8_t resetPending;
static uint32_t started, lastByte;
static uint16_t duration;

// Called from the USB ISR on reset, SET_CONFIGURATION and suspend. A quick
// suspend/resume must invalidate a partial or buffered command too.
void relayUsbStop(void) {
  P1_4 = 0;
  P1_5 = 1;
  resetPending = 1;
  USBByteCountEP2 = 0;
  UpPoint2BusyFlag = 0;
  UEP2_T_LEN = 0;
  UEP2_CTRL = (UEP2_CTRL & ~(MASK_UEP_R_RES | MASK_UEP_T_RES)) | UEP_R_RES_ACK | UEP_T_RES_NAK;
}

void setup(void) {
  P1_4 = 0;
  pinMode(14, OUTPUT);
  P1_5 = 1;
  pinMode(15, OUTPUT);
  USBInit();
}

static uint8_t executeCommand(uint32_t now) {
  uint16_t ms;
#ifdef USB_ELECTROMAGNET
  // Never latch the coil or extend an active pulse. Zero cancels immediately.
  if (opcode == 0x40 && length == 2) {
    ms = (uint16_t)payload[0] | ((uint16_t)payload[1] << 8);
    if (ms && (ms < 20 || ms > 10000 || duration)) return 4;
    duration = ms;
    started = now;
    P1_4 = ms != 0;
#else
  if (opcode == 0x30 && length == 1 && payload[0] <= 1) {
    duration = 0;
    P1_4 = payload[0];
  } else if (opcode == 0x31 && length == 2) {
    ms = (uint16_t)payload[0] | ((uint16_t)payload[1] << 8);
    if (ms < 20 || ms > 60000) return 4;
    duration = ms;
    started = now;
    P1_4 = 1;
#endif
  } else if (opcode == 0x20 && length == 1 && payload[0] <= 1) {
    P1_5 = !payload[0];
  } else {
    return 4;
  }
  return 0;
}

void loop(void) {
  uint32_t now = millis();
  uint8_t result;
  if (resetPending || UsbConfig != 1 || (USB_MIS_ST & bUMS_SUSPEND)) {
    P1_4 = 0;
    P1_5 = 1;
    duration = 0;
    frame_reset();
    resetPending = 0;
    if (USB_MIS_ST & bUMS_SUSPEND) {
      SAFE_MOD = 0x55; SAFE_MOD = 0xaa; WAKE_CTRL = bWAK_BY_USB; SAFE_MOD = 0;
      if (USB_MIS_ST & bUMS_SUSPEND) PCON |= PD;
      SAFE_MOD = 0x55; SAFE_MOD = 0xaa; WAKE_CTRL = 0; SAFE_MOD = 0;
    }
    return;
  }

  if (duration && (uint32_t)(now - started) >= duration) {
    P1_4 = 0;
    duration = 0;
  }
  if (state && (uint32_t)(now - lastByte) > 250) frame_reset();

  // Never wait for the host to read an ACK while a pulse is counting down.
  // Consume one byte per iteration, atomically with respect to USB reset.
  if (UpPoint2BusyFlag || !USBSerial_available()) return;
  EA = 0;
  if (!resetPending && UsbConfig == 1 && !(USB_MIS_ST & bUMS_SUSPEND)) {
    lastByte = now;
    result = frame_byte((uint8_t)USBSerial_read());
    if (result) {
      if (result == 1) result = executeCommand(now);
      USBSerial_write(0xac);
      USBSerial_write(sequence);
      USBSerial_write(result);
      USBSerial_flush();
    }
  }
  EA = 1;
}
