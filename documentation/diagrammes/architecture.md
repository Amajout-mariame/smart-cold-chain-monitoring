
# Architecture Diagram

```mermaid
flowchart TD
    A["ESP32<br/>Sensors + LED"]
    B["MQTT Broker<br/>HiveMQ Cloud"]
    C["Backend<br/>Node.js + Express"]
    D[("MongoDB")]
    E["Frontend<br/>React"]

    A <-->|"MQTT"| B
    B <-->|"MQTT"| C
    C <-->|"Read / Write"| D
    E <-->|"REST API"| C
```

