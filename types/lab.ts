export type QuickStat = {
  label: string;
  value: string;
  unit?: string;
};

export type ModuleStatus = "active" | "advisory" | "offline" | "ready";

export type LabMode = "active" | "advisory" | "offline";

export type LabModuleKind = "temperature" | "humidity" | "soil";

export type LabLogLevel = "critical" | "warning" | "info" | "success";

export type LabLogEntry = {
  id: string;
  title: string;
  detail: string;
  time: string;
  level: LabLogLevel;
  source: string;
  lab: string;
};

export type SensorSeriesPoint = {
  time: string;
  label: string;
  airTemp: number | null;
  airHumidity: number | null;
  soilMoisture: number | null;
  fanActive: boolean;
  humidifierActive: boolean;
  heatingActive: boolean;
};

export type LabModule = {
  id: string;
  deviceId: string;
  name: string;
  detail: string;
  status: ModuleStatus;
  kind: LabModuleKind;
  metric: string;
  target: number;
  hysteresis?: number;
  appliedTarget: number | null;
  enabled: boolean;
  reading: string;
  readingUnit?: string;
  updated: string;
  icon: "climate" | "water" | "camera" | "heat" | "weather" | "soil";
  stats: QuickStat[];
  trend: number[];
  note: string;
};

export type LabStat = {
  label: string;
  value: string;
  unit?: string;
  delta: string;
  state: "good" | "watch" | "offline";
};

export type Lab = {
  id: string;
  deviceId: string;
  cropProfile: string;
  optimalMinC: number;
  optimalMaxC: number;
  cropHeatMaxC: number;
  coldNightC: number;
  optimalLabel: string;
  name: string;
  location: string;
  mode: LabMode;
  connectionStatus: string;
  wifiRssi: number | null;
  firmwareVersion: string | null;
  uptimeSeconds: number | null;
  bufferedReadings: number | null;
  tempControlEnabled: boolean;
  humidityControlEnabled: boolean;
  desiredTemp: number;
  tempHysteresis: number;
  desiredHumidity: number;
  humidityHysteresis: number;
  appliedTemp: number | null;
  appliedHumidity: number | null;
  fanActive: boolean | null;
  humidifierActive: boolean | null;
  heatingActive: boolean | null;
  configSynced: boolean;
  note: string;
  health: string;
  airTemp: number | null;
  rh: number | null;
  soilMoisture: number | null;
  soilEc: number | null;
  soilPh: number | null;
  soilNpk: string | null;
  soilTemp: number | null;
  lastHeartbeat: string | null;
  dewPoint: string;
  dewGap: string;
  fungalRisk: number | null;
  fungalLevel: "Low" | "Watch" | "High" | "Critical" | "Pending";
  fungalDrivers: string[];
  timeToTrouble: string;
  nowcast60m: string;
  stats: LabStat[];
  trend: number[];
  sensorSeries: SensorSeriesPoint[];
  logs: LabLogEntry[];
  notifications: LabLogEntry[];
  modules: LabModule[];
};

export type ScanStatus = "processing" | "done" | "error";

export type ScanRecord = {
  id: string;
  crop: string;
  date: string;
  finding: string;
  severity: string;
  confidence: string;
  symptoms: string;
  action: string;
  riskContext: string;
  status?: ScanStatus;
  thumbUrl?: string;
  source?: "camera" | "library";
};
