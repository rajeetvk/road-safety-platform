# Code map

Where the code of each feature is. Every feature is listed in the order in which
data flows through it.

- [Features](#features)
- [Shared code](#shared-code)
- [Backend modules](#backend-modules)
- [Tests](#tests)
- [Where to change something](#where-to-change-something)

## Features

### 1. Live GPS tracking

| Step                              | File                                                                                           |
| --------------------------------- | ---------------------------------------------------------------------------------------------- |
| Read GPS on the phone and send it | [use-location-tracking.ts](../apps/mobile/src/features/trip/use-location-tracking.ts)          |
| Keep the screen on during a trip  | [use-screen-on.ts](../apps/mobile/src/features/trip/use-screen-on.ts)                          |
| Simulated trucks                  | [virtual-vehicle.ts](../edge/simulator/src/virtual-vehicle.ts)                                 |
| Receive over MQTT                 | [telemetry.mqtt-controller.ts](../apps/api/src/modules/telemetry/telemetry.mqtt-controller.ts) |
| Receive over REST                 | [telemetry.controller.ts](../apps/api/src/modules/telemetry/telemetry.controller.ts)           |
| Store the position                | [telemetry.repository.ts](../apps/api/src/modules/telemetry/telemetry.repository.ts)           |
| Know who is online (Redis)        | [live-telemetry.cache.ts](../apps/api/src/modules/telemetry/live-telemetry.cache.ts)           |
| Show it on the map                | [FleetMap.tsx](../apps/dashboard/src/features/map/FleetMap.tsx)                                |

### 2. AI vehicle and obstacle detection

| Step                                   | File                                                          |
| -------------------------------------- | ------------------------------------------------------------- |
| Read the camera or a video file        | [video.py](../edge/vision/src/edge_vision/video.py)           |
| Run YOLO with ONNX Runtime             | [detection.py](../edge/vision/src/edge_vision/detection.py)   |
| Connect all steps                      | [pipeline.py](../edge/vision/src/edge_vision/pipeline.py)     |
| Download the model, convert it to ONNX | [prepare_assets.py](../edge/vision/scripts/prepare_assets.py) |

### 3. Left and right collision warnings

| Step                                    | File                                                                    |
| --------------------------------------- | ----------------------------------------------------------------------- |
| Camera: side, distance and danger level | [hazards.py](../edge/vision/src/edge_vision/hazards.py)                 |
| Camera: send the warning                | [publisher.py](../edge/vision/src/edge_vision/publisher.py)             |
| Side sensors: measure, buzzer, send     | [proximity-sensor.ino](../edge/proximity-sensor/proximity-sensor.ino)   |
| Side sensors: when to warn (ESP32)      | [proximity_rules.h](../edge/proximity-sensor/proximity_rules.h)         |
| Side sensors: when to warn (simulator)  | [side-proximity.ts](../packages/safety-core/src/side-proximity.ts)      |
| Receive and store                       | [modules/hazards](../apps/api/src/modules/hazards)                      |
| Driver app: which warning to show first | [urgency.ts](../packages/safety-core/src/urgency.ts)                    |
| Show it to the driver                   | [HazardBanner.tsx](../apps/mobile/src/features/safety/HazardBanner.tsx) |
| Show it in the control room             | [HazardFeed.tsx](../apps/dashboard/src/features/hazards/HazardFeed.tsx) |

### 4. Live video

| Step                        | File                                                                |
| --------------------------- | ------------------------------------------------------------------- |
| Draw boxes and distances    | [overlay.py](../edge/vision/src/edge_vision/overlay.py)             |
| Stream it (`/stream.mjpg`)  | [server.py](../edge/vision/src/edge_vision/server.py)               |
| Show it in the control room | [LiveVideo.tsx](../apps/dashboard/src/features/video/LiveVideo.tsx) |
| Show it in the driver app   | [LiveVideo.tsx](../apps/mobile/src/features/video/LiveVideo.tsx)    |

### 5. Automatic accident detection

| Step                                | File                                                                                   |
| ----------------------------------- | -------------------------------------------------------------------------------------- |
| Read the accelerometer              | [motion-sensor.ts](../apps/mobile/src/features/safety/motion-sensor.ts)                |
| **Decide whether it is a crash**    | [impact-detector.ts](../packages/safety-core/src/impact-detector.ts)                   |
| Use the rule during a trip          | [use-crash-detection.ts](../apps/mobile/src/features/safety/use-crash-detection.ts)    |
| Send the report, retry when offline | [use-incident-report.ts](../apps/mobile/src/features/incidents/use-incident-report.ts) |
| Store it once, even if sent twice   | [incidents.service.ts](../apps/api/src/modules/incidents/incidents.service.ts)         |

### 6. Accident and fire alerts within 1 km

| Step                                   | File                                                                                              |
| -------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Button to report an accident or a fire | [ReportButtons.tsx](../apps/mobile/src/features/incidents/ReportButtons.tsx)                      |
| The 1 km radius (`ALERT_RADIUS_M`)     | [alert.ts](../packages/contracts/src/alert.ts)                                                    |
| When to look for vehicles nearby       | [alerts.service.ts](../apps/api/src/modules/alerts/alerts.service.ts)                             |
| **Distance search with PostGIS**       | [alerts.repository.ts](../apps/api/src/modules/alerts/alerts.repository.ts)                       |
| Show the alert to the driver           | [NearbyAlerts.tsx](../apps/mobile/src/features/alerts/NearbyAlerts.tsx)                           |
| Catch up after a lost connection       | `handleConnection` in [realtime.gateway.ts](../apps/api/src/modules/realtime/realtime.gateway.ts) |

### 7. Emergency notifications

| Step                                        | File                                                                                         |
| ------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Text of the message                         | [notifications.listener.ts](../apps/api/src/modules/notifications/notifications.listener.ts) |
| Interface for any push service              | [push-notifier.ts](../apps/api/src/modules/notifications/push-notifier.ts)                   |
| Demo version, writes to the log             | [log-push-notifier.ts](../apps/api/src/modules/notifications/log-push-notifier.ts)           |
| Choose the version (Firebase would go here) | [notifications.module.ts](../apps/api/src/modules/notifications/notifications.module.ts)     |

### 8. Real-time dashboard

| Step                               | File                                                                                            |
| ---------------------------------- | ----------------------------------------------------------------------------------------------- |
| Page layout                        | [Dashboard.tsx](../apps/dashboard/src/features/overview/Dashboard.tsx)                          |
| Data when the page opens (GraphQL) | [fleet-overview.resolver.ts](../apps/api/src/modules/fleet-overview/fleet-overview.resolver.ts) |
| Live updates, sent (WebSocket)     | [realtime.gateway.ts](../apps/api/src/modules/realtime/realtime.gateway.ts)                     |
| Live updates, received             | [use-fleet.ts](../apps/dashboard/src/features/fleet/use-fleet.ts)                               |
| How an update changes the screen   | [fleet-state.ts](../apps/dashboard/src/features/fleet/fleet-state.ts)                           |
| Google Maps or OpenStreetMap       | [features/map](../apps/dashboard/src/features/map)                                              |
| Acknowledge and resolve incidents  | [IncidentList.tsx](../apps/dashboard/src/features/incidents/IncidentList.tsx)                   |

### 9. Sign-in and access rights

| Step                          | File                                                                  |
| ----------------------------- | --------------------------------------------------------------------- |
| Sign in                       | [auth.controller.ts](../apps/api/src/modules/auth/auth.controller.ts) |
| Create and check tokens (JWT) | [token.service.ts](../apps/api/src/modules/auth/token.service.ts)     |
| Password hashing              | [password-hash.ts](../apps/api/src/modules/auth/password-hash.ts)     |
| Who may call what             | [modules/auth/access](../apps/api/src/modules/auth/access)            |

## Shared code

| What                                       | Where                                                              |
| ------------------------------------------ | ------------------------------------------------------------------ |
| Format of every message, with validation   | [packages/contracts](../packages/contracts/src)                    |
| Safety rules that run without a connection | [packages/safety-core](../packages/safety-core/src)                |
| MQTT topic names                           | [mqtt-topics.ts](../packages/contracts/src/mqtt-topics.ts)         |
| Names and data of live events              | [realtime-events.ts](../packages/contracts/src/realtime-events.ts) |

## Backend modules

Every module in [apps/api/src/modules](../apps/api/src/modules) has the same shape:

| File                        | Responsibility                                       |
| --------------------------- | ---------------------------------------------------- |
| `<name>.controller.ts`      | REST requests. Checks input, calls the service       |
| `<name>.mqtt-controller.ts` | The same for device messages                         |
| `<name>.service.ts`         | Business rules                                       |
| `<name>.repository.ts`      | SQL. The only place that talks to the database       |
| `<name>.module.ts`          | Lists the parts above and what other modules may use |

| Around the modules               | Where                                                                     |
| -------------------------------- | ------------------------------------------------------------------------- |
| Database tables                  | [0001_initial-schema.sql](../apps/api/migrations/0001_initial-schema.sql) |
| Demo vehicles and users          | [demo-data.ts](../apps/api/src/infrastructure/database/demo-data.ts)      |
| Settings, checked at start-up    | [env.ts](../apps/api/src/config/env.ts)                                   |
| Events between modules           | [domain-events.ts](../apps/api/src/common/events/domain-events.ts)        |
| Security headers, CORS, API docs | [app.setup.ts](../apps/api/src/app.setup.ts)                              |

## Tests

| What is tested                        | Where                                                                                                                                                            |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Whole backend flow: device to alert   | [safety-flow.e2e-spec.ts](../apps/api/test/safety-flow.e2e-spec.ts)                                                                                              |
| Crash rule                            | [impact-detector.spec.ts](../packages/safety-core/src/impact-detector.spec.ts)                                                                                   |
| Side-distance rule (TypeScript, C++)  | [side-proximity.spec.ts](../packages/safety-core/src/side-proximity.spec.ts), [proximity_rules_test.cpp](../edge/proximity-sensor/test/proximity_rules_test.cpp) |
| Camera: pictures, detection, distance | [edge/vision/tests](../edge/vision/tests)                                                                                                                        |
| Message formats                       | [contracts.spec.ts](../packages/contracts/src/contracts.spec.ts)                                                                                                 |
| Other unit tests                      | Next to the code, as `*.spec.ts`                                                                                                                                 |

## Where to change something

| To change                          | Edit                                                                                                                                       |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| The alert radius                   | `ALERT_RADIUS_M` in [alert.ts](../packages/contracts/src/alert.ts)                                                                         |
| How hard an impact must be         | [impact-detector.ts](../packages/safety-core/src/impact-detector.ts)                                                                       |
| Side sensor limits                 | [side-proximity.ts](../packages/safety-core/src/side-proximity.ts) **and** [proximity_rules.h](../edge/proximity-sensor/proximity_rules.h) |
| Camera warning distances           | [hazards.py](../edge/vision/src/edge_vision/hazards.py)                                                                                    |
| What happens in the demo, and when | [scenario.ts](../edge/simulator/src/scenario.ts)                                                                                           |
| Where the simulated trucks drive   | [routes.ts](../edge/simulator/src/routes.ts)                                                                                               |
| Tables                             | Add a new file in [apps/api/migrations](../apps/api/migrations)                                                                            |
| Automatic checks on GitHub         | [ci.yml](../.github/workflows/ci.yml)                                                                                                      |
| Containers                         | [docker-compose.yml](../docker-compose.yml) and the `Dockerfile` of each app                                                               |
