# Architecture

## Overview

```mermaid
flowchart LR
  subgraph Vehicle
    CAM[Camera AI<br/>edge/vision]
    ESP[Side sensors<br/>edge/proximity-sensor]
    APP[Driver app<br/>apps/mobile]
  end
  SIM[Simulator<br/>edge/simulator]
  MQTT[(MQTT broker)]
  API[Backend<br/>apps/api]
  DB[(PostgreSQL + PostGIS)]
  REDIS[(Redis)]
  WEB[Dashboard<br/>apps/dashboard]

  CAM -- warnings --> MQTT
  ESP -- warnings --> MQTT
  SIM -- all device data --> MQTT
  MQTT --> API
  APP -- REST --> API
  API -- WebSocket --> APP
  API --- DB
  API --- REDIS
  API -- GraphQL + WebSocket --> WEB
  CAM -- video --> WEB
  CAM -- video --> APP
```

Each protocol has one job:

| Protocol  | Used for                                                           |
| --------- | ------------------------------------------------------------------ |
| MQTT      | Devices to backend. Small messages that cope with a bad connection |
| REST      | Commands: sign in, send a position, report or update an incident   |
| GraphQL   | The dashboard loads everything it needs in one request             |
| WebSocket | Backend to screens, live                                           |

## What happens in an accident

```mermaid
sequenceDiagram
  participant V as Crashed vehicle
  participant I as incidents
  participant A as alerts
  participant N as notifications
  participant R as realtime
  participant D as Drivers within 1 km
  participant O as Control room

  V->>V: Impact detector decides: crash
  V->>I: Incident with its own ID
  I->>I: Store it once
  I-->>R: event: incident reported
  R->>O: Incident on the map
  I-->>A: event: incident reported
  A->>A: PostGIS: who is within 1 km?
  A-->>R: event: alert raised
  R->>D: Alert on the screen
  A-->>N: event: alert raised
  N->>D: Push notification (log in this version)
```

A vehicle that enters the area later is found too: `alerts` also checks every new
position against the open incidents.

## Decisions

**Safety decisions are made in the vehicle.** The camera, the side sensors and the
crash detector decide locally, and the buzzer of the side sensors needs no network. The
driver app gets its warnings through the backend in this version, so it says so when the
connection is lost. In a real product, the app would connect to the sensors directly.

**Old warnings are not shown to the driver.** A warning that arrives more than 5 seconds
late goes only to the control room. The clocks of the devices must therefore be right:
the ESP32 sets its clock from the internet, and the backend logs every late warning.

**One definition for every message.** The schemas in `packages/contracts` validate
input, give the TypeScript types, and create the API documentation. They cannot
disagree with each other.

**Backend modules do not call each other to react.** `incidents` announces what
happened, and `alerts`, `notifications` and `realtime` listen. A new reaction, such
as calling an ambulance, needs no change in `incidents`.

**Repeated messages are harmless.** Devices create the incident ID, and the database
keeps one row per ID. The primary key of `incident_alerts` makes sure a vehicle is
alerted once per incident.

**A lost connection does not lose an alert.** When a driver's phone connects, it first
gets all alerts that are still open. When an incident is resolved, the alert disappears
from every phone.

**Only the database is essential.** Redis stores who is online. Without it, vehicles
look offline after a reload, but tracking, alerts and incidents keep working.

**The simulator uses the real interfaces.** It sends the same MQTT messages and uses
the same crash rule as a real device, so the demo tests the real path.

**Distances are computed on the globe.** Positions are PostGIS `geography` values
with a spatial index, so 1 km is 1 km everywhere and the search stays fast.

## Security

- Every route needs a token unless it is marked `@Public()`.
- Operators see the fleet. A driver can only send data for their own vehicle and
  only receives their own warnings.
- Passwords are hashed with scrypt. Sign-in attempts are rate limited.
- All input is validated, including MQTT. Invalid device messages are logged and
  dropped.
- MQTT needs a password. In this version all devices share one.
- Secrets come from `.env`, which is not in Git. The API does not start with missing
  or invalid settings.

## Path to production

| Topic           | This version                                                                                               | Next step                                                                    |
| --------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Devices         | One shared MQTT password                                                                                   | One certificate per device, TLS, topic rights per vehicle (AWS IoT Core)     |
| Sign-in         | Own accounts, 8-hour JWT                                                                                   | OAuth 2.0 provider with refresh tokens. Replaces `token.service.ts`          |
| Dashboard token | Browser session storage                                                                                    | HttpOnly cookie                                                              |
| Push            | Log                                                                                                        | Firebase class that implements `PushNotifier`                                |
| Live updates    | One backend process                                                                                        | Socket.IO Redis adapter and a shared MQTT subscription for several processes |
| Device messages | Phones repeat a report for five minutes. MQTT messages sent while the backend or database is down are lost | Persistent MQTT session, so the broker keeps them                            |
| Position data   | One table, no clean-up                                                                                     | Partition by day, delete or archive old data                                 |
| Video           | MJPEG on the local network                                                                                 | WebRTC for remote viewing, recordings of incidents in S3                     |
| Monitoring      | Logs and `/health`                                                                                         | OpenTelemetry traces and metrics, shown in Grafana                           |
| Crash rule      | 4 g impact after driving 20 km/h                                                                           | Tune with recorded data, and give the driver a few seconds to cancel         |
| Fire detection  | Button                                                                                                     | YOLO model trained on fire and smoke                                         |
| Hosting         | Docker Compose                                                                                             | The same images on AWS ECS, with RDS and ElastiCache                         |
