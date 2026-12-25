# Use Case Diagram

```mermaid
flowchart LR
    ADMIN(["ADMIN"])
    USER(["USER"])

    subgraph System["Smart Cold Chain Monitoring System"]
        UC1(("Manage Users"))
        UC2(("Manage Devices"))
        UC3(("Manage Lots"))
        UC4(("Configure Temperature Thresholds"))
        UC5(("View All Measurements"))
        UC6(("View Statistics"))
        UC7(("View Audit Logs"))
        UC8(("View Authorized Devices"))
        UC9(("View Measurement History"))
        UC10(("View Alerts"))
        UC11(("Send LED Commands"))
        UC12(("Manage Preferences"))
    end

    ADMIN --> UC1
    ADMIN --> UC2
    ADMIN --> UC3
    ADMIN --> UC4
    ADMIN --> UC5
    ADMIN --> UC6
    ADMIN --> UC7

    USER --> UC8
    USER --> UC9
    USER --> UC10
    USER --> UC11
    USER --> UC12