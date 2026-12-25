# Smart Cold Chain Monitoring

Smart Cold Chain Monitoring is a complete full-stack IoT project for **Sujet 06, Team A**. It monitors temperature and humidity, stores measurements in MongoDB Atlas, evaluates cold-chain batches, generates alerts, and allows authorized users to control an ESP32 LED remotely.

The project contains three connected applications:

1. **ESP32 firmware** — reads a real DHT11 sensor, publishes telemetry, receives LED commands, and reports online/offline status.
2. **Node.js backend** — connects to EMQX Cloud Serverless and MongoDB Atlas, exposes secured REST APIs, applies RBAC, and processes MQTT messages.
3. **React frontend** — provides login, dashboards, monitoring charts, alerts, audit logs, and remote LED control.

---

## System Architecture

```text
ESP32 Dev Module + DHT11
        |
        | MQTT over TLS, port 8883
        v
EMQX Cloud Serverless
        |
        | mqtts://broker-host:8883
        v
Node.js / Express Backend
        |
        +--> MongoDB Atlas
        |
        +--> REST API: http://localhost:5000/api
                  |
                  v
             React / Vite Frontend
```

### Data flow

1. The ESP32 reads temperature and humidity from DHT11.
2. It creates an ISO 8601 UTC timestamp using NTP.
3. It publishes telemetry JSON to the EMQX telemetry topic.
4. The backend receives the message, validates it, and saves it in MongoDB.
5. The backend compares values against the assigned batch limits.
6. It creates threshold alerts, updates cumulative out-of-range duration, and calculates the batch verdict.
7. A threshold alert automatically publishes an LED `ON` command.
8. The ESP32 receives the command, controls its LED, and sends an acknowledgement.
9. The backend updates the matching `Command` document from `pending` to `confirmed` or `failed`.
10. The React frontend polls the API and displays updated command status, measurements, alerts, and charts.

---

## Technologies

### ESP32 firmware

- ESP32 Arduino Core
- `WiFi.h`
- `WiFiClientSecure.h`
- `PubSubClient.h`
- `ArduinoJson.h`
- `DHT.h`
- DHT11 sensor
- NTP time synchronization
- MQTT over TLS

### Backend

- Node.js
- Express
- Mongoose / MongoDB Atlas
- JWT authentication
- bcrypt password hashing
- MQTT.js
- EMQX Cloud Serverless

### Frontend

- React 19
- Vite
- React Router
- Axios
- Tailwind CSS
- Recharts

---

## Repository Structure

```text
.
├── esp32/
│   ├── src/
│   │   └── main/
│   │       └── main.ino
│   ├── config/
│   │   ├── config.h
│   │   └── config.example.h
│   └── README.md
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── mqtt/
│   │   └── routes/
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── contexts/
│   │   ├── pages/
│   │   └── services/
│   ├── App.jsx
│   ├── package.json
│   └── vite.config.js
├── database/
│   ├── seed.js
│   ├── collections-et-index.md
│   └── documentation.md
├── documentation/
│   └── captures/
├── docs/
│   └── postman/
└── README.md
```

> `backend/.env` and `esp32/config/config.h` contain local credentials and are ignored by Git. Never commit real passwords or Wi-Fi credentials.

---

## MQTT Convention

This project uses **EMQX Cloud Serverless**, not HiveMQ.

| Purpose | Topic |
| --- | --- |
| ESP32 telemetry publish | `kit-esp32/06/A/team06A/telemetry` |
| Backend command publish / ESP32 command subscribe | `kit-esp32/06/A/team06A/commands` |
| ESP32 status publish / backend status subscribe | `kit-esp32/06/A/team06A/status` |
| ESP32 acknowledgement publish / backend acknowledgement subscribe | `kit-esp32/06/A/team06A/<deviceId>/ack` |

The backend derives its MQTT topics from `MQTT_TOPIC_PREFIX`.

### MQTT payloads

Telemetry:

```json
{
  "deviceId": "esp32-01",
  "timestamp": "2026-12-25T14:00:00.000Z",
  "temperature": 24.5,
  "humidity": 55.2,
  "source": "simulated"
}
```

LED command:

```json
{
  "command": "ON",
  "commandId": "mongodb-command-object-id"
}
```

Acknowledgement:

```json
{
  "deviceId": "esp32-01",
  "commandId": "mongodb-command-object-id",
  "action": "ON",
  "status": "confirmed"
}
```

Status:

```json
{
  "deviceId": "esp32-01",
  "status": "online"
}
```

The ESP32 MQTT Last Will and Testament publishes a retained `offline` status if the device disconnects unexpectedly.

---

## ESP32 Firmware

The firmware in `esp32/src/main/main.ino` supports two operating modes:

- Uses `WiFiClientSecure` with TLS port `8883`.
- **Real DHT11 mode:** `USE_SIMULATION false` reads real temperature and
  humidity values and publishes `"source": "real"`.
- **Simulation mode:** `USE_SIMULATION true` generates fallback temperature
  and humidity values and publishes `"source": "simulated"`.
- In real DHT11 mode, skips telemetry if either reading is `NaN`.
- Uses NTP to generate UTC ISO 8601 timestamps.
- Publishes telemetry every 10 seconds.
- Publishes the appropriate source value for the selected mode.
- Publishes online status and periodic heartbeat messages.
- Uses MQTT LWT to publish retained offline status.
- Subscribes to the command topic.
- Supports `ON`, `LED_ON`, `OFF`, and `LED_OFF`.
- Publishes command acknowledgements.
- Uses non-blocking Wi-Fi and MQTT reconnect timers.
- Includes startup stability fixes for weak USB power:
  - brownout detector disabled during startup
  - CPU frequency reduced to 80 MHz
  - Wi-Fi transmit power reduced to 8.5 dBm

### ESP32 configuration

Copy `esp32/config/config.example.h` to `esp32/config/config.h`, then fill in:

```cpp
#define WIFI_SSID "YOUR_WIFI_SSID"
#define WIFI_PASSWORD "YOUR_WIFI_PASSWORD"

#define MQTT_BROKER "YOUR_EMQX_BROKER_HOST"
#define MQTT_PORT 8883
#define MQTT_USERNAME "esp32_user"
#define MQTT_PASSWORD "YOUR_MQTT_PASSWORD_HERE"

#define MQTT_DEVICE_ID "esp32-01"
#define MQTT_TELEMETRY_TOPIC "kit-esp32/06/A/team06A/telemetry"
#define MQTT_COMMAND_TOPIC "kit-esp32/06/A/team06A/commands"

#define USE_SIMULATION true
#define DHT_PIN 4
#define DHT_TYPE DHT11
#define LED_PIN 2
#define TELEMETRY_INTERVAL_MS 10000
```

Set `USE_SIMULATION false` to use a working DHT11 sensor and publish
`"source": "real"`. Set `USE_SIMULATION true` to use Simulation Mode as a
fallback and publish `"source": "simulated"`. The current project uses
Simulation Mode because the DHT11 sensor is faulty.

---

## Backend

The backend connects to MongoDB Atlas, starts the Express API, and connects to EMQX.

### Main backend features

- JWT login and protected routes
- bcrypt password hashing
- ADMIN and USER authorization
- USER access limited to assigned devices and batches
- User, batch, and device CRUD
- AuditLog for login, CRUD, commands, role changes, and denied access
- MQTT telemetry processing
- MQTT status/LWT processing
- Threshold alert generation
- Automatic LED `ON` command on threshold alerts
- Command persistence and acknowledgement correlation
- 90-day measurement retention through a TTL index

### Backend environment variables

Copy `backend/.env.example` to `backend/.env`:

```env
MONGODB_URI=
PORT=5000

JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1d

ADMIN_NAME=
ADMIN_EMAIL=
ADMIN_PASSWORD=

MQTT_HOST=
MQTT_PORT=8883
MQTT_USERNAME=backend_user
MQTT_PASSWORD=
MQTT_TOPIC_PREFIX=kit-esp32/06/A/team06A
```

Important:

- `MQTT_USERNAME=backend_user` belongs to the Node.js backend.
- `esp32_user` belongs only to the ESP32.
- `JWT_SECRET` must be a long random value.
- `MONGODB_URI` must point to MongoDB Atlas.
- `MQTT_HOST` is the EMQX Cloud Serverless broker host.

### Backend installation

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

For production-style startup:

```bash
npm start
```

The API is available at:

```text
http://localhost:5000/api
```

### Create the first ADMIN

The first administrator must be created through `database/seed.js`.

```bash
cd database
node seed.js
```

The seed script reads `backend/.env`, uses `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`, and creates the ADMIN only if that email does not already exist.

---

## Frontend

The React frontend connects to:

```text
http://localhost:5000/api
```

It attaches the JWT stored in `sessionStorage` through the Axios Bearer interceptor.

### Frontend features

- Login page
- Protected routes
- ADMIN dashboard
- USER dashboard
- Users CRUD
- Batches CRUD
- Devices CRUD and assignments
- AuditLog view
- Assigned device/batch filtering for USER
- Temperature and humidity Recharts
- Date-range filtering
- Live monitoring polling every 10 seconds
- `real` / `simulated` source badge
- Alerts list
- Mark alerts as read
- Remote LED ON/OFF control
- Command status polling every 2 seconds
- Pending, confirmed, and failed command indicators
- Responsive desktop/mobile layout

### Frontend installation

```bash
cd frontend
npm install
npm run dev
```

Open the URL printed by Vite.

Production build:

```bash
npm run build
npm run preview
```

---

## REST API

| Area | Routes |
| --- | --- |
| Authentication | `POST /api/auth/login`, `GET /api/auth/me` |
| Users | `GET/POST /api/users`, `PUT/DELETE /api/users/:id` |
| Batches | `GET/POST /api/batches`, `GET/PUT/DELETE /api/batches/:id` |
| Devices | `GET/POST /api/devices`, `GET/PUT/DELETE /api/devices/:id` |
| Measurements | `GET /api/measurements`, `GET /api/measurements/device/:deviceId` |
| Alerts | `GET /api/alerts`, `PATCH /api/alerts/:id/read` |
| Commands | `GET/POST /api/commands` |
| AuditLog | `GET /api/auditlogs` |
| Health | `GET /api/health` |

All protected routes require:

```http
Authorization: Bearer <JWT>
```

---

## Batch and Verdict Logic

Each batch has configurable:

- Minimum and maximum temperature
- Minimum and maximum humidity
- Maximum tolerated out-of-range duration
- Cumulative out-of-range duration
- Status: `active` or `closed`
- Verdict: `conforme`, `non_conforme`, or `en_cours`

The backend:

- Calculates whether each measurement is inside or outside the batch limits.
- Adds elapsed time to `outOfRangeMinutes` for consecutive out-of-range measurements.
- Sets `non_conforme` when cumulative duration reaches the limit.
- Sets `conforme` for a closed batch below the limit.
- Sets `en_cours` for an active batch below the limit.
- Creates threshold alerts for high/low temperature and humidity.
- Creates a critical batch alert when the verdict becomes `non_conforme`.
- Automatically publishes an LED `ON` command for a new threshold alert.

---

## MongoDB Collections

The Mongoose models create these collections:

- `users`
- `batches`
- `devices`
- `measurements`
- `alerts`
- `commands`
- `auditlogs`

Important database behavior:

- References are used for users, batches, devices, alerts, commands, and audit logs.
- `Device.authorizedUsers` contains an array of user references.
- `Measurement.deviceId` is stored as a string for MQTT compatibility.
- `Measurement.timestamp` has a 90-day TTL index.
- Compound indexes support device/batch history queries.
- Command history is indexed by device and sender.
- Alert history is indexed by status and device.
- Audit logs are indexed by date, user, and action.

See:

- `database/collections-et-index.md`
- `database/documentation.md`

---

## Installation Summary

### 1. MongoDB and EMQX

1. Create a MongoDB Atlas cluster.
2. Create an EMQX Cloud Serverless deployment.
3. Create separate MQTT users:
   - `esp32_user` for the ESP32
   - `backend_user` for the Node.js backend
4. Configure the topics described above.

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Fill in MongoDB, JWT, ADMIN, and EMQX values in `backend/.env`.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

### 4. ESP32

1. Install the ESP32 Arduino Core.
2. Install:
   - PubSubClient
   - ArduinoJson
   - DHT sensor library
   - Adafruit Unified Sensor
3. Copy `config.example.h` to `config.h`.
4. Set Wi-Fi and MQTT credentials.
5. Keep `USE_SIMULATION true` for Simulation Mode, or set it to `false`
   when using a working DHT11 sensor.
6. Select **ESP32 Dev Module**.
7. Upload `esp32/src/main/main.ino`.
8. Open Serial Monitor at `115200` baud.

---

## Security Notes

- Backend routes use JWT middleware.
- ADMIN-only routes are protected with role authorization.
- USER data access is filtered by assigned devices.
- Passwords are bcrypt-hashed.
- JWT secrets and MQTT passwords are local configuration values.
- `backend/.env` and `esp32/config/config.h` are ignored by Git.
- The ESP32 uses `setInsecure()` for initial testing. For production, load the EMQX Root CA certificate and replace it with `setCACert(ROOT_CA_CERT)`.

---

## Troubleshooting

### ESP32 resets during Wi-Fi or MQTT startup

- Use a short, good USB data cable.
- Try another USB port or powered USB hub.
- Disconnect external wiring temporarily.
- Use a stable 5V supply if necessary.
- Confirm the Serial Monitor shows `=== BOOTING ESP32 ===`.

### DHT11 readings are `NaN`

- Confirm the DHT11 data pin is GPIO 4.
- Check VCC and GND wiring.
- Add a 10 kΩ pull-up resistor between data and 3.3 V.
- Wait for the sensor to initialize before reading.

### MQTT connection fails

- Verify the EMQX broker host and port `8883`.
- Verify the ESP32 uses `esp32_user`.
- Verify the backend uses `backend_user`.
- Verify the MQTT password.
- Verify the topic prefix.

### Frontend cannot connect

- Confirm the backend is running on port `5000`.
- Confirm `http://localhost:5000/api` is reachable.
- Confirm CORS is enabled in the backend.
- Confirm the JWT token is stored and valid.

---

## Project Status

The project implements the complete cold-chain workflow:

- Real DHT11 telemetry or Simulation Mode fallback
- EMQX Cloud Serverless MQTT transport
- MongoDB Atlas persistence
- JWT/RBAC security
- ADMIN and USER dashboards
- Batch range and verdict logic
- Alerts and automatic LED commands
- MQTT acknowledgement correlation
- Live frontend monitoring
- Responsive React interface

The project is ready for demonstration and submission after local credentials are filled in and the ESP32/EMQX/MongoDB connections are verified.

---

## Project Team (Binôme)

- **AMJOUT Mariame** (`mariameamajout-hash`)
- **EL BAKKALI Youssef** (`elbkyoussef`)

**Repository:** https://github.com/Amajout-mariame/smart-cold-chain-monitoring
