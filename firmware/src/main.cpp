#include <Arduino.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <ESP32Servo.h>
const char* WIFI_SSID="NOME_DO_WIFI";
const char* WIFI_PASSWORD="SENHA_DO_WIFI";
const char* SERVER_URL="http://192.168.0.50:3000/api/sensors";
const char* API_KEY="ParkControl123";
const int trig[]={25,21,22,23,26}, echo[]={34,35,32,33,27};
const int green[]={2,4,5,12}, red[]={13,14,15,18};
const int LIMITE=15, FECHADA=0, ABERTA=90;
Servo servo;
int state[4]={-1,-1,-1,-1}, candidate[4]={-1,-1,-1,-1}, count[4]={0,0,0,0};
bool gateOpen=false, armed=true;
unsigned long clearSince=0,lastSend=0,lastReconnect=0;
int measure(int i){
 digitalWrite(trig[i],LOW); delayMicroseconds(2); digitalWrite(trig[i],HIGH); delayMicroseconds(10); digitalWrite(trig[i],LOW);
 unsigned long t=pulseIn(echo[i],HIGH,30000); delay(60);
 return t ? max(1,(int)(t*0.0343/2)) : -1;
}
void setup(){
 Serial.begin(9600);
 for(int i=0;i<5;i++){pinMode(trig[i],OUTPUT); digitalWrite(trig[i],LOW); pinMode(echo[i],INPUT);}
 for(int i=0;i<4;i++){pinMode(green[i],OUTPUT);pinMode(red[i],OUTPUT);digitalWrite(green[i],LOW);digitalWrite(red[i],LOW);}
 servo.setPeriodHertz(50); servo.attach(19,500,2400); servo.write(FECHADA);
 WiFi.mode(WIFI_STA); WiFi.begin(WIFI_SSID,WIFI_PASSWORD);
}
void loop(){
 bool freeSpot=false;
 for(int i=0;i<4;i++){
  int d=measure(i); int next=d<0?-1:(d<LIMITE?1:0);
  if(next!=candidate[i]){candidate[i]=next;count[i]=1;}else if(count[i]<3)count[i]++;
  if(next<0){state[i]=-1;}else if(count[i]>=3)state[i]=next;
  digitalWrite(red[i],state[i]==1); digitalWrite(green[i],state[i]==0);
  freeSpot |= state[i]==0 && next==0;
 }
 int entry=measure(4); bool present=entry>0 && entry<LIMITE;
 if(!gateOpen && armed && present && freeSpot){servo.write(ABERTA);gateOpen=true;armed=false;clearSince=0;}
 if(gateOpen){
  if(entry>=LIMITE){if(!clearSince)clearSince=millis(); if(millis()-clearSince>=2500){servo.write(FECHADA);gateOpen=false;armed=true;}}
  else clearSince=0;
 }
 if(!gateOpen && entry>=LIMITE)armed=true;
 if(WiFi.status()!=WL_CONNECTED){if(millis()-lastReconnect>=10000){lastReconnect=millis();WiFi.reconnect();}return;}
 if(millis()-lastSend>=1000){lastSend=millis();String json="{\"slots\":[";
 for(int i=0;i<4;i++){if(i)json+=",";json+=(state[i]<0?"null":state[i]?"true":"false");}
 json+="],\"gateOpen\":";json+=gateOpen?"true":"false";json+="}";
 HTTPClient http;http.setConnectTimeout(500);http.setTimeout(500);http.begin(SERVER_URL);http.addHeader("Content-Type","application/json");http.addHeader("X-API-Key",API_KEY);Serial.printf("HTTP %d\n",http.POST(json));http.end();
 }
}
