# Sequence Diagram - Measurement

```mermaid
sequenceDiagram
    participant S as ESP32
    participant M as HiveMQ MQTT
    participant B as Node.js Backend
    participant DB as MongoDB
    participant F as React Frontend

    S->>S: Read temperature and humidity
    S->>M: Publish measurement (JSON)
    M->>B: Forward MQTT message
    B->>B: Validate measurement
    B->>DB: Save measurement
    DB-->>B: Confirm storage
    B-->>F: Send updated data
    F->>F: Update dashboard and charts