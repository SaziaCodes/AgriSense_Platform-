"""
AgriSense — Serial Bridge
Reads JSON lines from Arduino over USB Serial and forwards them to Django.
Also accepts the simple Serial Monitor text formats used by the water and
irrigation sketches:
    pH: 7.12  TDS: 180.50  Level%: 72  Safe: 1
    Moisture: 341 Pump: ON

Usage:
    pip install pyserial requests
    python serial_bridge.py

Configure SERIAL_PORT and DJANGO_URL below.
"""

import serial
import requests
import json
import re
import time
import sys

# -------------------------------------------------------
# CONFIG — edit these
# -------------------------------------------------------
SERIAL_PORT  = "COM3"           # Windows: COM3 / COM4 etc.
                                # Linux/Mac: /dev/ttyUSB0 or /dev/ttyACM0
BAUD_RATE    = 9600
DJANGO_URL   = "http://127.0.0.1:8000/api/sensors/readings/"
API_TOKEN    = "YOUR_API_TOKEN_HERE"   # get this after logging into Django
RETRY_DELAY  = 3                # seconds between reconnect attempts
# -------------------------------------------------------

HEADERS = {
    "Content-Type":  "application/json",
    "Authorization": f"Token {API_TOKEN}",
}

WATER_RE = re.compile(
    r"pH:\s*(?P<ph>-?\d+(?:\.\d+)?)\s+"
    r"TDS:\s*(?P<tds>-?\d+(?:\.\d+)?)\s+"
    r"Level%:\s*(?P<level>-?\d+)\s+"
    r"Safe:\s*(?P<safe>true|false|1|0|on|off)",
    re.IGNORECASE,
)

MOISTURE_RE = re.compile(
    r"Moisture:\s*(?P<moisture>-?\d+)"
    r"(?:\s+Pump:\s*(?P<pump>true|false|1|0|on|off))?",
    re.IGNORECASE,
)


def parse_bool(value):
    if value is None:
        return None
    return str(value).strip().lower() in {"true", "1", "on", "yes"}


def normalize_payload(data):
    """
    Keep only the fields accepted by /api/sensors/readings/.
    This lets older sketches send extra keys without breaking the bridge.
    """
    aliases = {
        "waterPH": "water_ph",
        "water_pH": "water_ph",
        "pH": "water_ph",
        "pHValue": "water_ph",
        "tdsValue": "tds",
        "levelPercent": "water_level_percent",
        "level": "water_level_percent",
        "safe": "water_safe",
        "waterSafe": "water_safe",
        "pump": "pump_state",
        "pumpState": "pump_state",
    }
    allowed = {
        "water_ph",
        "tds",
        "water_level_percent",
        "water_safe",
        "moisture",
        "pump_state",
        "source",
    }
    normalized = {"source": data.get("source", "serial_bridge")}

    for key, value in data.items():
        target = aliases.get(key, key)
        if target not in allowed:
            continue
        if target in {"water_safe", "pump_state"}:
            normalized[target] = parse_bool(value)
        else:
            normalized[target] = value

    return normalized


def parse_line(line):
    try:
        parsed = json.loads(line)
        if isinstance(parsed, dict):
            return normalize_payload(parsed)
    except json.JSONDecodeError:
        pass

    water = WATER_RE.search(line)
    if water:
        return {
            "water_ph": float(water.group("ph")),
            "tds": float(water.group("tds")),
            "water_level_percent": int(water.group("level")),
            "water_safe": parse_bool(water.group("safe")),
            "source": "serial_bridge",
        }

    moisture = MOISTURE_RE.search(line)
    if moisture:
        payload = {
            "moisture": int(moisture.group("moisture")),
            "source": "serial_bridge",
        }
        if moisture.group("pump") is not None:
            payload["pump_state"] = parse_bool(moisture.group("pump"))
        return payload

    return None


def open_serial():
    while True:
        try:
            ser = serial.Serial(SERIAL_PORT, BAUD_RATE, timeout=3)
            print(f"[Serial] Connected on {SERIAL_PORT} at {BAUD_RATE} baud")
            return ser
        except serial.SerialException as e:
            print(f"[Serial] Cannot open port: {e} — retrying in {RETRY_DELAY}s")
            time.sleep(RETRY_DELAY)

def main():
    ser = open_serial()

    while True:
        try:
            raw = ser.readline()
            if not raw:
                continue

            line = raw.decode("utf-8", errors="ignore").strip()
            if not line:
                continue

            data = parse_line(line)
            if not data:
                print(f"[Bridge] Unrecognized serial line (skipping): {line}")
                continue

            print(f"[Bridge] Received: {data}")

            # Forward to Django
            try:
                resp = requests.post(DJANGO_URL, json=data, headers=HEADERS, timeout=5)
                if resp.status_code == 201:
                    print(f"[Bridge] Sent OK → 201 Created")
                else:
                    print(f"[Bridge] Django returned {resp.status_code}: {resp.text}")
            except requests.exceptions.ConnectionError:
                print("[Bridge] Django not reachable — is the server running?")
            except requests.exceptions.Timeout:
                print("[Bridge] Django request timed out")

        except serial.SerialException:
            print("[Serial] Port lost — reconnecting...")
            ser.close()
            time.sleep(RETRY_DELAY)
            ser = open_serial()

        except KeyboardInterrupt:
            print("\n[Bridge] Stopped by user.")
            ser.close()
            sys.exit(0)

if __name__ == "__main__":
    main()
