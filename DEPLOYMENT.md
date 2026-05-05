# AgriSense Cloud Deployment

This setup removes the local laptop from the final live-data flow.

```text
Arduino/ESP32 + sensors
  -> HTTPS POST to deployed Django backend
  -> SQLite database on backend host
  -> Vercel React PWA reads deployed backend
  -> phone/laptop browser shows live data
```

## 1. Push to GitHub

```bash
cd /Users/wasim/Documents/AgriSense
git init
git add .
git commit -m "Deploy AgriSense cloud app"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/AgriSense.git
git push -u origin main
```

The `.gitignore` keeps local-only files out of GitHub, including `node_modules`,
`frontend/build`, `arduino+backend/venv`, and `arduino+backend/db.sqlite3`.

## 2. Deploy the Django Backend

Deploy the `arduino+backend` folder to a Python/Django host such as
PythonAnywhere. Keep SQLite on the backend host for the simplest teacher-demo
setup.

Set these environment variables on the backend host:

```text
DJANGO_SECRET_KEY=replace-with-a-long-random-secret
DJANGO_DEBUG=False
DJANGO_ALLOWED_HOSTS=your-backend-domain.com
DJANGO_CORS_ALLOWED_ORIGINS=https://your-vercel-app.vercel.app
SQLITE_PATH=/absolute/path/to/db.sqlite3
```

Then run:

```bash
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
```

Your backend API must be reachable at:

```text
https://your-backend-domain.com/api/auth/signup/
https://your-backend-domain.com/api/sensors/readings/
https://your-backend-domain.com/api/sensors/latest/
```

## 3. Deploy the React Frontend on Vercel

In Vercel, import the GitHub repo.

Use these project settings:

```text
Root Directory: frontend
Framework Preset: Create React App
Build Command: npm run build
Output Directory: build
```

Add this Vercel environment variable:

```text
REACT_APP_API_BASE=https://your-backend-domain.com/api
```

Redeploy after adding or changing environment variables.

## 4. Connect the WiFi Sensor Board

Use `arduino+backend/water_irrigation_monitor_esp32_wifi.ino` for a direct
WiFi flow. Update:

```cpp
const char* WIFI_SSID = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";
const char* SERVER_URL = "https://your-backend-domain.com/api/sensors/readings/";
const char* API_TOKEN = "YOUR_DJANGO_TOKEN";
```

The board sends this JSON shape:

```json
{
  "water_ph": 7.12,
  "tds": 184.5,
  "water_level_percent": 72,
  "water_safe": true,
  "moisture": 341,
  "pump_state": true,
  "source": "esp32_wifi"
}
```

Once the board receives `201` from the backend, the Vercel webapp will show the
latest reading automatically.

## 5. Teacher Demo Flow

1. Open the deployed Vercel URL on laptop and phone.
2. Sign up or sign in.
3. Show that the app is installable from the browser menu.
4. Power the ESP32/WiFi sensor board.
5. Open Serial Monitor and show HTTP `201` responses.
6. Return to the dashboard and show pH, TDS, water level, moisture, and pump
   state updating from the deployed backend.

No local Django server, local React server, or serial bridge is needed in this
final cloud setup.
