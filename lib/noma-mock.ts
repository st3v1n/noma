import type { ScanRecord } from "@/types/lab";

export type LogLevel = "critical" | "warning" | "info" | "success";

export type LogEntry = {
  id: string;
  title: string;
  detail: string;
  time: string;
  level: LogLevel;
  source: string;
  lab: string;
};

export const greeting = {
  line: "Good morning.",
  date: "Tuesday, 15 December",
  location: "Jos · 9.9°N, 8.9°E",
};

export const weatherNow = {
  temperature: "31°",
  condition: "Partly cloudy",
  detail: "Feels like 33° · light harmattan wind · 12 km/h",
  rain: "10%",
  wind: "12 km/h",
  uv: "7 · High",
};

export const weatherForecast = [
  { period: "Today", high: 31, low: 22, icon: "sun", rain: "10%" },
  { period: "Wed", high: 30, low: 21, icon: "cloud-sun", rain: "15%" },
  { period: "Thu", high: 29, low: 20, icon: "cloud", rain: "35%" },
  { period: "Fri", high: 27, low: 20, icon: "rain", rain: "60%" },
  { period: "Sat", high: 28, low: 21, icon: "cloud-sun", rain: "25%" },
  { period: "Sun", high: 30, low: 22, icon: "sun", rain: "10%" },
  { period: "Mon", high: 31, low: 23, icon: "sun", rain: "5%" },
  { period: "Week 2", high: 30, low: 21, icon: "cloud-sun", rain: "20%" },
  { period: "Week 3", high: 29, low: 20, icon: "cloud", rain: "30%" },
  { period: "Week 4", high: 30, low: 22, icon: "sun", rain: "15%" },
] as const;

export const logs: LogEntry[] = [
  {
    id: "l1",
    title: "Thermal camera heartbeat lost",
    detail: "Greenhouse A · GH000001-TH has no heartbeat for 3h (last seen 9:42am).",
    time: "12:48pm",
    level: "critical",
    source: "device_status",
    lab: "Greenhouse A",
  },
  {
    id: "l2",
    title: "Night dew-gap narrowing",
    detail: "Passive Poly Tunnel predicted to reach 78% RH after 9pm. Open side vents if outside dew point stays > 1 °C lower.",
    time: "11:10am",
    level: "warning",
    source: "Advisory engine",
    lab: "Passive Poly Tunnel",
  },
  {
    id: "l3",
    title: "Irrigate root zone by 4:30pm",
    detail: "Soil moisture trending down (42% vs 45% crop floor). EC steady at 1,420 µS/cm.",
    time: "9:35am",
    level: "info",
    source: "Recommendation",
    lab: "Greenhouse A",
  },
  {
    id: "l4",
    title: "Ventilation band synced",
    detail: "ESP32 GH000001 applied 25 °C / 70% RH target within 5s poll; fan held afternoon peak.",
    time: "8:12am",
    level: "success",
    source: "Active control",
    lab: "Greenhouse A",
  },
  {
    id: "l5",
    title: "Nursery Bench offline",
    detail: "GH000003 missed 3 heartbeat intervals (90s threshold). Buffered history will backfill on reconnect.",
    time: "7:40am",
    level: "critical",
    source: "device_status",
    lab: "Nursery Bench",
  },
  {
    id: "l6",
    title: "Plant Doctor leaf scan logged",
    detail: "Early blight (mild, 84% confidence) fused with Watch fungal risk. Confirm with an agronomist.",
    time: "7:05am",
    level: "info",
    source: "Plant Doctor",
    lab: "Greenhouse A",
  },
];

export const forecastSeries = [
  { date: new Date("2026-12-15T06:00:00"), indoor: 24, outdoor: 22, risk: 22 },
  { date: new Date("2026-12-15T09:00:00"), indoor: 26, outdoor: 25, risk: 24 },
  { date: new Date("2026-12-15T12:00:00"), indoor: 29, outdoor: 31, risk: 29 },
  { date: new Date("2026-12-15T15:00:00"), indoor: 30, outdoor: 32, risk: 34 },
  { date: new Date("2026-12-15T18:00:00"), indoor: 28, outdoor: 28, risk: 38 },
  { date: new Date("2026-12-15T21:00:00"), indoor: 25, outdoor: 24, risk: 35 },
  { date: new Date("2026-12-16T00:00:00"), indoor: 23, outdoor: 21, risk: 31 },
  { date: new Date("2026-12-16T03:00:00"), indoor: 22, outdoor: 20, risk: 28 },
] as const;

export const diseaseData = [
  { label: "Healthy", value: 72, color: "#4CAF50" },
  { label: "Early blight", value: 14, color: "#D7A13F" },
  { label: "Leaf spot", value: 9, color: "#8BC34A" },
  { label: "Uncertain", value: 5, color: "#9AA89C" },
];

export const accuracyLeads = [
  { lead: "+15 min", modelMae: "0.3 °C", baselineMae: "0.5 °C" },
  { lead: "+60 min", modelMae: "0.7 °C", baselineMae: "1.2 °C" },
  { lead: "+3 h", modelMae: "1.1 °C", baselineMae: "2.1 °C" },
  { lead: "+6 h", modelMae: "1.6 °C", baselineMae: "2.9 °C" },
];

export const riskHeatmap = [
  {
    bin: 0,
    bins: [
      { bin: 0, count: 1, date: new Date("2026-12-15T00:00:00") },
      { bin: 1, count: 2, date: new Date("2026-12-15T03:00:00") },
      { bin: 2, count: 3, date: new Date("2026-12-15T06:00:00") },
      { bin: 3, count: 2, date: new Date("2026-12-15T09:00:00") },
      { bin: 4, count: 1, date: new Date("2026-12-15T12:00:00") },
      { bin: 5, count: 1, date: new Date("2026-12-15T15:00:00") },
      { bin: 6, count: 2, date: new Date("2026-12-15T18:00:00") },
    ],
  },
  {
    bin: 1,
    bins: [
      { bin: 0, count: 2, date: new Date("2026-12-16T00:00:00") },
      { bin: 1, count: 3, date: new Date("2026-12-16T03:00:00") },
      { bin: 2, count: 4, date: new Date("2026-12-16T06:00:00") },
      { bin: 3, count: 2, date: new Date("2026-12-16T09:00:00") },
      { bin: 4, count: 1, date: new Date("2026-12-16T12:00:00") },
      { bin: 5, count: 2, date: new Date("2026-12-16T15:00:00") },
      { bin: 6, count: 3, date: new Date("2026-12-16T18:00:00") },
    ],
  },
  {
    bin: 2,
    bins: [
      { bin: 0, count: 1, date: new Date("2026-12-17T00:00:00") },
      { bin: 1, count: 1, date: new Date("2026-12-17T03:00:00") },
      { bin: 2, count: 2, date: new Date("2026-12-17T06:00:00") },
      { bin: 3, count: 3, date: new Date("2026-12-17T09:00:00") },
      { bin: 4, count: 2, date: new Date("2026-12-17T12:00:00") },
      { bin: 5, count: 1, date: new Date("2026-12-17T15:00:00") },
      { bin: 6, count: 2, date: new Date("2026-12-17T18:00:00") },
    ],
  },
];

export const scanHistory: ScanRecord[] = [
  {
    id: "s1",
    crop: "Tomato · bay 3",
    date: "Today · 7:05am",
    finding: "Early blight",
    severity: "Mild",
    confidence: "84%",
    symptoms: "Concentric rings on two lower leaves.",
    action: "Prune lower affected leaves and increase morning airflow.",
    riskContext: "Fungal risk 31 (Watch)",
  },
  {
    id: "s2",
    crop: "Tomato · bay 1",
    date: "Yesterday",
    finding: "Leaf spot",
    severity: "Mild",
    confidence: "71%",
    symptoms: "Small dark necrotic flecks along leaf margins.",
    action: "Avoid overhead splash during 4:30pm irrigation.",
    riskContext: "Fungal risk 28 (Watch)",
  },
  {
    id: "s3",
    crop: "Pepper · nursery",
    date: "13 Dec",
    finding: "Healthy",
    severity: "None",
    confidence: "92%",
    symptoms: "Uniform chlorophyll tone, no lesions detected.",
    action: "Continue routine monitoring.",
    riskContext: "Fungal risk 18 (Low)",
  },
  {
    id: "s4",
    crop: "Tomato · bay 2",
    date: "12 Dec",
    finding: "Uncertain",
    severity: "Low",
    confidence: "58%",
    symptoms: "Mild chlorosis; insufficient frame sharpness.",
    action: "Rescan under daylight and confirm with an agronomist.",
    riskContext: "Fungal risk 24 (Low)",
  },
];
