// ============================================================
//  AgriSense — Soil Monitor (Arduino Uno/Mega)
//  No WiFi — sends JSON over Serial USB to PC Python bridge
//
//  Sensors wired:
//    Moisture  → A0
//    pH        → A1
//    EC        → A2
//    DS18B20   → D4  (soil temperature)
//    DHT22     → D5  (air temp + humidity)
// ============================================================

#include <OneWire.h>
#include <DallasTemperature.h>
#include <DHT.h>
#include <ArduinoJson.h>

// ---------- Pins ----------
#define MOISTURE_PIN  A0
#define PH_PIN        A1
#define EC_PIN        A2
#define RELAY_PIN      8
#define LED_PIN       13
#define DS18B20_PIN    4
#define DHT_PIN        5
#define DHT_TYPE      DHT22

// ---------- Smoothing ----------
const int NUM_SAMPLES = 8;
int moistureSamples[NUM_SAMPLES];
int sampleIndex = 0;

// ---------- Thresholds ----------
const int DRY_THRESHOLD  = 350;
const int WET_THRESHOLD  = 520;
const unsigned long MAX_PUMP_MS = 30UL * 1000UL;
unsigned long pumpStartTime = 0;
bool pumpState = false;

// ---------- Sensor objects ----------
OneWire           oneWire(DS18B20_PIN);
DallasTemperature ds18b20(&oneWire);
DHT               dht(DHT_PIN, DHT_TYPE);

// ---------- Timing ----------
const unsigned long READ_INTERVAL = 2000;
unsigned long lastReadTime = 0;

// ============================================================
void setup() {
  Serial.begin(9600);
  pinMode(RELAY_PIN, OUTPUT);
  pinMode(LED_PIN,   OUTPUT);
  digitalWrite(RELAY_PIN, HIGH);
  digitalWrite(LED_PIN,   LOW);

  ds18b20.begin();
  dht.begin();

  for (int i = 0; i < NUM_SAMPLES; i++)
    moistureSamples[i] = analogRead(MOISTURE_PIN);

  delay(200);
}

// ============================================================
void loop() {
  unsigned long now = millis();
  if (now - lastReadTime < READ_INTERVAL) return;
  lastReadTime = now;

  int   moisture = getSmoothedMoisture();
  float soilTemp = getSoilTemp();
  float pH       = getSoilPH();
  float ec       = getEC();
  float airTemp  = dht.readTemperature();
  float humidity = dht.readHumidity();

  // Pump logic
  if (!pumpState && moisture < DRY_THRESHOLD)  relayOn();
  else if (pumpState && moisture > WET_THRESHOLD) relayOff();
  if (pumpState && (millis() - pumpStartTime > MAX_PUMP_MS)) {
    relayOff();
  }

  // Send JSON over Serial (Python bridge reads this)
  StaticJsonDocument<256> doc;
  doc["moisture"]   = moisture;
  doc["soil_temp"]  = soilTemp;
  doc["soil_ph"]    = pH;
  doc["ec"]         = ec;
  doc["air_temp"]   = airTemp;
  doc["humidity"]   = humidity;
  doc["light"]      = 0;        // no BH1750 on Uno version
  doc["nitrogen"]   = 0;        // no RS485 NPK on Uno version
  doc["phosphorus"] = 0;
  doc["potassium"]  = 0;
  doc["pump_state"] = pumpState;
  doc["source"]     = "uno_soil";

  serializeJson(doc, Serial);
  Serial.println();   // newline so bridge knows the line is complete
}

// ============================================================
void relayOn() {
  digitalWrite(RELAY_PIN, LOW);
  digitalWrite(LED_PIN,   HIGH);
  pumpState     = true;
  pumpStartTime = millis();
}

void relayOff() {
  digitalWrite(RELAY_PIN, HIGH);
  digitalWrite(LED_PIN,   LOW);
  pumpState     = false;
  pumpStartTime = 0;
}

int getSmoothedMoisture() {
  moistureSamples[sampleIndex] = analogRead(MOISTURE_PIN);
  sampleIndex = (sampleIndex + 1) % NUM_SAMPLES;
  long sum = 0;
  for (int i = 0; i < NUM_SAMPLES; i++) sum += moistureSamples[i];
  return (int)(sum / NUM_SAMPLES);
}

float getSoilTemp() {
  ds18b20.requestTemperatures();
  float t = ds18b20.getTempCByIndex(0);
  return (t == DEVICE_DISCONNECTED_C) ? -999.0 : t;
}

float getSoilPH() {
  int   raw     = analogRead(PH_PIN);
  float voltage = raw * (5.0 / 1023.0);   // Uno = 10-bit, 5V ref
  float ph      = -5.70 * voltage + 21.34;  // calibrate SLOPE+OFFSET for your module
  return constrain(ph, 0.0, 14.0);
}

float getEC() {
  int   raw     = analogRead(EC_PIN);
  float voltage = raw * (5.0 / 1023.0);
  return voltage * 1.9;   // calibrate for your EC module
}
