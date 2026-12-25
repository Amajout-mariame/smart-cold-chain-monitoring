# ESP32 - Smart Cold Chain Monitoring

This sketch publishes DHT11 telemetry to EMQX Cloud Serverless and listens for
remote LED commands.

## Hardware wiring

- ESP32 Dev Module
- DHT11 sensor
- LED (or the ESP32 onboard LED)

| ESP32 pin | Component |
| --- | --- |
| GPIO 4 | DHT11 data pin |
| 3.3 V | DHT11 VCC |
| GND | DHT11 GND |
| GPIO 2 | LED anode through a 220-330 ohm resistor |
| GND | LED cathode |

The LED pin is configurable in `config/config.h`. GPIO 2 is commonly the
onboard LED on ESP32 DevKit boards, but some boards use another pin.

## Arduino libraries

Install these libraries with the Arduino Library Manager:

- `PubSubClient` by Nick O'Leary
- `ArduinoJson` by Benoit Blanchon
- `DHT sensor library` by Adafruit
- `Adafruit Unified Sensor`

The `WiFi`, `WiFiClientSecure`, and `time` APIs are supplied by the ESP32
Arduino core.

## Arduino IDE setup

1. Install the ESP32 Arduino core using the Boards Manager.
2. Install the libraries listed above.
3. Open `esp32/src/main/main.ino`.
4. Copy `esp32/config/config.example.h` to `esp32/config/config.h`.
5. Replace the Wi-Fi placeholders in `config.h`.
6. Replace `YOUR_MQTT_PASSWORD_HERE` with the EMQX `esp32_user` password.
7. Select an ESP32 board and the correct serial port.
8. Compile and upload the sketch.

`config.h` is ignored by Git. Never commit real Wi-Fi or MQTT credentials.

## Configuration

The supplied configuration uses:

- Broker: `YOUR_EMQX_BROKER_HOST`
- Port: `8883`
- Username: `esp32_user`
- Device ID: `esp32-01`
- Telemetry topic: `kit-esp32/06/A/team06A/telemetry`
- Command topic: `kit-esp32/06/A/team06A/commands`

Because our DHT11 sensor is faulty, Simulation Mode is enabled by default:
`USE_SIMULATION = true`. It generates values around 2-10 C and 30-70%
humidity with `"source": "simulated"`. Set `USE_SIMULATION = false` to read a
physical DHT11 sensor and publish `"source": "real"` instead.

The sketch publishes telemetry every 10 seconds. It uses NTP to produce UTC
ISO 8601 timestamps.

## Command payload

Publish JSON to the command topic, for example:

```json
{"command":"ON","commandId":"optional-command-id"}
```

Use `"OFF"` to turn the LED off. The sketch also accepts an `"action"` field.
It publishes an acknowledgement to:

`kit-esp32/06/A/team06A/esp32-01/ack`

The acknowledgement contains `deviceId`, `commandId`, `action`, and `status`.

## TLS

The sketch uses `WiFiClientSecure::setInsecure()` for easy initial testing.
For production, download the EMQX Cloud Root CA certificate and define it as
`ROOT_CA_CERT`, then replace `setInsecure()` with:

```cpp
espClient.setCACert(ROOT_CA_CERT);
```
