#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <DHT.h>
#include <time.h>
#include <sys/time.h>
#include "soc/soc.h"
#include "soc/rtc_cntl_reg.h"

#include "../../config/config.h"

#define MQTT_STATUS_TOPIC "kit-esp32/06/A/team06A/status"
#define WIFI_RETRY_INTERVAL_MS 15000
#define MQTT_RETRY_INTERVAL_MS 5000
#define STATUS_HEARTBEAT_INTERVAL_MS 30000
#define MQTT_SOCKET_TIMEOUT_SECONDS 3
#define TLS_HANDSHAKE_TIMEOUT_MS 3000

WiFiClientSecure espClient;
PubSubClient mqttClient(espClient);
DHT dht(DHT_PIN, DHT_TYPE);

unsigned long lastTelemetryPublish = 0;
unsigned long lastStatusHeartbeat = 0;
unsigned long lastWifiAttempt = 0;
unsigned long lastMqttAttempt = 0;
bool wifiAttempted = false;
bool mqttAttempted = false;

void publishCommandAck(const char* commandId, const char* action, const char* status);

void startNtpSync() {
  configTime(0, 0, "pool.ntp.org", "time.nist.gov");
}

bool getUtcIsoTimestamp(char* output, size_t outputSize) {
  struct timeval tv;
  if (gettimeofday(&tv, nullptr) != 0 || tv.tv_sec < 1700000000) {
    return false;
  }

  struct tm timeInfo;
  if (!gmtime_r(&tv.tv_sec, &timeInfo)) {
    return false;
  }

  char seconds[25];
  strftime(seconds, sizeof(seconds), "%Y-%m-%dT%H:%M:%S", &timeInfo);
  snprintf(output, outputSize, "%s.%03ldZ", seconds, (long)(tv.tv_usec / 1000));
  return true;
}

void handleCommand(char* payload, unsigned int length) {
  JsonDocument doc;
  DeserializationError error = deserializeJson(doc, (const char*)payload, length);

  const char* command = nullptr;
  const char* commandId = nullptr;

  if (!error) {
    command = doc["command"].as<const char*>();
    if (!command) command = doc["action"].as<const char*>();
    commandId = doc["commandId"].as<const char*>();
    if (!commandId) commandId = doc["_id"].as<const char*>();
    if (!commandId) commandId = doc["id"].as<const char*>();
  } else {
    command = payload;
  }

  if (!command) {
    Serial.println("Invalid command payload");
    return;
  }

  String normalized = String(command);
  normalized.trim();
  normalized.toUpperCase();

  if (normalized == "ON" || normalized == "LED_ON") {
    digitalWrite(LED_PIN, HIGH);
    publishCommandAck(commandId, "ON", "confirmed");
  } else if (normalized == "OFF" || normalized == "LED_OFF") {
    digitalWrite(LED_PIN, LOW);
    publishCommandAck(commandId, "OFF", "confirmed");
  } else {
    Serial.printf("Unsupported command: %s\n", command);
    publishCommandAck(commandId, command, "failed");
  }
}

void mqttCallback(char* topic, byte* payload, unsigned int length) {
  if (String(topic) != MQTT_COMMAND_TOPIC) {
    return;
  }

  char* message = new char[length + 1];
  if (!message) {
    Serial.println("Unable to allocate command buffer");
    return;
  }

  memcpy(message, payload, length);
  message[length] = '\0';
  handleCommand(message, length);
  delete[] message;
}

void publishCommandAck(const char* commandId, const char* action, const char* status) {
  if (!mqttClient.connected()) {
    return;
  }

  JsonDocument doc;
  doc["deviceId"] = MQTT_DEVICE_ID;
  if (commandId && commandId[0] != '\0') {
    doc["commandId"] = commandId;
  }
  doc["action"] = action;
  doc["status"] = status;

  char topic[96];
  snprintf(topic, sizeof(topic), "kit-esp32/06/A/team06A/%s/ack", MQTT_DEVICE_ID);

  String payload;
  serializeJson(doc, payload);
  mqttClient.publish(topic, payload.c_str());
}

void startWifiConnection() {
  if (WiFi.status() == WL_CONNECTED) {
    return;
  }

  const unsigned long now = millis();
  if (wifiAttempted && now - lastWifiAttempt < WIFI_RETRY_INTERVAL_MS) {
    return;
  }

  wifiAttempted = true;
  lastWifiAttempt = millis();
  WiFi.persistent(false);
  WiFi.setAutoReconnect(true);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.printf("Connecting to Wi-Fi: %s (status %d)\n", WIFI_SSID, WiFi.status());
}

void publishStatus(const char* status) {
  if (!mqttClient.connected()) {
    return;
  }

  JsonDocument doc;
  doc["deviceId"] = MQTT_DEVICE_ID;
  doc["status"] = status;

  String payload;
  serializeJson(doc, payload);

  if (mqttClient.publish(MQTT_STATUS_TOPIC, payload.c_str(), true)) {
    Serial.printf("Status published: %s\n", payload.c_str());
  } else {
    Serial.println("Status publish failed");
  }
}

void startMqttConnection() {
  if (mqttClient.connected()) {
    return;
  }

  const unsigned long now = millis();
  if (mqttAttempted && now - lastMqttAttempt < MQTT_RETRY_INTERVAL_MS) {
    return;
  }

  mqttAttempted = true;
  lastMqttAttempt = now;
  Serial.printf("Connecting to MQTT broker: %s\n", MQTT_BROKER);

  char offlinePayload[96];
  snprintf(offlinePayload, sizeof(offlinePayload),
           "{\"deviceId\":\"%s\",\"status\":\"offline\"}", MQTT_DEVICE_ID);

  espClient.setTimeout(MQTT_SOCKET_TIMEOUT_SECONDS);
  espClient.setHandshakeTimeout(TLS_HANDSHAKE_TIMEOUT_MS);
  mqttClient.setSocketTimeout(MQTT_SOCKET_TIMEOUT_SECONDS);

  if (mqttClient.connect(MQTT_DEVICE_ID, MQTT_USERNAME, MQTT_PASSWORD,
                         MQTT_STATUS_TOPIC, 1, true, offlinePayload)) {
    Serial.println("MQTT connected");
    mqttClient.subscribe(MQTT_COMMAND_TOPIC);
    Serial.printf("Subscribed to: %s\n", MQTT_COMMAND_TOPIC);
    publishStatus("online");
    lastStatusHeartbeat = millis();
  } else {
    Serial.printf("MQTT connection failed, rc=%d\n", mqttClient.state());
  }
}

void publishTelemetry() {
  if (!mqttClient.connected()) {
    return;
  }

  float temperature = dht.readTemperature();
  float humidity = dht.readHumidity();

  if (isnan(temperature) || isnan(humidity)) {
    Serial.println("DHT11 read failed; telemetry not published");
    return;
  }

  char timestamp[30];
  if (!getUtcIsoTimestamp(timestamp, sizeof(timestamp))) {
    Serial.println("NTP time unavailable; telemetry not published");
    return;
  }

  JsonDocument doc;
  doc["deviceId"] = MQTT_DEVICE_ID;
  doc["timestamp"] = timestamp;
  doc["temperature"] = temperature;
  doc["humidity"] = humidity;
  doc["source"] = "real";

  String payload;
  serializeJson(doc, payload);

  if (mqttClient.publish(MQTT_TELEMETRY_TOPIC, payload.c_str())) {
    Serial.printf("Telemetry published: %s\n", payload.c_str());
  } else {
    Serial.println("Telemetry publish failed");
  }
}

void setup() {
  // Disable the ESP32 brownout detector to prevent repeated boot resets when
  // the USB supply is weak or drops during Wi-Fi/TLS startup.
  WRITE_PERI_REG(RTC_CNTL_BROWN_OUT_REG, 0);

  setCpuFrequencyMhz(80);
  Serial.begin(115200);
  Serial.println("\n=== BOOTING ESP32 ===");

  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);
  Serial.println("1. LED initialized");

  dht.begin();
  Serial.println("DHT11 initialized");

  WiFi.mode(WIFI_STA);
  WiFi.persistent(false);
  WiFi.setAutoReconnect(true);
  WiFi.setTxPower(WIFI_POWER_8_5dBm);
  Serial.println("2. WiFi mode set");

  startWifiConnection();
  Serial.println("3. WiFi begin called");

  espClient.setInsecure();
  espClient.setTimeout(MQTT_SOCKET_TIMEOUT_SECONDS);
  espClient.setHandshakeTimeout(TLS_HANDSHAKE_TIMEOUT_MS);
  mqttClient.setServer(MQTT_BROKER, MQTT_PORT);
  mqttClient.setCallback(mqttCallback);
  mqttClient.setBufferSize(512);
  mqttClient.setSocketTimeout(MQTT_SOCKET_TIMEOUT_SECONDS);
  Serial.println("4. MQTT configured");

  startNtpSync();
  Serial.println("5. Setup DONE!");
}

void loop() {
  startWifiConnection();

  if (WiFi.status() == WL_CONNECTED) {
    startMqttConnection();
  }

  if (mqttClient.connected()) {
    mqttClient.loop();

    if (millis() - lastStatusHeartbeat >= STATUS_HEARTBEAT_INTERVAL_MS) {
      lastStatusHeartbeat = millis();
      publishStatus("online");
    }
  }

  if (millis() - lastTelemetryPublish >= TELEMETRY_INTERVAL_MS) {
    lastTelemetryPublish = millis();
    publishTelemetry();
  }
}