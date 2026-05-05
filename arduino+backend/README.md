# AgriSense — Setup Guide

## Project structure

```
agrisense/
├── arduino/
│   ├── soil_monitor_esp32.ino   ← Use this if you have ESP32/ESP8266
│   ├── soil_monitor_uno.ino     ← Use this if you have Arduino Uno/Mega
│   ├── water_irrigation_monitor_uno.ino ← Combined pH/TDS/level/moisture sketch
│   ├── water_irrigation_monitor_esp32_wifi.ino ← Direct WiFi cloud upload
│   └── serial_bridge.py         ← Run on PC if using Uno/Mega
└── backend/
    ├── manage.py
    ├── requirements.txt
    ├── agrisense_project/
    │   ├── settings.py
    │   ├── urls.py
    │   └── wsgi.py
    └── soil/
        ├── models.py
        ├── serializers.py
        ├── views.py
        ├── urls.py
        └── admin.py
```

---

## Step 1 — Django backend

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# Mac/Linux
source venv/bin/activate

pip install -r requirements.txt

python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser   # follow prompts — you need a username + password

python manage.py runserver 0.0.0.0:8000
```

Django is now running at http://127.0.0.1:8000


## Step 2 — Get your API token

After starting Django, get your auth token:

```bash
curl -X POST http://127.0.0.1:8000/api/auth/login/ \
     -H "Content-Type: application/json" \
     -d '{"username": "YOUR_USERNAME", "password": "YOUR_PASSWORD"}'
```

Response:
```json
{"token": "abc123def456..."}
```

Copy this token. You will paste it into the Arduino code and/or serial_bridge.py.

You can also create a new account from the React app sign-up screen. That creates
a real Django user and stores the returned token in the browser.


## Step 3a — If using ESP32 (WiFi)

For the no-local setup, use `water_irrigation_monitor_esp32_wifi.ino`.
It posts directly to:

```text
https://your-backend-domain.com/api/sensors/readings/
```

Edit these values:

```cpp
const char* WIFI_SSID = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";
const char* SERVER_URL = "https://your-backend-domain.com/api/sensors/readings/";
const char* API_TOKEN = "YOUR_DJANGO_TOKEN";
```

This removes the need for `serial_bridge.py` and a local laptop server.

For the older soil-only ESP32 demo:

Open `arduino/soil_monitor_esp32.ino` in Arduino IDE.

Edit these 4 lines at the top:
```cpp
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";
const char* SERVER_URL    = "http://192.168.1.XXX:8000/api/sensors/readings/";
const char* API_TOKEN     = "abc123def456...";   // token from Step 2
```

Replace 192.168.1.XXX with your PC's local IP address.
  - Windows: run `ipconfig` → look for IPv4 Address
  - Mac/Linux: run `ifconfig` → look for inet address

Install these libraries via Arduino IDE Library Manager:
  - ArduinoJson
  - OneWire
  - DallasTemperature
  - DHT sensor library (by Adafruit)
  - BH1750 (by claws)

Select board: Tools → Board → ESP32 Arduino → ESP32 Dev Module
Upload the sketch.

Open Serial Monitor at 115200 baud. You should see:
```
[WiFi] Connected. IP: 192.168.1.42
[SENSOR] Moisture:412 Temp:24.3 pH:6.80 ...
[HTTP] Data sent OK (201 Created)
```


## Step 3b — If using Arduino Uno/Mega (no WiFi)

For the water pH + TDS + water level + soil moisture setup, open
`water_irrigation_monitor_uno.ino` in Arduino IDE.

Important wiring note: the original two sketches both used A0. In the combined
sketch, moisture is moved to A3 so A0 can stay dedicated to water pH.

Install these libraries:
  - LiquidCrystal_I2C

Select board: Tools → Board → Arduino Uno (or Mega)
Upload the sketch.

The sketch prints JSON lines like:
```json
{"water_ph":7.12,"tds":184.5,"water_level_percent":72,"water_safe":true,"moisture":341,"pump_state":true,"source":"uno_combined"}
```

If you prefer to keep separate sketches, `serial_bridge.py` also accepts these
plain Serial Monitor formats:
```text
pH: 7.12  TDS: 184.50  Level%: 72  Safe: 1
Moisture: 341 Pump: ON
```

The pump line should include `Pump: ON` or `Pump: OFF` so the web app can show
the relay state.

For the older soil-only demo, open `soil_monitor_uno.ino` in Arduino IDE.

Install these libraries:
  - ArduinoJson
  - OneWire
  - DallasTemperature
  - DHT sensor library (by Adafruit)

Select board: Tools → Board → Arduino Uno (or Mega)
Upload the sketch.

Then run the Python bridge on your PC (keep it running):
```bash
pip install pyserial requests

# Edit serial_bridge.py:
#   SERIAL_PORT = "COM3"   (check Device Manager on Windows, or /dev/ttyUSB0 on Linux)
#   API_TOKEN   = "abc123def456..."

python serial_bridge.py
```

You should see:
```
[Serial] Connected on COM3 at 9600 baud
[Bridge] Received: {'water_ph': 7.12, 'tds': 184.5, 'water_level_percent': 72, 'water_safe': True, 'moisture': 341, 'pump_state': True, ...}
[Bridge] Sent OK → 201 Created
```


## Step 4 — Verify data is arriving

Open Django admin at http://127.0.0.1:8000/admin/
Log in with your superuser credentials.
Click "Sensor Readings" — you should see rows appearing every 1-2 seconds.

Or test via curl:
```bash
curl http://127.0.0.1:8000/api/sensors/latest/ \
     -H "Authorization: Token abc123def456..."
```


## API Endpoints reference

| Method | Endpoint                    | Description                         |
|--------|-----------------------------|-------------------------------------|
| POST   | /api/auth/signup/           | Create user and return auth token   |
| POST   | /api/auth/login/            | Sign in and return auth token       |
| GET    | /api/auth/me/               | Validate current auth token         |
| POST   | /api/sensors/readings/      | Arduino/bridge posts live data here |
| GET    | /api/sensors/latest/        | Get latest merged live reading      |
| GET    | /api/sensors/readings/?limit=100 | Get recent live sensor history |
| POST   | /api/soil/readings/         | Legacy soil endpoint                |
| GET    | /api/soil/latest/           | Legacy latest soil reading          |


## Example JSON payload from Arduino

```json
{
  "water_ph": 7.12,
  "tds": 184.5,
  "water_level_percent": 72,
  "water_safe": true,
  "moisture": 341,
  "pump_state": true,
  "source": "uno_combined"
}
```
