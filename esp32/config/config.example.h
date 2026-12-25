#pragma once


#define WIFI_SSID "YOUR_WIFI_SSID"
#define WIFI_PASSWORD "YOUR_WIFI_PASSWORD"

#define MQTT_BROKER "a8de9057.aka.eu-central-1.emqxsl.com"
#define MQTT_PORT 8883
#define MQTT_USERNAME "esp32_user"
#define MQTT_PASSWORD "YOUR_MQTT_PASSWORD_HERE"

#define MQTT_DEVICE_ID "esp32-01"
#define MQTT_TELEMETRY_TOPIC "kit-esp32/06/A/team06A/telemetry"
#define MQTT_COMMAND_TOPIC "kit-esp32/06/A/team06A/commands"

#define USE_SIMULATION true

#define DHT_PIN 4
#define DHT_TYPE DHT22
#define LED_PIN 2
#define TELEMETRY_INTERVAL_MS 10000
