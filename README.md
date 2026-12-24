# AI Road Safety Platform

Proof of concept for a GPS tracking and road safety system. Vehicles share their
position, warn their driver about collisions, detect accidents by themselves, and
warn every other vehicle within 1 km. A control room follows everything live.

It runs on one computer. Simulated trucks replace real vehicles, so no hardware
or cloud account is needed.

| Looking for                       | Read                                         |
| --------------------------------- | -------------------------------------------- |
| Where the code of a feature is    | [docs/CODE_MAP.md](docs/CODE_MAP.md)         |
| How the parts work together       | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| How to change the code            | [CONTRIBUTING.md](CONTRIBUTING.md)           |
| What is real and what is not done | [Scope](#scope)                              |

## Quick start

You need Node.js 22.12 or newer, and Docker Desktop running.

```shell
cp .env.example .env
npm ci
npm run infra:up         # PostgreSQL + PostGIS, Redis and MQTT in Docker
npm run build:packages
npm run db:setup         # creates the tables, demo vehicles and users
npm run demo             # backend, dashboard and three simulated trucks
```

Open <http://localhost:3000> and sign in as `operator`. The password is
`DEMO_USER_PASSWORD` in your `.env` file (`demo-only-password` by default).

| Address                             | What it is                            |
| ----------------------------------- | ------------------------------------- |
| <http://localhost:3000>             | Control room dashboard                |
| <http://localhost:4000/docs>        | REST API documentation                |
| <http://localhost:4000/graphql>     | GraphQL explorer                      |
| <http://localhost:8090/stream.mjpg> | Camera AI video, once started         |
| <http://localhost:8081>             | Driver app in a browser, once started |

### Camera AI (optional)

Needs Python 3.11 or newer. The third command downloads the AI model and a sample
traffic video. This is only needed once.

```shell
cd edge/vision
python -m venv .venv
.venv/Scripts/python -m pip install -e ".[dev,export]"   # Linux and macOS: .venv/bin/python
.venv/Scripts/python scripts/prepare_assets.py
.venv/Scripts/python -m edge_vision
```

The video then appears in the dashboard when TRK-101 is selected. To use a webcam,
set `VIDEO_SOURCE=0` in `.env`.

### Driver app (optional)

```shell
npm run web -w @road-safety/mobile    # in a browser
npm run dev:mobile                    # on a phone, with the Expo Go app
```

Sign in as `phone1` to use your own GPS position, or as `driver101` to see the
warnings of the simulated truck TRK-101. A phone must be on the same network as
the computer. For video on a phone, also set `STREAM_HOST=0.0.0.0` in `.env`.

### Everything in Docker (optional)

```shell
docker compose --profile app up --build
```

## Project structure

```text
apps/
  api/                 Backend (NestJS)
  dashboard/           Control room (Next.js)
  mobile/              Driver app (React Native, Expo)
edge/                  Code that runs inside the vehicle
  vision/              Camera AI (Python, YOLO, ONNX Runtime, OpenCV)
  proximity-sensor/    Side sensors (ESP32, C++)
  simulator/           Virtual trucks that replace real devices in the demo
packages/              Code shared by the apps
  contracts/           Message formats, with validation
  safety-core/         Crash and side-distance rules
infra/                 Configuration of the MQTT broker
docs/                  Architecture and code map
```

## Commands

| Command                      | What it does                                    |
| ---------------------------- | ----------------------------------------------- |
| `npm run demo`               | Starts backend, dashboard and simulator         |
| `npm run simulate`           | Starts only the simulator, with keyboard events |
| `npm test`                   | Unit tests                                      |
| `npm run test:e2e`           | Backend tests against real database and broker  |
| `npm run lint` / `typecheck` | Code checks                                     |
| `npm run format`             | Formats all files                               |
| `npm run infra:down`         | Stops the Docker services and keeps the data    |

## Scope

**Working in this proof of concept**

| Feature                         | Notes                                            |
| ------------------------------- | ------------------------------------------------ |
| Live GPS tracking               | From the phone app or the simulator              |
| Vehicle and obstacle detection  | YOLO on ONNX Runtime, on the CPU, on live video  |
| Left and right warnings         | From the camera and from ultrasonic side sensors |
| Live video                      | MJPEG with the detections drawn in               |
| Automatic accident detection    | From the accelerometer, decided on the device    |
| Accident and fire alerts (1 km) | Also for vehicles that drive into the area later |
| Control room dashboard          | Map, video, incidents and warnings, live         |
| Sign-in and roles               | JWT with operator and driver roles               |

**Prepared, but needs an account, a key or hardware**

| Part                     | State                                                                                                                                 |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| Push notifications (FCM) | Written to the log. Add a class next to [`log-push-notifier.ts`](apps/api/src/modules/notifications/log-push-notifier.ts)             |
| Google Maps              | Used when a key is set in `apps/dashboard/.env.local`, else OpenStreetMap. Not tested with a real key                                 |
| ESP32 side sensors       | The distance rules are tested. The [firmware](edge/proximity-sensor/proximity-sensor.ino) has not been compiled for or run on a board |

The driver app was tested in a browser and builds for Android. It has not been tested on a
physical phone yet.

**Not included**

- **AI fire detection.** The standard YOLO model does not know fire. Drivers report
  a fire with a button. Automatic detection needs a model trained on fire images.
- **AWS hosting, S3, OpenTelemetry and Grafana, external OAuth 2.0 provider.** See
  [the path to production](docs/ARCHITECTURE.md#path-to-production).
- **Radar, on-device camera AI in the phone (Vision Camera), tracking while the app is
  in the background.** These need extra hardware or a custom phone build.

Camera distances are estimates based on the typical height of an object. This is a
demonstration and must not be used as a real safety system.

## Third-party notices

- The YOLO model by Ultralytics is licensed under **AGPL-3.0**. Commercial use needs
  their Enterprise License or a different model.
- Map data © OpenStreetMap contributors. The simulated routes come from OSRM.
- The sample video comes from
  [intel-iot-devkit/sample-videos](https://github.com/intel-iot-devkit/sample-videos).
  Neither the video nor the model is stored in this repository.
