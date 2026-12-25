# Sequence Diagram - Remote Command

```mermaid
sequenceDiagram
    actor U as User
    participant F as React Frontend
    participant B as Node.js Backend
    participant M as HiveMQ MQTT
    participant S as ESP32

    U->>F: Click LED ON/OFF
    F->>B: Send command (REST API)
    B->>B: Verify JWT and permissions
    B->>M: Publish MQTT command
    M->>S: Forward command
    S->>S: Change LED state
    S-->>M: Publish command status
    M-->>B: Receive status
    B-->>F: Return command result
    F-->>U: Display updated LED status