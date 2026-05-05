// ============================================================
//  AgriSense — Water Quality + Irrigation Monitor (ESP32 WiFi)
//  Posts live sensor data directly to the deployed Django backend.
//
//  Update WIFI_SSID, WIFI_PASSWORD, SERVER_URL, and API_TOKEN.
//  SERVER_URL example:
//    https://your-backend-domain.com/api/sensors/readings/
// ============================================================

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

const char* WIFI_SSID = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";
const char* SERVER_URL = "https://your-backend-domain.com/api/sensors/readings/";
const char* API_TOKEN = "YOUR_DJANGO_TOKEN";

const int pHPin = 36;
const int levelPin = 39;
const int tdsPin = 34;
const int moisturePin = 35;
const int relayPin = 26;
const int ledPin = 2;

const int NUM_SAMPLES = 8;
int moistureSamples[NUM_SAMPLES];
int sampleIndex = 0;

const int dryThreshold = 350;
const int wetThreshold = 520;
const unsigned long MAX_WATER_TIME = 30UL * 1000UL;
const unsigned long READ_INTERVAL = 1500;

float calibration_value = 28.33;
unsigned long pumpStartTime = 0;
unsigned long lastReadTime = 0;
bool pumpState = false;

void setup() {
  Serial.begin(115200);
  pinMode(relayPin, OUTPUT);
  pinMode(ledPin, OUTPUT);
  digitalWrite(relayPin, HIGH);
  digitalWrite(ledPin, LOW);

  for (int i = 0; i < NUM_SAMPLES; i++) {
    moistureSamples[i] = analogRead(moisturePin);
  }

  connectWiFi();
}

void connectWiFi() {
  Serial.print("[WiFi] Connecting");
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.print("\n[WiFi] Connected. IP: ");
  Serial.println(WiFi.localIP());
}

void relayOn() {
  digitalWrite(relayPin, LOW);
  digitalWrite(ledPin, HIGH);
  pumpState = true;
  pumpStartTime = millis();
}

void relayOff() {
  digitalWrite(relayPin, HIGH);
  digitalWrite(ledPin, LOW);
  pumpState = false;
  pumpStartTime = 0;
}

int getSmoothedMoisture() {
  moistureSamples[sampleIndex] = analogRead(moisturePin);
  sampleIndex = (sampleIndex + 1) % NUM_SAMPLES;

  long sum = 0;
  for (int i = 0; i < NUM_SAMPLES; i++) {
    sum += moistureSamples[i];
  }
  return (int)(sum / NUM_SAMPLES);
}

void sendReading(float waterPH, float tds, int waterLevel, bool waterSafe,
                 int moisture, bool pump) {
  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
  }

  StaticJsonDocument<256> doc;
  doc["water_ph"] = round(waterPH * 100.0) / 100.0;
  doc["tds"] = round(tds * 10.0) / 10.0;
  doc["water_level_percent"] = waterLevel;
  doc["water_safe"] = waterSafe;
  doc["moisture"] = moisture;
  doc["pump_state"] = pump;
  doc["source"] = "esp32_wifi";

  String payload;
  serializeJson(doc, payload);

  HTTPClient http;
  http.begin(SERVER_URL);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("Authorization", String("Token ") + API_TOKEN);

  int code = http.POST(payload);
  Serial.print("[HTTP] ");
  Serial.print(code);
  Serial.print(" ");
  Serial.println(payload);
  http.end();
}

void loop() {
  unsigned long now = millis();
  if (now - lastReadTime < READ_INTERVAL) return;
  lastReadTime = now;

  int phRaw = analogRead(pHPin);
  float voltage = phRaw * (3.3 / 4095.0);
  float pHValue = -5.70 * voltage + calibration_value;

  int levelRaw = analogRead(levelPin);
  int levelPercent;
  if (levelRaw <= 2520) levelPercent = 0;
  else if (levelRaw >= 2920) levelPercent = 100;
  else levelPercent = map(levelRaw, 2520, 2920, 0, 100);
  levelPercent = constrain(levelPercent, 0, 100);

  int tdsRaw = analogRead(tdsPin);
  float tdsVoltage = tdsRaw * (3.3 / 4095.0);
  float tdsValue = (133.42 * tdsVoltage * tdsVoltage * tdsVoltage
                  - 255.86 * tdsVoltage * tdsVoltage
                  + 857.39 * tdsVoltage) * 0.5;

  int moisture = getSmoothedMoisture();

  if (!pumpState && moisture < dryThreshold) {
    relayOn();
  } else if (pumpState && moisture > wetThreshold) {
    relayOff();
  }

  if (pumpState && (millis() - pumpStartTime > MAX_WATER_TIME)) {
    relayOff();
  }

  bool waterSafe = true;
  if (pHValue < 6.5 || pHValue > 8.5) waterSafe = false;
  if (tdsValue > 300) waterSafe = false;
  if (levelPercent < 10) waterSafe = false;

  sendReading(pHValue, tdsValue, levelPercent, waterSafe, moisture, pumpState);
}
