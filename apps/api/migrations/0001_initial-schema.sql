-- Up Migration

CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE vehicles (
  id            varchar(32) PRIMARY KEY,
  name          text        NOT NULL,
  plate_number  varchar(16) NOT NULL UNIQUE,
  video_url     text,
  last_position geography(Point, 4326),
  last_seen_at  timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX vehicles_last_position_idx ON vehicles USING gist (last_position);

CREATE TABLE users (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  username      varchar(64) NOT NULL UNIQUE,
  password_hash text        NOT NULL,
  role          text        NOT NULL CHECK (role IN ('OPERATOR', 'DRIVER')),
  vehicle_id    varchar(32) REFERENCES vehicles (id),
  created_at    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT driver_has_vehicle CHECK (role <> 'DRIVER' OR vehicle_id IS NOT NULL)
);

CREATE TABLE telemetry (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  vehicle_id  varchar(32)            NOT NULL REFERENCES vehicles (id),
  position    geography(Point, 4326) NOT NULL,
  speed_kmh   real                   NOT NULL,
  heading_deg real                   NOT NULL,
  recorded_at timestamptz            NOT NULL
);
CREATE INDEX telemetry_vehicle_time_idx ON telemetry (vehicle_id, recorded_at DESC);

CREATE TABLE hazards (
  id           uuid        PRIMARY KEY,
  vehicle_id   varchar(32) NOT NULL REFERENCES vehicles (id),
  side         text        NOT NULL CHECK (side IN ('LEFT', 'RIGHT', 'FRONT')),
  severity     text        NOT NULL CHECK (severity IN ('WARNING', 'CRITICAL')),
  source       text        NOT NULL CHECK (source IN ('CAMERA', 'PROXIMITY_SENSOR')),
  distance_m   real        NOT NULL,
  object_label varchar(40),
  detected_at  timestamptz NOT NULL
);
CREATE INDEX hazards_detected_at_idx ON hazards (detected_at DESC);

CREATE TABLE incidents (
  id          uuid                   PRIMARY KEY,
  vehicle_id  varchar(32)            NOT NULL REFERENCES vehicles (id),
  type        text                   NOT NULL CHECK (type IN ('ACCIDENT', 'FIRE')),
  origin      text                   NOT NULL CHECK (origin IN ('AUTOMATIC', 'MANUAL')),
  status      text                   NOT NULL DEFAULT 'ACTIVE'
                                     CHECK (status IN ('ACTIVE', 'ACKNOWLEDGED', 'RESOLVED')),
  position    geography(Point, 4326) NOT NULL,
  impact_g    real,
  occurred_at timestamptz            NOT NULL,
  updated_at  timestamptz            NOT NULL DEFAULT now()
);
-- Only open incidents are searched by distance, so only they are indexed.
CREATE INDEX incidents_open_position_idx ON incidents USING gist (position)
  WHERE status <> 'RESOLVED';

-- One row per vehicle and incident: a vehicle is alerted about an incident once.
CREATE TABLE incident_alerts (
  incident_id uuid        NOT NULL REFERENCES incidents (id),
  vehicle_id  varchar(32) NOT NULL REFERENCES vehicles (id),
  distance_m  real        NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (incident_id, vehicle_id)
);

-- Down Migration

DROP TABLE incident_alerts, incidents, hazards, telemetry, users, vehicles;
