# Data contract (hardware teammate's Supabase backend)

Source: hardware backend handover v1.0. These six tables are **owned by hardware**. Do not alter them. Items marked *unverified* need confirmation (see TODO B1 to B5).

## Tables

- `greenhouses`: id (uuid), name, description, latitude, longitude, altitude, timezone (default `Africa/Lagos`), is_active, created_at
- `devices`: device_id (text pk, e.g. `GH000001`), greenhouse_id, device_name, device_location, is_active, created_at
- `sensor_readings` (immutable history, one row per device per `recorded_at`, unique `(device_id, recorded_at)`): id, device_id, recorded_at, received_at, air_temperature, air_humidity, soil_temperature, soil_moisture, soil_ec, soil_ph, soil_nitrogen, soil_phosphorus, soil_potassium, fan_active, humidifier_active, heating_indicator_active, desired_temperature, desired_humidity
- `device_heartbeats` (one row per device): device_id, last_seen_at, uptime_seconds, wifi_rssi, firmware_version, free_heap_bytes, buffered_readings
- `device_configurations` (one row per device, **desired** config): device_id, sampling_interval_seconds, soil_sampling_interval_seconds, upload_interval_seconds, heartbeat_interval_seconds, config_poll_interval_seconds, state_update_interval_seconds, control_interval_seconds, data_collection_enabled, offline_buffer_enabled, temperature_control_enabled (default false), humidity_control_enabled (default false), desired_temperature (default 25), desired_humidity (default 70), temperature_hysteresis (default 1), humidity_hysteresis (default 3), updated_at
- `device_state` (one row per device, latest snapshot, upserted every 5 s): the nine sensor fields, fan_active, humidifier_active, heating_indicator_active, applied_desired_temperature, applied_desired_humidity, temperature_control_active, humidity_control_active, recorded_at, updated_at
- `device_status` (view): states `disabled`, `never_connected`, `online` (up to 2 heartbeat intervals), `delayed` (up to 3), `offline` (after). At 30 s heartbeats: 60/90 s boundaries.

## Rules

- Units: temperature C, humidity %, EC uS/cm, NPK mg/kg. Soil moisture % is sensor-specific. Soil units *unverified*.
- Sensor fields can be NULL on failed reads. Never treat as 0.
- `recorded_at` = device snapshot time (UTC). `received_at` = server insert time. Replayed history after an outage has `recorded_at` older than `received_at`.
- Output fields (`fan_active` etc.) are the **commanded GPIO state**, not measured actuator feedback. History output values are snapshots, not run-time totals.
- Soil readings in `device_state` can be up to one soil sampling interval old.
- Heartbeat and state are never replayed after reconnect. Only history is buffered.

## REST (base `https://<project_ref>.supabase.co/rest/v1/`)

- Reads from the dashboard use the publishable key (anon can read all six tables). Prefer reading through server routes where practical.
- History: `GET sensor_readings?device_id=eq.<id>&order=recorded_at.desc&limit=100`
- Connectivity: `GET device_status?device_id=eq.<id>`
- Config update: `PATCH device_configurations?device_id=eq.<id>` **only from a trusted backend with the secret key**. Anon cannot PATCH config or touch history.
- Never put the service-role/secret key in browser code or firmware.

## Firmware control logic (local, on the ESP32)

| Output | ON | OFF |
|---|---|---|
| Fan | T >= target + hysteresis | T <= target |
| Heating indicator | T <= target - hysteresis | T >= target |
| Humidifier | RH <= target - hysteresis | RH >= target |

Between thresholds the previous output state is kept. Fan and heating are mutually exclusive. Invalid or stale air readings switch the affected outputs off. A disabled control switches its outputs off. Fan ventilation cannot cool below ambient. The table default is **disabled** until commissioning, but the live device was enabled by the setup scripts (see Live deployment).

## Timing defaults

Historical recording 60 s, soil acquisition 60 s, upload 60 s, heartbeat 30 s, config poll 5 s, state publish 5 s, control evaluation 2 s. Config changes reach the device in about 5 s plus one state publish (up to 5 s) to show as applied.

## Live deployment (from the hardware teammate's setup scripts, 14 Dec)

These values can change. Re-read the database before relying on them.

- Greenhouse: name `Greenhouse 001`, description `Prototype greenhouse`, generated uuid. **latitude, longitude, altitude are NULL**, so NOMA keeps its own location in `noma_greenhouse_settings` (default Jos 9.9, 8.9).
- Device: `GH000001`, `Environmental Sensor Node 001`, location `Inside greenhouse`, active. One device per greenhouse for now.
- Config row for `GH000001`: temperature and humidity control **both enabled**, desired 25 C and 70 %, hysteresis 1 C and 3 %, intervals: poll 5 s, state 5 s, sampling 60 s, upload 60 s, heartbeat 30 s, control 2 s, soil 60 s, data collection and offline buffer on.
- So the unit is **already controlling**: effective band 24 to 26 C (fan on at 26 or above, heating demand at 24 or below) and humidifier on at 67 % or below, off at 70 %. The first NOMA config write changes real behaviour.
- Verified by the hardware teammate: the anon role can read `devices` and `device_configurations`.

## Limits and caveats

- Prototype security: the shared publishable key does not identify devices. Anon can insert telemetry and upsert state/heartbeat for any active device. Fine for a demo, not for production.
- Offline buffer is bounded (LittleFS). Disabled buffering can lose unsent history.
- No weather tables, no prediction tables, no actuator feedback in the hardware schema. Those are ours (`noma_` tables).
- Default targets (25 C / 70 %) are provisional engineering defaults, not crop recommendations.
