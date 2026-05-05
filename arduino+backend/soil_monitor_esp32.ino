// ============================================================
//  AgriSense — Soil Monitor (ESP32 + WiFi)
//  Sensors wired:
//    Moisture  → A0  (GPIO36)
//    Soil Temp → DS18B20 on GPIO4
//    pH        → pH sensor module → A3 (GPIO39)
//    NPK       → RS485 NPK sensor on UART2 (GPIO16=RX2, GPIO17=TX2)
//    DHT22     → GPIO5  (air temp + humidity)
//    BH1750    → I2C SDA=GPIO21 SCL=GPIO22
//    EC        → EC module analog → A6 (GPIO34)
// ============================================================

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <DHT.h>
#include <Wire.h>
#include <BH1750.h>

// ---------- WiFi credentials ----------
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// ---------- Django backend URL ----------
// Replace with your PC/server IP where Django is running
const char* SERVER_URL = "http://192.168.1.100:8000/api/sensors/readings/";
const char* API_TOKEN  = "YOUR_API_TOKEN_HERE";   // set after Django login

// ---------- Pin definitions ----------
#define MOISTURE_PIN    36   // ADC1_CH0 (GPIO36 / VP)
#define PH_PIN          39   // ADC1_CH3 (GPIO39 / VN)
#define EC_PIN          34   // ADC1_CH6 (GPIO34)
#define RELAY_PIN        8
#define LED_PIN         13
#define DS18B20_PIN      4
#define DHT_PIN          5
#define DHT_TYPE        DHT22
#define RS485_RX        16
#define RS485_TX        17
#define RS485_DE        18   // DE/RE pin of MAX485

// ---------- Smoothing ----------
const int NUM_SAMPLES = 8;
int moistureSamples[NUM_SAMPLES];
int sampleIndex = 0;

// ---------- Pump thresholds ----------
const int DRY_THRESHOLD  = 350;
const int WET_THRESHOLD  = 520;
const unsigned long MAX_PUMP_MS = 30UL * 1000UL;
unsigned long pumpStartTime = 0;
bool pumpState = false;

// ---------- Sensor objects ----------
OneWire           oneWire(DS18B20_PIN);
DallasTemperature ds18b20(&oneWire);
DHT               dht(DHT_PIN, DHT_TYPE);
BH1750            lightMeter;

// ---------- NPK RS485 command ----------
// Standard NPK sensor query command (7-in-1 sensor)
const byte NPK_CMD[]   = {0x01, 0x03, 0x00, 0x00, 0x00, 0x07, 0x04, 0x08};
const int  NPK_CMD_LEN = 8;

// ---------- Timing ----------
const unsigned long READ_INTERVAL = 2000;   // 2 s between readings
unsigned long lastReadTime = 0;

// ============================================================
//  Setup
// ============================================================
void setup() {
  Serial.begin(115200);
  Serial2.begin(9600, SERIAL_8N1, RS485_RX, RS485_TX);

  pinMode(RELAY_PIN, OUTPUT);
  pinMode(LED_PIN,   OUTPUT);
  pinMode(RS485_DE,  OUTPUT);
  digitalWrite(RELAY_PIN, HIGH);  // relay OFF (active-low)
  digitalWrite(LED_PIN,   LOW);
  digitalWrite(RS485_DE,  LOW);   // RS485 receive mode

  ds18b20.begin();
  dht.begin();
  Wire.begin();
  lightMeter.begin();

  // Pre-fill moisture buffer
  for (int i = 0; i < NUM_SAMPLES; i++)
    moistureSamples[i] = analogRead(MOISTURE_PIN);

  connectWiFi();
}

// ============================================================
//  Main loop
// ============================================================
void loop() {
  // Reconnect WiFi if dropped
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[WiFi] Disconnected — reconnecting...");
    connectWiFi();
  }

  unsigned long now = millis();
  if (now - lastReadTime >= READ_INTERVAL) {
    lastReadTime = now;

    // --- Read all sensors ---
    int   moisture  = getSmoothedMoisture();
    float soilTemp  = getSoilTemp();
    float pH        = getSoilPH();
    float ec        = getEC();
    float airTemp   = dht.readTemperature();
    float humidity  = dht.readHumidity();
    float lux       = lightMeter.readLightLevel();

    NPKData npk     = getNPK();

    // --- Pump logic (mirrors original Arduino code) ---
    if (!pumpState && moisture < DRY_THRESHOLD) {
      relayOn();
    } else if (pumpState && moisture > WET_THRESHOLD) {
      relayOff();
    }
    if (pumpState && (millis() - pumpStartTime > MAX_PUMP_MS)) {
      Serial.println("[PUMP] Max water time reached — turning off (safety).");
      relayOff();
    }

    // --- Debug print ---
    Serial.printf("[SENSOR] Moisture:%d Temp:%.1f pH:%.2f EC:%.2f Air:%.1f Hum:%.1f Lux:%.0f N:%d P:%d K:%d Pump:%s\n",
      moisture, soilTemp, pH, ec, airTemp, humidity, lux,
      npk.nitrogen, npk.phosphorus, npk.potassium,
      pumpState ? "ON" : "OFF");

    // --- Send to Django ---
    sendToDjango(moisture, soilTemp, pH, ec, airTemp, humidity, lux, npk, pumpState);
  }
}

// ============================================================
//  WiFi
// ============================================================
void connectWiFi() {
  Serial.printf("[WiFi] Connecting to %s", WIFI_SSID);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.printf("\n[WiFi] Connected. IP: %s\n", WiFi.localIP().toString().c_str());
  } else {
    Serial.println("\n[WiFi] Failed to connect — will retry next loop.");
  }
}

// ============================================================
//  Send data to Django via HTTP POST
// ============================================================
void sendToDjango(int moisture, float soilTemp, float pH, float ec,
                  float airTemp, float humidity, float lux,
                  NPKData npk, bool pump) {
  if (WiFi.status() != WL_CONNECTED) return;

  HTTPClient http;
  http.begin(SERVER_URL);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("Authorization", String("Token ") + API_TOKEN);

  // Build JSON payload
  StaticJsonDocument<512> doc;
  doc["moisture"]    = moisture;
  doc["soil_temp"]   = round(soilTemp * 10.0) / 10.0;
  doc["soil_ph"]     = round(pH * 100.0) / 100.0;
  doc["ec"]          = round(ec * 100.0) / 100.0;
  doc["air_temp"]    = round(airTemp * 10.0) / 10.0;
  doc["humidity"]    = round(humidity * 10.0) / 10.0;
  doc["light"]       = (int)lux;
  doc["nitrogen"]    = npk.nitrogen;
  doc["phosphorus"]  = npk.phosphorus;
  doc["potassium"]   = npk.potassium;
  doc["pump_state"]  = pump;
  doc["source"]      = "esp32_soil";

  String payload;
  serializeJson(doc, payload);

  int httpCode = http.POST(payload);

  if (httpCode == 201) {
    Serial.println("[HTTP] Data sent OK (201 Created)");
  } else if (httpCode > 0) {
    Serial.printf("[HTTP] Unexpected response: %d\n", httpCode);
  } else {
    Serial.printf("[HTTP] POST failed: %s\n", http.errorToString(httpCode).c_str());
  }

  http.end();
}

// ============================================================
//  Pump control
// ============================================================
void relayOn() {
  digitalWrite(RELAY_PIN, LOW);
  digitalWrite(LED_PIN,   HIGH);
  pumpState     = true;
  pumpStartTime = millis();
  Serial.println("[PUMP] ON");
}

void relayOff() {
  digitalWrite(RELAY_PIN, HIGH);
  digitalWrite(LED_PIN,   LOW);
  pumpState     = false;
  pumpStartTime = 0;
  Serial.println("[PUMP] OFF");
}

// ============================================================
//  Sensor readers
// ============================================================

// Moisture — 8-sample rolling average
int getSmoothedMoisture() {
  moistureSamples[sampleIndex] = analogRead(MOISTURE_PIN);
  sampleIndex = (sampleIndex + 1) % NUM_SAMPLES;
  long sum = 0;
  for (int i = 0; i < NUM_SAMPLES; i++) sum += moistureSamples[i];
  return (int)(sum / NUM_SAMPLES);
}

// Soil temperature via DS18B20
float getSoilTemp() {
  ds18b20.requestTemperatures();
  float t = ds18b20.getTempCByIndex(0);
  return (t == DEVICE_DISCONNECTED_C) ? -999.0 : t;
}

// Soil pH — analog voltage mapping
// Calibrate OFFSET and SLOPE for your specific pH module
float getSoilPH() {
  const float OFFSET = 0.0;
  const float SLOPE  = -5.70;    // typical for generic pH module
  int    raw     = analogRead(PH_PIN);
  float  voltage = raw * (3.3 / 4095.0);  // ESP32 = 12-bit ADC, 3.3V ref
  float  ph      = SLOPE * voltage + OFFSET + 7.0;
  ph = constrain(ph, 0.0, 14.0);
  return ph;
}

// EC (Electrical Conductivity) — analog
float getEC() {
  const float EC_SCALE = 0.0019;  // calibrate for your module
  int   raw = analogRead(EC_PIN);
  float voltage = raw * (3.3 / 4095.0);
  return voltage * EC_SCALE * 1000.0;  // returns dS/m
}

// NPK via RS485 Modbus sensor
struct NPKData { int nitrogen; int phosphorus; int potassium; };

NPKData getNPK() {
  NPKData result = {0, 0, 0};

  // Flush receive buffer
  while (Serial2.available()) Serial2.read();

  // Send query
  digitalWrite(RS485_DE, HIGH);  // transmit mode
  delayMicroseconds(100);
  Serial2.write(NPK_CMD, NPK_CMD_LEN);
  Serial2.flush();
  digitalWrite(RS485_DE, LOW);   // receive mode

  // Wait for response (19 bytes expected)
  unsigned long t = millis();
  while (Serial2.available() < 19 && millis() - t < 500) delay(10);

  if (Serial2.available() >= 19) {
    byte buf[19];
    Serial2.readBytes(buf, 19);
    // Modbus response: bytes 3-4 = N, 5-6 = P, 7-8 = K
    result.nitrogen   = (buf[3] << 8) | buf[4];
    result.phosphorus = (buf[5] << 8) | buf[6];
    result.potassium  = (buf[7] << 8) | buf[8];
  } else {
    Serial.println("[NPK] No response from sensor");
  }

  return result;
}
