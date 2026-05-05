// ============================================================
//  AgriSense — Water Quality + Irrigation Monitor (Arduino Uno/Mega)
//  Sends one JSON line per reading over Serial USB to serial_bridge.py.
//
//  Pins:
//    Water pH       -> A0
//    Water level    -> A1
//    TDS            -> A2
//    Soil moisture  -> A3  (moved from A0 to avoid pH conflict)
//    Relay          -> D8  (active-low relay module)
//    LED            -> D13
//    LCD I2C        -> 0x27, 16x2
// ============================================================

#include <LiquidCrystal_I2C.h>

LiquidCrystal_I2C lcd(0x27, 16, 2);

const int pHPin = A0;
const int levelPin = A1;
const int tdsPin = A2;
const int moisturePin = A3;
const int relayPin = 8;
const int ledPin = 13;

const int NUM_SAMPLES = 8;
int moistureSamples[NUM_SAMPLES];
int sampleIndex = 0;

const int dryThreshold = 350;
const int wetThreshold = 520;
const unsigned long MAX_WATER_TIME = 30UL * 1000UL;
const unsigned long READ_INTERVAL = 1000;

float calibration_value = 28.33;
unsigned long pumpStartTime = 0;
unsigned long lastReadTime = 0;
bool pumpState = false;

void setup() {
  Serial.begin(9600);
  lcd.init();
  lcd.backlight();

  pinMode(relayPin, OUTPUT);
  pinMode(ledPin, OUTPUT);
  digitalWrite(relayPin, HIGH);
  digitalWrite(ledPin, LOW);

  for (int i = 0; i < NUM_SAMPLES; i++) {
    moistureSamples[i] = analogRead(moisturePin);
  }

  delay(200);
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

void loop() {
  unsigned long now = millis();
  if (now - lastReadTime < READ_INTERVAL) return;
  lastReadTime = now;

  int phRaw = analogRead(pHPin);
  float voltage = phRaw * (5.0 / 1023.0);
  float pHValue = -5.70 * voltage + calibration_value;

  int levelRaw = analogRead(levelPin);
  int levelPercent;
  if (levelRaw <= 630) levelPercent = 0;
  else if (levelRaw >= 730) levelPercent = 100;
  else levelPercent = map(levelRaw, 630, 730, 0, 100);
  levelPercent = constrain(levelPercent, 0, 100);

  int tdsRaw = analogRead(tdsPin);
  float tdsVoltage = tdsRaw * (5.0 / 1023.0);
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

  if (waterSafe) {
    lcd.setCursor(0, 0);
    lcd.print("Water: SAFE   ");
    lcd.setCursor(0, 1);
    lcd.print("pH:");
    lcd.print(pHValue, 1);
    lcd.print(" T:");
    lcd.print((int)tdsValue);
    lcd.print("     ");
  } else {
    lcd.setCursor(0, 0);
    lcd.print("!! WATER BAD !!");
    lcd.setCursor(0, 1);
    lcd.print("Check Source  ");
  }

  Serial.print("{\"water_ph\":");
  Serial.print(pHValue, 2);
  Serial.print(",\"tds\":");
  Serial.print(tdsValue, 1);
  Serial.print(",\"water_level_percent\":");
  Serial.print(levelPercent);
  Serial.print(",\"water_safe\":");
  Serial.print(waterSafe ? "true" : "false");
  Serial.print(",\"moisture\":");
  Serial.print(moisture);
  Serial.print(",\"pump_state\":");
  Serial.print(pumpState ? "true" : "false");
  Serial.print(",\"source\":\"uno_combined\"}");
  Serial.println();
}
