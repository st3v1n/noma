import { supabase } from "./db";
import type { Tables } from "./db.types";
import type {
  Lab,
  LabLogEntry,
  LabMode,
  LabModule,
  LabStat,
  SensorSeriesPoint,
} from "@/types/lab";
import { computeInsideDewPoint } from "./weather";

type GreenhouseRow = Tables<"greenhouses">;
type DeviceRow = Tables<"devices">;
type ReadingRow = Tables<"sensor_readings">;
type DeviceStatusRow = Tables<"device_status">;
type HeartbeatRow = Tables<"device_heartbeats">;
type ConfigRow = Tables<"device_configurations">;
type StateRow = Tables<"device_state">;

const HISTORY_MS = 24 * 60 * 60 * 1000;

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function round1(value: number) {
  return Number(value.toFixed(1));
}

function formatLagosTime(iso: string | null): string {
  if (!iso) return "--";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "--";
  return d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
  });
}

function numericTrend(readings: ReadingRow[], key: keyof ReadingRow): number[] {
  const values: number[] = [];
  for (const reading of readings) {
    const value = reading[key];
    if (typeof value === "number") values.push(value);
  }
  return values.reverse().slice(-16);
}

function trendSlopeCPerHour(readings: ReadingRow[]): number | null {
  const points: { t: number; temp: number }[] = [];
  for (const reading of readings) {
    if (reading.air_temperature === null) continue;
    points.push({
      t: new Date(reading.recorded_at).getTime(),
      temp: reading.air_temperature,
    });
    if (points.length === 3) break;
  }
  if (points.length < 2) return null;
  const newest = points[0];
  const oldest = points[points.length - 1];
  const dtHours = (newest.t - oldest.t) / 3_600_000;
  if (dtHours <= 0) return null;
  return (newest.temp - oldest.temp) / dtHours;
}

function deltaFor(
  latest: number | null,
  prev: number | null,
  unit: string,
): Pick<LabStat, "delta" | "state"> {
  if (latest === null) return { delta: "No data", state: "offline" };
  if (prev === null) return { delta: "Live", state: "good" };
  const diff = round1(latest - prev);
  return {
    delta: `${diff >= 0 ? "+" : ""}${diff}${unit}`,
    state: Math.abs(diff) > 2 ? "watch" : "good",
  };
}

function hoursAboveRh(readings: ReadingRow[], samplingSeconds: number): number {
  const high = readings.filter(
    (r) => r.air_humidity !== null && r.air_humidity > 85,
  );
  if (!high.length) return 0;
  return (high.length * samplingSeconds) / 3600;
}

function tempFavourability(tempC: number): number {
  if (tempC < 10 || tempC > 28) return 0;
  if (tempC >= 16 && tempC <= 22) return 1;
  if (tempC < 16) return (tempC - 10) / 6;
  return (28 - tempC) / 6;
}

function fungalRiskFor(
  airTemp: number | null,
  rh: number | null,
  readings: ReadingRow[],
  samplingSeconds: number,
): { risk: number | null; level: Lab["fungalLevel"]; drivers: string[] } {
  if (airTemp === null || rh === null) {
    return {
      risk: null,
      level: "Pending",
      drivers: ["No air reading yet - waiting for device_state"],
    };
  }
  const dew = computeInsideDewPoint(airTemp, rh);
  const gap = round1(airTemp - dew);
  const highHours = hoursAboveRh(readings, samplingSeconds);

  const fHours = clamp(highHours / 12, 0, 1) * 0.3;
  const fRh = clamp((rh - 70) / 25, 0, 1) * 0.2;
  const fGap = clamp((5 - gap) / 5, 0, 1) * 0.25;
  const fTemp = tempFavourability(airTemp) * 0.1;
  const availableWeight = 0.85;
  const risk = Math.round(
    clamp(((fHours + fRh + fGap + fTemp) / availableWeight) * 100, 0, 100),
  );

  const level: Lab["fungalLevel"] =
    risk >= 75 ? "Critical" : risk >= 50 ? "High" : risk >= 25 ? "Watch" : "Low";

  const drivers: string[] = [];
  if (highHours > 0) {
    drivers.push(`${highHours.toFixed(1)} h above 85% RH in last 24 h`);
  }
  if (rh > 70) drivers.push(`RH ${Math.round(rh)}% now`);
  if (gap <= 5) drivers.push(`Dew gap ${gap} °C`);
  if (fTemp > 0) drivers.push(`Air ${airTemp} °C favours fungal growth`);
  if (!drivers.length) drivers.push("No elevated risk factors");

  return { risk, level, drivers: drivers.slice(0, 3) };
}

function statusFromConnection(
  connection: string | null | undefined,
  deviceActive: boolean,
): "online" | "offline" {
  if (!deviceActive || !connection) return "offline";
  return connection === "online" || connection === "delayed"
    ? "online"
    : "offline";
}

function buildTemperatureModule(params: {
  device: DeviceRow;
  config: ConfigRow | null;
  state: StateRow | null;
  readings: ReadingRow[];
  online: boolean;
}): LabModule {
  const { device, config, state, readings, online } = params;
  const target = config?.desired_temperature ?? state?.applied_desired_temperature ?? 25;
  const hysteresis = config?.temperature_hysteresis ?? 1;
  const enabled = config?.temperature_control_enabled ?? false;
  const airTemp = state?.air_temperature ?? readings[0]?.air_temperature ?? null;
  const fanOn = state?.fan_active ?? null;
  const heatOn = state?.heating_indicator_active ?? null;
  const status: LabModule["status"] = !online
    ? "offline"
    : enabled
      ? "active"
      : "advisory";

  return {
    id: `${device.device_id}-temperature`,
    deviceId: device.device_id,
    name: "Temperature control",
    detail: `Fan on ≥ ${round1(target + hysteresis)} °C · heat ≤ ${round1(target - hysteresis)} °C`,
    status,
    kind: "temperature",
    metric: "Temperature target",
    target,
    hysteresis,
    appliedTarget: state?.applied_desired_temperature ?? null,
    enabled,
    reading: airTemp !== null ? String(round1(airTemp)) : "--",
    readingUnit: "°C",
    updated: formatLagosTime(state?.recorded_at ?? readings[0]?.received_at ?? null),
    icon: "climate",
    stats: [
      { label: "Now", value: airTemp !== null ? String(round1(airTemp)) : "--", unit: "°C" },
      { label: "Target", value: String(target), unit: `°C (±${hysteresis}°)` },
      {
        label: "Fan / Heat",
        value: `${fanOn === null ? "--" : fanOn ? "Fan ON" : "Fan OFF"} · ${heatOn === null ? "--" : heatOn ? "Heat ON" : "Off"}`,
      },
    ],
    trend: numericTrend(readings, "air_temperature"),
    note: "Fan ON at T ≥ target + hysteresis, OFF at T ≤ target. Heating indicator ON at T ≤ target − hysteresis.",
  };
}

function buildHumidityModule(params: {
  device: DeviceRow;
  config: ConfigRow | null;
  state: StateRow | null;
  readings: ReadingRow[];
  online: boolean;
}): LabModule {
  const { device, config, state, readings, online } = params;
  const target = config?.desired_humidity ?? state?.applied_desired_humidity ?? 70;
  const hysteresis = config?.humidity_hysteresis ?? 3;
  const enabled = config?.humidity_control_enabled ?? false;
  const rh = state?.air_humidity ?? readings[0]?.air_humidity ?? null;
  const humidifierOn = state?.humidifier_active ?? null;
  const status: LabModule["status"] = !online
    ? "offline"
    : enabled
      ? "active"
      : "advisory";

  return {
    id: `${device.device_id}-humidity`,
    deviceId: device.device_id,
    name: "Humidity control",
    detail: `Mist on ≤ ${round1(target - hysteresis)}% · off ≥ ${round1(target)}%`,
    status,
    kind: "humidity",
    metric: "Humidity target",
    target,
    hysteresis,
    appliedTarget: state?.applied_desired_humidity ?? null,
    enabled,
    reading: rh !== null ? String(Math.round(rh)) : "--",
    readingUnit: "%",
    updated: formatLagosTime(state?.recorded_at ?? readings[0]?.received_at ?? null),
    icon: "water",
    stats: [
      { label: "Now", value: rh !== null ? String(Math.round(rh)) : "--", unit: "%" },
      { label: "Target", value: String(target), unit: `% (±${hysteresis}%)` },
      { label: "Humidifier", value: humidifierOn === null ? "--" : humidifierOn ? "ON" : "OFF" },
    ],
    trend: numericTrend(readings, "air_humidity"),
    note: "Humidifier ON at RH ≤ target − hysteresis, OFF at RH ≥ target. Adds moisture only.",
  };
}

function buildSoilModule(params: {
  device: DeviceRow;
  state: StateRow | null;
  readings: ReadingRow[];
  online: boolean;
}): LabModule {
  const { device, state, readings, online } = params;
  const latest = readings[0] ?? null;
  const moisture = state?.soil_moisture ?? latest?.soil_moisture ?? null;
  const ec = state?.soil_ec ?? latest?.soil_ec ?? null;
  const ph = state?.soil_ph ?? latest?.soil_ph ?? null;
  const temp = state?.soil_temperature ?? latest?.soil_temperature ?? null;
  const n = state?.soil_nitrogen ?? latest?.soil_nitrogen ?? null;
  const p = state?.soil_phosphorus ?? latest?.soil_phosphorus ?? null;
  const k = state?.soil_potassium ?? latest?.soil_potassium ?? null;
  const npk = n !== null && p !== null && k !== null ? `${n}-${p}-${k}` : null;

  return {
    id: `${device.device_id}-soil`,
    deviceId: device.device_id,
    name: "Soil & root zone",
    detail: "Moisture, EC, pH & NPK · sensors only",
    status: online ? "advisory" : "offline",
    kind: "soil",
    metric: "Soil moisture",
    target: 0,
    appliedTarget: null,
    enabled: false,
    reading: moisture !== null ? String(round1(moisture)) : "--",
    readingUnit: "%",
    updated: formatLagosTime(state?.recorded_at ?? latest?.received_at ?? null),
    icon: "soil",
    stats: [
      { label: "Moisture", value: moisture !== null ? String(round1(moisture)) : "--", unit: "%" },
      {
        label: "EC / pH",
        value: `${ec !== null ? Math.round(ec) : "--"} / ${ph !== null ? round1(ph) : "--"}`,
      },
      { label: "Temp · NPK", value: `${temp !== null ? `${round1(temp)}°` : "--"} · ${npk ?? "--"}` },
    ],
    trend: numericTrend(readings, "soil_moisture"),
    note: "Sensor-only channel from device_state. Watch drying slope relative to crop profile.",
  };
}

function buildLabLogsAndAlerts(params: {
  labName: string;
  deviceId: string;
  connectionStatus: string;
  lastSeenAt: string | null;
  airTemp: number | null;
  rh: number | null;
  soilMoisture: number | null;
  desiredTemp: number;
  desiredHumidity: number;
  tempControlEnabled: boolean;
  humidityControlEnabled: boolean;
  appliedTemp: number | null;
  appliedHumidity: number | null;
  configSynced: boolean;
  fanActive: boolean | null;
  humidifierActive: boolean | null;
  heatingActive: boolean | null;
  readings: ReadingRow[];
}): { logs: LabLogEntry[]; notifications: LabLogEntry[] } {
  const notifications: LabLogEntry[] = [];
  const logs: LabLogEntry[] = [];

  if (params.connectionStatus === "offline" || params.connectionStatus === "never_connected") {
    notifications.push({
      id: `${params.deviceId}-conn`,
      title: `${params.deviceId} heartbeat ${params.connectionStatus === "never_connected" ? "not seen" : "offline"}`,
      detail: params.lastSeenAt
        ? `Last seen at ${formatLagosTime(params.lastSeenAt)} WAT. Buffered samples backfill when back online.`
        : "Waiting for first ESP32 heartbeat.",
      time: formatLagosTime(params.lastSeenAt),
      level: "critical",
      source: "device_status",
      lab: params.labName,
    });
  } else if (params.connectionStatus === "delayed") {
    notifications.push({
      id: `${params.deviceId}-delayed`,
      title: `${params.deviceId} heartbeat delayed`,
      detail: `Last seen ${formatLagosTime(params.lastSeenAt)} WAT (> 2 heartbeat intervals).`,
      time: formatLagosTime(params.lastSeenAt),
      level: "warning",
      source: "device_status",
      lab: params.labName,
    });
  }

  if (!params.configSynced && params.appliedTemp !== null && params.appliedHumidity !== null) {
    notifications.push({
      id: `${params.deviceId}-sync-pending`,
      title: "Config sync pending ESP32 poll",
      detail: `Desired ${params.desiredTemp}°C / ${params.desiredHumidity}% (loops: T ${params.tempControlEnabled ? "ON" : "OFF"}, RH ${params.humidityControlEnabled ? "ON" : "OFF"}) vs applied ${params.appliedTemp}°C / ${params.appliedHumidity}%.`,
      time: "Now",
      level: "info",
      source: "device_configurations",
      lab: params.labName,
    });
  }

  if (params.rh !== null && params.rh < params.desiredHumidity - 15) {
    notifications.push({
      id: `${params.deviceId}-dry-air`,
      title: `Dry indoor air (${round1(params.rh)}% RH)`,
      detail: `${Math.round(params.desiredHumidity - params.rh)}% below ${params.desiredHumidity}% target. ${params.humidifierActive ? "Humidifier GPIO ON." : "Enable humidity loop or check water reservoir."}`,
      time: formatLagosTime(params.lastSeenAt),
      level: "warning",
      source: "device_state",
      lab: params.labName,
    });
  }

  if (params.rh !== null && params.rh > 82) {
    notifications.push({
      id: `${params.deviceId}-high-rh`,
      title: `High humidity risk (${round1(params.rh)}% RH)`,
      detail: "Sustained humidity above 80% raises fungal blight risk.",
      time: formatLagosTime(params.lastSeenAt),
      level: "critical",
      source: "Fungal engine",
      lab: params.labName,
    });
  }

  if (params.fanActive || params.heatingActive || params.humidifierActive) {
    const activeOutputs = [
      params.fanActive ? "Fan ON" : null,
      params.heatingActive ? "Heating demand ON" : null,
      params.humidifierActive ? "Humidifier ON" : null,
    ]
      .filter(Boolean)
      .join(" · ");
    logs.push({
      id: `${params.deviceId}-live-state`,
      title: `Actuators active: ${activeOutputs}`,
      detail: `Indoor ${params.airTemp !== null ? `${round1(params.airTemp)}°C` : "--"} / ${params.rh !== null ? `${round1(params.rh)}%` : "--"} against target ${params.desiredTemp}°C / ${params.desiredHumidity}%.`,
      time: formatLagosTime(params.lastSeenAt),
      level: "success",
      source: "device_state",
      lab: params.labName,
    });
  }

  for (const row of params.readings.slice(0, 8)) {
    const flags = [
      row.fan_active ? "Fan" : null,
      row.humidifier_active ? "Humidifier" : null,
      row.heating_indicator_active ? "Heat" : null,
    ]
      .filter(Boolean)
      .join(", ");
    logs.push({
      id: `reading-${row.id}`,
      title: `Air ${row.air_temperature !== null ? `${round1(row.air_temperature)}°C` : "--"} · RH ${row.air_humidity !== null ? `${round1(row.air_humidity)}%` : "--"}`,
      detail: `Soil ${row.soil_moisture !== null ? `${round1(row.soil_moisture)}%` : "--"} · pH ${row.soil_ph !== null ? round1(row.soil_ph) : "--"}${flags ? ` · [${flags}]` : ""}`,
      time: formatLagosTime(row.recorded_at),
      level: "info",
      source: "sensor_readings",
      lab: params.labName,
    });
  }

  if (!logs.length) {
    logs.push(...notifications);
  }

  return { logs, notifications };
}

function toLab(
  greenhouse: GreenhouseRow,
  devices: DeviceRow[],
  configByDevice: Map<string, ConfigRow>,
  stateByDevice: Map<string, StateRow>,
  statusByDevice: Map<string, DeviceStatusRow>,
  heartbeatByDevice: Map<string, HeartbeatRow>,
  readingsByDevice: Map<string, ReadingRow[]>,
): Lab {
  const primary = devices[0];
  const deviceId = primary?.device_id ?? "";
  const config = primary ? (configByDevice.get(deviceId) ?? null) : null;
  const state = primary ? (stateByDevice.get(deviceId) ?? null) : null;
  const status = primary ? statusByDevice.get(deviceId) : undefined;
  const heartbeat = primary ? heartbeatByDevice.get(deviceId) : undefined;
  const readings = readingsByDevice.get(deviceId) ?? [];
  const latest = readings[0] ?? null;

  const online = primary
    ? statusFromConnection(status?.connection_status, primary.is_active) === "online"
    : false;

  const desiredTemp = config?.desired_temperature ?? 25;
  const tempHysteresis = config?.temperature_hysteresis ?? 1;
  const desiredHumidity = config?.desired_humidity ?? 70;
  const humidityHysteresis = config?.humidity_hysteresis ?? 3;
  const optimalMinC = round1(desiredTemp - tempHysteresis);
  const optimalMaxC = round1(desiredTemp + tempHysteresis);
  const cropHeatMaxC = round1(optimalMaxC + 2);
  const coldNightC = round1(optimalMinC - 6);
  const optimalLabel = `${optimalMinC}–${optimalMaxC} °C · ${desiredHumidity}% RH`;

  const tempControlEnabled = config?.temperature_control_enabled ?? false;
  const humidityControlEnabled = config?.humidity_control_enabled ?? false;
  const mode: LabMode = !online
    ? "offline"
    : tempControlEnabled || humidityControlEnabled
      ? "active"
      : "advisory";

  const airTemp = state?.air_temperature ?? latest?.air_temperature ?? null;
  const rh = state?.air_humidity ?? latest?.air_humidity ?? null;
  const prev = readings[1] ?? null;
  const soilMoisture = state?.soil_moisture ?? latest?.soil_moisture ?? null;
  const soilEc = state?.soil_ec ?? latest?.soil_ec ?? null;
  const soilPh = state?.soil_ph ?? latest?.soil_ph ?? null;
  const soilTemp = state?.soil_temperature ?? latest?.soil_temperature ?? null;
  const n = state?.soil_nitrogen ?? latest?.soil_nitrogen ?? null;
  const p = state?.soil_phosphorus ?? latest?.soil_phosphorus ?? null;
  const k = state?.soil_potassium ?? latest?.soil_potassium ?? null;
  const soilNpk = n !== null && p !== null && k !== null ? `${n}-${p}-${k}` : null;

  const appliedTemp = state?.applied_desired_temperature ?? null;
  const appliedHumidity = state?.applied_desired_humidity ?? null;
  const tempModeSynced =
    state?.temperature_control_active === undefined ||
    state.temperature_control_active === null ||
    state.temperature_control_active === tempControlEnabled;
  const humidityModeSynced =
    state?.humidity_control_active === undefined ||
    state.humidity_control_active === null ||
    state.humidity_control_active === humidityControlEnabled;
  const configSynced =
    appliedTemp !== null &&
    appliedHumidity !== null &&
    appliedTemp === desiredTemp &&
    appliedHumidity === desiredHumidity &&
    tempModeSynced &&
    humidityModeSynced;

  const dew =
    airTemp !== null && rh !== null ? computeInsideDewPoint(airTemp, rh) : null;
  const dewPoint = dew !== null ? `${dew} °C` : "--";
  const dewGap = dew !== null && airTemp !== null ? `${round1(airTemp - dew)} °C` : "--";

  const slope = trendSlopeCPerHour(readings);
  let timeToTrouble = "--";
  if (airTemp !== null && slope !== null) {
    if (airTemp >= cropHeatMaxC || airTemp <= coldNightC) {
      timeToTrouble = "Now";
    } else if (slope > 0.05) {
      const hours = (cropHeatMaxC - airTemp) / slope;
      timeToTrouble =
        hours < 1 ? `~${Math.round(hours * 60)} min` : `~${hours.toFixed(1)} h`;
    } else if (slope < -0.05) {
      const hours = (optimalMinC - airTemp) / slope;
      timeToTrouble =
        hours < 1 ? `~${Math.round(hours * 60)} min` : `~${hours.toFixed(1)} h`;
    }
  }
  const nowcast60m =
    airTemp !== null && slope !== null
      ? `${round1(airTemp + slope)} °C in 60 min`
      : "--";

  const health =
    airTemp === null
      ? "Awaiting telemetry"
      : airTemp > optimalMaxC
        ? "Above control band"
        : airTemp < optimalMinC
          ? "Below control band"
          : "Within control band";

  const fungal = fungalRiskFor(
    airTemp,
    rh,
    readings,
    config?.sampling_interval_seconds ?? 60,
  );

  const stats: LabStat[] = [
    {
      label: "Air",
      value: airTemp !== null ? String(round1(airTemp)) : "--",
      unit: "°C",
      ...deltaFor(airTemp, prev?.air_temperature ?? null, "°C"),
    },
    {
      label: "Humidity",
      value: rh !== null ? String(round1(rh)) : "--",
      unit: "%",
      ...deltaFor(rh, prev?.air_humidity ?? null, "%"),
    },
    {
      label: "Soil",
      value: soilMoisture !== null ? String(round1(soilMoisture)) : "--",
      unit: "%",
      ...deltaFor(soilMoisture, prev?.soil_moisture ?? null, "%"),
    },
  ];

  const sensorSeries: SensorSeriesPoint[] = [...readings]
    .slice(0, 36)
    .reverse()
    .map((r) => ({
      time: r.recorded_at,
      label: formatLagosTime(r.recorded_at),
      airTemp: r.air_temperature !== null ? round1(r.air_temperature) : null,
      airHumidity: r.air_humidity !== null ? round1(r.air_humidity) : null,
      soilMoisture: r.soil_moisture !== null ? round1(r.soil_moisture) : null,
      fanActive: r.fan_active,
      humidifierActive: r.humidifier_active,
      heatingActive: r.heating_indicator_active,
    }));

  if (state?.recorded_at) {
    const lastReadingTime = sensorSeries[sensorSeries.length - 1]?.time ?? "";
    if (!lastReadingTime || state.recorded_at > lastReadingTime) {
      sensorSeries.push({
        time: state.recorded_at,
        label: formatLagosTime(state.recorded_at),
        airTemp: state.air_temperature !== null ? round1(state.air_temperature) : null,
        airHumidity: state.air_humidity !== null ? round1(state.air_humidity) : null,
        soilMoisture: state.soil_moisture !== null ? round1(state.soil_moisture) : null,
        fanActive: state.fan_active,
        humidifierActive: state.humidifier_active,
        heatingActive: state.heating_indicator_active,
      });
    }
  }

  const { logs, notifications } = buildLabLogsAndAlerts({
    labName: greenhouse.name,
    deviceId,
    connectionStatus: status?.connection_status ?? "never_connected",
    lastSeenAt: status?.last_seen_at ?? state?.recorded_at ?? null,
    airTemp,
    rh,
    soilMoisture,
    desiredTemp,
    desiredHumidity,
    tempControlEnabled,
    humidityControlEnabled,
    appliedTemp,
    appliedHumidity,
    configSynced,
    fanActive: state?.fan_active ?? null,
    humidifierActive: state?.humidifier_active ?? null,
    heatingActive: state?.heating_indicator_active ?? null,
    readings,
  });

  const modules: LabModule[] = primary
    ? [
      buildTemperatureModule({ device: primary, config, state, readings, online }),
      buildHumidityModule({ device: primary, config, state, readings, online }),
      buildSoilModule({ device: primary, state, readings, online }),
    ]
    : [];

  const connectionStatus = status?.connection_status ?? "never_connected";
  const note = primary
    ? `${primary.device_name}${primary.device_location ? ` · ${primary.device_location}` : ""} · ${connectionStatus}`
    : "No device registered for this greenhouse.";

  return {
    id: greenhouse.id,
    deviceId,
    cropProfile: greenhouse.description ?? "Crop not set",
    optimalMinC,
    optimalMaxC,
    cropHeatMaxC,
    coldNightC,
    optimalLabel,
    name: greenhouse.name,
    location: primary?.device_location ?? greenhouse.name,
    mode,
    connectionStatus,
    wifiRssi: heartbeat?.wifi_rssi ?? null,
    firmwareVersion: heartbeat?.firmware_version ?? null,
    uptimeSeconds: heartbeat?.uptime_seconds ?? null,
    bufferedReadings: heartbeat?.buffered_readings ?? null,
    tempControlEnabled,
    humidityControlEnabled,
    desiredTemp,
    tempHysteresis,
    desiredHumidity,
    humidityHysteresis,
    appliedTemp,
    appliedHumidity,
    fanActive: state?.fan_active ?? null,
    humidifierActive: state?.humidifier_active ?? null,
    heatingActive: state?.heating_indicator_active ?? null,
    configSynced,
    note,
    health,
    airTemp,
    rh,
    soilMoisture,
    soilEc,
    soilPh,
    soilNpk,
    soilTemp,
    lastHeartbeat: status?.last_seen_at ?? state?.recorded_at ?? null,
    dewPoint,
    dewGap,
    fungalRisk: fungal.risk,
    fungalLevel: fungal.level,
    fungalDrivers: fungal.drivers,
    timeToTrouble,
    nowcast60m,
    stats,
    trend: numericTrend(readings, "air_temperature"),
    sensorSeries,
    logs,
    notifications,
    modules,
  };
}

export async function getGreenhouses() {
  const { data: gh, error } = await supabase.from("greenhouses").select("*");
  if (error) throw error;
  return gh;
}

export async function getLabs(): Promise<Lab[]> {
  const since = new Date(Date.now() - HISTORY_MS).toISOString();

  const [
    { data: greenhouses, error: greenhousesError },
    { data: devices, error: devicesError },
    { data: configs, error: configsError },
    { data: states, error: statesError },
    { data: statuses, error: statusesError },
    { data: heartbeats, error: heartbeatsError },
  ] = await Promise.all([
    supabase.from("greenhouses").select("*"),
    supabase.from("devices").select("*"),
    supabase.from("device_configurations").select("*"),
    supabase.from("device_state").select("*"),
    supabase.from("device_status").select("*"),
    supabase.from("device_heartbeats").select("*"),
  ]);

  if (greenhousesError) throw greenhousesError;
  if (devicesError) throw devicesError;
  if (configsError) throw configsError;
  if (statesError) throw statesError;
  if (statusesError) throw statusesError;
  if (heartbeatsError) throw heartbeatsError;
  if (!greenhouses.length) return [];

  const readingsByDevice = new Map<string, ReadingRow[]>();
  await Promise.all(
    devices.map(async (device) => {
      const { data, error } = await supabase
        .from("sensor_readings")
        .select("*")
        .eq("device_id", device.device_id)
        .gte("recorded_at", since)
        .order("recorded_at", { ascending: false })
        .limit(1500);
      if (error) throw error;
      readingsByDevice.set(device.device_id, data);
    }),
  );

  const configByDevice = new Map<string, ConfigRow>();
  for (const config of configs) configByDevice.set(config.device_id, config);

  const stateByDevice = new Map<string, StateRow>();
  for (const state of states) stateByDevice.set(state.device_id, state);

  const statusByDevice = new Map<string, DeviceStatusRow>();
  for (const status of statuses) {
    if (status.device_id) statusByDevice.set(status.device_id, status);
  }

  const heartbeatByDevice = new Map<string, HeartbeatRow>();
  for (const hb of heartbeats) heartbeatByDevice.set(hb.device_id, hb);

  return greenhouses.map((greenhouse) =>
    toLab(
      greenhouse,
      devices.filter((device) => device.greenhouse_id === greenhouse.id),
      configByDevice,
      stateByDevice,
      statusByDevice,
      heartbeatByDevice,
      readingsByDevice,
    ),
  );
}
