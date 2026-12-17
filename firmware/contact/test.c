// Exercise the actual sketch with a simulated GPIO, clock and serial host.
#include <assert.h>
#include <stdint.h>
#include <string.h>
#include <stdio.h>
#define __USB_CDC_H__
#define __code
#define __xdata
#define __bit uint8_t
#define INPUT 0
#define OUTPUT 1
#define bUMS_SUSPEND 4
static uint8_t factory[]={0xDE,0x01,0x34,0xAB};
#define ROM_CHIP_ID_LO factory
volatile uint8_t UsbConfig, controlLineState, UpPoint2BusyFlag, contactReset;
uint16_t SerialDescriptor[9];
static uint8_t P1_4, P1_5, USB_MIS_ST;
static uint32_t clockMs;
static const char *rx="";
static char tx[512];
static size_t pos;
static void pinMode(int pin,int mode){assert((pin==14 && mode==INPUT)||(pin==15 && mode==OUTPUT));}
static void USBInit(void){}
static uint32_t millis(void){return clockMs;}
static int USBSerial_available(void){return *rx!=0;}
static char USBSerial_read(void){return *rx++;}
static void USBSerial_write(char c){assert(pos+1<sizeof tx);tx[pos++]=c;tx[pos]=0;}
static void USBSerial_flush(void){}
#include "contact.ino"
static void request(const char *input,const char *expected){
  pos=0;tx[0]=0;rx=input;while(*rx)loop();
  assert(!strcmp(tx,expected));
}
int main(void){
  const uint8_t rest=CONTACT_KIND!=3;
  P1_4=rest;setup();loop();
  assert(P1_5 && SerialDescriptor[0]==0x0312);
  const char *uid="DE0134AB";
  for(int i=0;i<8;i++)assert(SerialDescriptor[i+1]==uid[i]);
  P1_4=!rest;loop();clockMs=19;loop();assert(P1_5);
  P1_4=rest;loop();clockMs=21;P1_4=!rest;loop();
  clockMs=40;loop();assert(P1_5);clockMs=41;loop();assert(!P1_5);
  UsbConfig=controlLineState=1;
  request("id\n","DEVICE tscircuit " CONTACT_NAME " 1.0.0\n");
  request("uid\n","UID DE0134AB\n");
  request("status\n","");loop();assert(!strcmp(tx,"STATE 1\n"));
  request("led off\n","OK led=off\n");loop();assert(P1_5);
  controlLineState=0;loop();assert(!P1_5);
  controlLineState=1;
  request("led off\n","OK led=off\n");USB_MIS_ST=4;loop();assert(!P1_5);
  USB_MIS_ST=0;pos=0;loop();assert(!strcmp(tx,"STATE 1\n"));
  UpPoint2BusyFlag=1;
  P1_4=rest;clockMs=UINT32_MAX-9;loop();clockMs=10;loop();assert(P1_5);
  UpPoint2BusyFlag=0;
  request("led on\n","OK led=on\n");loop();assert(!P1_5);
  request("led auto\n","OK led=auto\n");loop();assert(P1_5);
  request("led on\0","");contactReset=1;loop();
  request("id\n","DEVICE tscircuit " CONTACT_NAME " 1.0.0\n");
  puts(CONTACT_NAME " passed");
}
