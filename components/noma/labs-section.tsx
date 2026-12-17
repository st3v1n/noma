"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { LogRow } from "@/components/noma/advisory-section";
import {
  FintechComposedBarLineChart,
  FintechMultiAreaChart,
  FintechSemiArcGauge,
} from "@/components/noma/charts";
import { InfoTip } from "@/components/noma/info-tip";
import {
  M3eAccordion,
  M3eButton,
  M3eExpansionPanel,
  M3eHeading,
  M3eIconButton,
  M3eLinearProgressIndicator,
  M3eLoadingIndicator,
  M3eShape,
  M3eSwitch,
  NomaIcon,
} from "@/components/noma/m3e";
import { useScans } from "@/components/noma/scan-store";
import type {
  Lab,
  LabModule,
  ModuleStatus,
  ScanRecord,
} from "@/types/lab";
import {
  computeInsideDewPoint,
  computeInsideVpdKpa,
  type WeatherBundle,
} from "@/lib/weather";

export type LabView = "report" | "doctor";

function statusLabel(status: ModuleStatus) {
  if (status === "active") return "Active";
  if (status === "advisory") return "Advisory";
  if (status === "offline") return "Disconnected";
  return "Ready";
}

function moduleIconName(icon: LabModule["icon"]) {
  if (icon === "water") return "water_drop";
  if (icon === "camera") return "photo_camera";
  if (icon === "heat") return "local_fire_department";
  if (icon === "weather") return "cloud";
  if (icon === "soil") return "eco";
  return "thermostat";
}

const activeMorphShapes = [
  "4-leaf-clover",
  "12-sided-cookie",
  "flower",
  "8-leaf-clover",
  "7-sided-cookie",
  "puffy",
  "sunny",
  "soft-burst",
] as const;

function moduleShapeSeed(id: string, index: number) {
  let hash = index * 3;
  for (let i = 0; i < id.length; i += 1) {
    hash += id.charCodeAt(i);
  }
  return hash % activeMorphShapes.length;
}

function moduleShapeName(index: number) {
  return activeMorphShapes[index % activeMorphShapes.length];
}

function statIconName(index: number) {
  if (index === 0) return "thermostat";
  if (index === 1) return "water_drop";
  return "toys_fan";
}

function ModuleCard({
  index,
  module,
  onOpen,
  onReconnectSuccess,
  onToggleEnabled,
}: {
  index: number;
  module: LabModule;
  onOpen: (focus: "info" | "settings") => void;
  onReconnectSuccess: (moduleId: string) => void;
  onToggleEnabled: (moduleId: string, enabled: boolean) => void;
}) {
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    if (!connecting) return;
    const timer = window.setTimeout(() => {
      setConnecting(false);
      onReconnectSuccess(module.id);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [connecting, module.id, onReconnectSuccess]);

  const enabled = module.status === "active" || module.status === "advisory";
  const connection: "offline" | "connecting" | "connected" = connecting
    ? "connecting"
    : module.status === "offline"
      ? "offline"
      : "connected";
  const isBubblyActive = connection === "connected" && module.status === "active";
  const shapeSeed = moduleShapeSeed(module.id, index);

  return (
    <article
      aria-label={`${module.name}, ${statusLabel(module.status)}`}
      className={`noma-module-card noma-module-card-${module.status} ${connection === "connected" ? "noma-module-card-connected" : ""
        }`}
      onClick={() => onOpen("info")}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen("info");
        }
      }}
      role="button"
      tabIndex={0}
    >
      {isBubblyActive ? (
        <div aria-hidden="true" className="noma-module-bubbles">
          <span className="noma-bubble noma-bubble-1" />
          <span className="noma-bubble noma-bubble-2" />
          <span className="noma-bubble noma-bubble-3" />
        </div>
      ) : null}

      <div className="noma-module-card-head">
        <M3eShape
          className={`noma-module-card-shape ${isBubblyActive ? "noma-module-card-shape-active" : ""
            }`}
          name={moduleShapeName(shapeSeed)}
        >
          <NomaIcon
            filled={isBubblyActive}
            name={moduleIconName(module.icon)}
          />
        </M3eShape>

        <span className="noma-module-updated">{module.updated}</span>
      </div>

      <h4>{module.name}</h4>

      {connection !== "connected" ? (
        <>
          <div className="noma-module-offline-hero" aria-hidden="true">
            <NomaIcon name="wifi_off" />
          </div>

          <div className="noma-module-card-foot noma-module-card-foot-offline">
            <span className="noma-offline-label">
              {connecting ? "Connecting…" : "Disconnected"}
            </span>
            <div
              className="noma-reconnect-right"
              onClick={(event) => event.stopPropagation()}
            >
              <M3eButton
                aria-label={`Reconnect ${module.name}`}
                disabled={connecting}
                onClick={() => setConnecting(true)}
                size="small"
                variant="tonal"
              >
                {connecting ? (
                  <M3eLoadingIndicator
                    aria-label="Connecting"
                    className="noma-inline-loader"
                    slot="icon"
                  />
                ) : (
                  <NomaIcon name="refresh" slot="icon" />
                )}
                {connecting ? "Retrying" : "Refresh"}
              </M3eButton>
            </div>
          </div>
        </>
      ) : (
        <>
          <p>{module.detail}</p>

          <div className="noma-module-card-stats">
            {module.stats.slice(0, 3).map((stat, statIndex) => (
              <div key={stat.label}>
                <NomaIcon name={statIconName(statIndex)} />
                <span>{stat.label}</span>
                <strong>
                  {stat.value}
                  {stat.unit ? ` ${stat.unit}` : ""}
                </strong>
              </div>
            ))}
          </div>

          <div className="noma-module-card-foot">
            <span className="noma-connected">
              <NomaIcon name="wifi" />
              {module.deviceId}
              <InfoTip entryKey="connectivity" />
            </span>
            <span
              className="noma-module-switch"
              onClick={(event) => event.stopPropagation()}
            >
              <M3eSwitch
                aria-label={`${enabled ? "Disable" : "Enable"} ${module.name}`}
                checked={enabled}
                icons="selected"
                onChange={(event) => {
                  const el = event.currentTarget as HTMLElement & {
                    checked: boolean;
                  };
                  onToggleEnabled(module.id, el.checked);
                }}
              />
            </span>
            <button
              className="noma-more-button"
              onClick={(event) => {
                event.stopPropagation();
                onOpen("info");
              }}
              type="button"
            >
              More
              <NomaIcon name="chevron_right" />
            </button>
          </div>
        </>
      )}
    </article>
  );
}

function LabReportPanel({
  lab,
  weather,
}: {
  lab: Lab;
  weather: WeatherBundle | null;
}) {
  const [rankTab, setRankTab] = useState<"insights" | "device">("insights");
  const todayDay = weather
    ? (weather.days[weather.todayIndex] ?? weather.days[0])
    : null;
  const hasAir = lab.airTemp !== null && lab.rh !== null;
  const vpdIn = hasAir ? computeInsideVpdKpa(lab.airTemp!, lab.rh!) : null;
  const dewPtIn = hasAir ? computeInsideDewPoint(lab.airTemp!, lab.rh!) : null;
  const dewGapIn =
    hasAir && dewPtIn !== null
      ? Number((lab.airTemp! - dewPtIn).toFixed(1))
      : null;

  const labHeatLoad = todayDay
    ? todayDay.sunEnergyMJ > 22 && todayDay.tempMax > lab.cropHeatMaxC
      ? "High"
      : todayDay.sunEnergyMJ > 22 || todayDay.tempMax > lab.cropHeatMaxC
        ? "Medium"
        : "Low"
    : "--";
  const labColdNight = todayDay
    ? todayDay.tempMin <= lab.coldNightC
      ? `Flag (${todayDay.tempMin}°)`
      : `Safe (${todayDay.tempMin}°)`
    : "--";

  const ventOk =
    weather && dewPtIn !== null
      ? weather.current.dewPoint <= dewPtIn - 1 &&
      weather.current.temp >= lab.optimalMinC - 3 &&
      weather.current.temp <= lab.optimalMaxC + 3
      : null;

  const outsideGap = todayDay
    ? Number(
      Math.max(0, weather!.current.temp - weather!.current.dewPoint).toFixed(1),
    )
    : null;

  const kpiCards: {
    icon: string;
    label: string;
    value: string;
    pill: string;
    pillTone: "good" | "watch" | "nodata";
    nodata: boolean;
    tip: Parameters<typeof InfoTip>[0]["entryKey"];
  }[] = [
      {
        icon: "thermostat",
        label: "Indoor air",
        value: lab.airTemp !== null ? `${lab.airTemp}°C` : "--",
        pill: `Target ${lab.optimalMinC}–${lab.optimalMaxC}°`,
        pillTone: lab.airTemp === null ? "nodata" : "good",
        nodata: lab.airTemp === null,
        tip: "air_temp_in",
      },
      {
        icon: "water_drop",
        label: "Inside VPD · RH",
        value: vpdIn !== null ? `${vpdIn} kPa` : "--",
        pill: lab.rh !== null ? `${lab.rh}% RH` : "No reading",
        pillTone: vpdIn === null ? "nodata" : "good",
        nodata: vpdIn === null,
        tip: "vpd_in",
      },
      {
        icon: "cloud",
        label: "Outside now",
        value: weather ? `${weather.current.temp.toFixed(1)}°C` : "--",
        pill: weather ? `DP ${weather.current.dewPoint}°` : "No feed",
        pillTone: weather ? "good" : "nodata",
        nodata: !weather,
        tip: "temp_out",
      },
      {
        icon: "eco",
        label: "Soil moisture",
        value: lab.soilMoisture !== null ? `${lab.soilMoisture}%` : "--",
        pill: todayDay ? `ET₀ ${todayDay.et0} mm` : "No reading",
        pillTone: lab.soilMoisture === null ? "nodata" : "good",
        nodata: lab.soilMoisture === null,
        tip: "soil_moisture",
      },
    ];

  const funnelStages = [
    {
      label: "Outside",
      pct: weather ? Math.min(100, Math.round((weather.current.rh / 100) * 100)) : 0,
      val: weather ? `${weather.current.rh}% RH` : "--",
      color: "#84cc16",
    },
    {
      label: "Dew gap",
      pct: outsideGap !== null ? Math.min(100, Math.round((outsideGap / 15) * 100)) : 0,
      val: dewGapIn !== null ? `${dewGapIn}°C` : outsideGap !== null ? `${outsideGap}°C out` : "--",
      color: "#3b82f6",
    },
    {
      label: "Disease",
      pct: todayDay ? todayDay.diseaseScore : 0,
      val: todayDay ? `${todayDay.diseaseScore}%` : "--",
      color: "#a855f7",
    },
    {
      label: "Soil",
      pct: lab.soilMoisture ?? 0,
      val: lab.soilMoisture !== null ? `${lab.soilMoisture}%` : "--",
      color: "#ec4899",
    },
  ];

  const semiValue =
    lab.fungalRisk !== null ? lab.fungalRisk : (todayDay?.diseaseScore ?? null);
  const semiSegments = todayDay
    ? [
      { color: "#84cc16", weight: Math.max(20, 40) },
      { color: "#3b82f6", weight: Math.max(15, 30) },
      { color: "#a855f7", weight: Math.max(15, 20) },
      { color: "#ec4899", weight: Math.max(10, 10) },
    ]
    : [
      { color: "#dce2dc", weight: 40 },
      { color: "#dce2dc", weight: 30 },
      { color: "#dce2dc", weight: 30 },
    ];

  const uptimeLabel =
    lab.uptimeSeconds === null
      ? "--"
      : lab.uptimeSeconds >= 3600
        ? `${(lab.uptimeSeconds / 3600).toFixed(1)} h`
        : `${Math.max(1, Math.round(lab.uptimeSeconds / 60))} min`;

  const rssiScore =
    lab.wifiRssi === null
      ? 0
      : Math.max(12, Math.min(96, Math.round((lab.wifiRssi + 100) * 1.6)));

  const rankedRows =
    rankTab === "insights"
      ? [
        {
          icon: "air",
          label: "Vent window",
          val: ventOk === null ? (weather ? "Needs in" : "--") : ventOk ? "Open OK" : "Hold",
          pct: ventOk ? 82 : weather ? 48 : 0,
          tip: "vent_window" as const,
        },
        {
          icon: "wb_sunny",
          label: "Lab heat load",
          val: labHeatLoad,
          pct: labHeatLoad === "High" ? 86 : labHeatLoad === "Medium" ? 56 : todayDay ? 28 : 0,
          tip: "heat_load" as const,
        },
        {
          icon: "water_drop",
          label: "Water demand",
          val: todayDay ? `${todayDay.waterDemand} (${todayDay.et0}mm)` : "--",
          pct: todayDay ? Math.min(95, Math.round((todayDay.et0 / 7) * 100)) : 0,
          tip: "water_demand" as const,
        },
        {
          icon: "thermostat",
          label: `Cold night (${lab.coldNightC}°)`,
          val: labColdNight,
          pct: todayDay ? (todayDay.coldNight ? 80 : 30) : 0,
          tip: "cold_night" as const,
        },
        {
          icon: "warning",
          label: "Storm watch",
          val: weather ? (weather.insights.stormWatch ? "Warn" : "Clear") : "--",
          pct: weather ? (weather.insights.stormWatch ? 88 : 22) : 0,
          tip: "storm_watch" as const,
        },
      ]
      : [
        {
          icon: "wifi",
          label: "Wi-Fi signal",
          val: lab.wifiRssi !== null ? `${lab.wifiRssi} dBm` : "--",
          pct: rssiScore,
          tip: "connectivity" as const,
        },
        {
          icon: "schedule",
          label: "Node uptime",
          val: uptimeLabel,
          pct: lab.uptimeSeconds !== null ? 72 : 0,
          tip: "connectivity" as const,
        },
        {
          icon: "check_circle",
          label: "Config handshake",
          val: lab.configSynced ? "Synced" : "Pending",
          pct: lab.configSynced ? 90 : 42,
          tip: "sync" as const,
        },
        {
          icon: "toys_fan",
          label: "Relay outputs",
          val:
            [
              lab.fanActive ? "Fan" : null,
              lab.humidifierActive ? "Mist" : null,
              lab.heatingActive ? "Heat" : null,
            ]
              .filter(Boolean)
              .join(" · ") || "Idle",
          pct:
            lab.fanActive || lab.humidifierActive || lab.heatingActive ? 78 : 24,
          tip: "outputs" as const,
        },
        {
          icon: "memory",
          label: "Firmware · buffer",
          val: `v${lab.firmwareVersion ?? "--"} · ${lab.bufferedReadings ?? 0}q`,
          pct: lab.firmwareVersion ? 64 : 0,
          tip: "connectivity" as const,
        },
      ];

  return (
    <section className="noma-lab-panel noma-fin-report">
      {/* Row 1: Fintech 4 KPI Tiles */}
      <div className="noma-fin-kpi-row">
        {kpiCards.map((card) => (
          <div
            className={`noma-fin-kpi-card ${card.nodata ? "noma-card-nodata" : ""}`}
            key={card.label}
          >
            <span className="noma-fin-kpi-icon">
              <NomaIcon name={card.icon} />
            </span>
            <span className="noma-stat-label-row noma-fin-kpi-label">
              {card.label} <InfoTip entryKey={card.tip} />
            </span>
            <div className="noma-fin-kpi-valrow">
              <strong>{card.value}</strong>
              <span className={`noma-fin-pill noma-fin-pill-${card.pillTone}`}>
                {card.pill}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Row 2: Analytic 3-Card Trio (Cascade Funnel | Semi-Arc Pressure Gauge | Ranked Proportional Bars) */}
      <div className="noma-fin-trio">
        <div className="noma-fin-card">
          <div className="noma-fin-card-head">
            <div>
              <span className="noma-stat-label-row noma-fin-card-title">
                Climate cascade <InfoTip entryKey="vent_window" />
              </span>
              <strong>
                {lab.optimalMinC}–{lab.optimalMaxC} °C
              </strong>
            </div>
            <span className="noma-fin-pill noma-fin-pill-good">{lab.cropProfile.split("·")[0]}</span>
          </div>

          <div className="noma-fin-funnel">
            {funnelStages.map((stage) => (
              <div className="noma-fin-funnel-col" key={stage.label}>
                <div
                  className="noma-fin-funnel-block"
                  style={{
                    height: `${Math.max(26, stage.pct)}%`,
                    background: stage.val === "--" ? "#e2e6e2" : stage.color,
                    color: stage.val === "--" ? "#67726b" : "#ffffff",
                  }}
                >
                  <span>{stage.val}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="noma-fin-funnel-legend">
            {funnelStages.map((stage) => (
              <div key={stage.label}>
                <span className="noma-fin-legend-dot" style={{ background: stage.color }} />
                <small>{stage.label}</small>
              </div>
            ))}
          </div>
        </div>

        <div className={`noma-fin-card ${semiValue === null ? "noma-card-nodata" : ""}`}>
          <div className="noma-fin-card-head">
            <div>
              <span className="noma-stat-label-row noma-fin-card-title">
                {lab.fungalRisk !== null ? "Fungal risk" : "Outside disease"}{" "}
                <InfoTip entryKey={lab.fungalRisk !== null ? "fungal_risk" : "disease_pressure"} />
              </span>
              <strong>{todayDay ? todayDay.diseaseLevel : "--"}</strong>
            </div>
            <span className="noma-fin-pill noma-fin-pill-good">
              {todayDay ? `Wet ${todayDay.leafWetChance}%` : "No feed"}
            </span>
          </div>

          <FintechSemiArcGauge
            label="Disease pressure breakdown"
            segments={semiSegments}
            sublabel={lab.fungalRisk !== null ? "Fungal risk" : "Disease pressure"}
            value={semiValue}
          />

          <div className="noma-fin-arc-legend">
            <span>
              <i style={{ background: "#84cc16" }} /> Leaf wet 40%
            </span>
            <span>
              <i style={{ background: "#3b82f6" }} /> RH 30%
            </span>
            <span>
              <i style={{ background: "#a855f7" }} /> Rain hrs 30%
            </span>
          </div>
        </div>

        <div className="noma-fin-card">
          <div className="noma-fin-tabs-row">
            <button
              className={rankTab === "insights" ? "noma-fin-tab-active" : ""}
              onClick={() => setRankTab("insights")}
              type="button"
            >
              Insights
            </button>
            <button
              className={rankTab === "device" ? "noma-fin-tab-active" : ""}
              onClick={() => setRankTab("device")}
              type="button"
            >
              Device health
            </button>
            <span className="noma-fin-tab-meta">
              {lab.deviceId}
            </span>
          </div>

          <div className="noma-fin-ranked-list">
            {rankedRows.map((row) => (
              <div className="noma-fin-ranked-row" key={row.label}>
                <span
                  className="noma-fin-ranked-fill"
                  style={{ width: `${row.pct}%` }}
                />
                <div className="noma-fin-ranked-content">
                  <NomaIcon name={row.icon} />
                  <span>
                    {row.label} <InfoTip entryKey={row.tip} />
                  </span>
                  <strong>{row.val}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3: Two Composed & Multi-Area Charts */}
      <div className="noma-fin-bottom-charts">
        <div className="noma-fin-card">
          <div className="noma-fin-card-head">
            <div>
              <span className="noma-stat-label-row noma-fin-card-title">
                24h Dew margin · Outside °C <InfoTip entryKey="condensation" />
              </span>
              <strong>
                {weather ? `${weather.current.temp.toFixed(1)}°C out` : "--"}
              </strong>
            </div>
            <span className="noma-fin-pill noma-fin-pill-watch">2.5° risk line</span>
          </div>

          <FintechComposedBarLineChart hourly={todayDay?.hourly ?? []} />

          <div className="noma-fin-chart-foot">
            <div>
              <span>
                <i style={{ background: "#84cc16" }} /> Dew gap
              </span>
              <strong>{outsideGap !== null ? `${outsideGap}°C` : "--"}</strong>
            </div>
            <div>
              <span>
                <i style={{ background: "#3b82f6" }} /> Outside dew pt
              </span>
              <strong>{weather ? `${weather.current.dewPoint}°C` : "--"}</strong>
            </div>
          </div>
        </div>

        <div className="noma-fin-card">
          <div className="noma-fin-card-head">
            <div>
              <span className="noma-stat-label-row noma-fin-card-title">
                {lab.sensorSeries.length >= 2
                  ? "Live indoor sensor trend · °C / RH%"
                  : "Microclimate envelope"}{" "}
                <InfoTip entryKey="air_temp_in" />
              </span>
              <strong>
                Target {lab.desiredTemp ?? lab.optimalMaxC}°C ·{" "}
                {lab.sensorSeries.length >= 2
                  ? `${lab.sensorSeries.length} live pts`
                  : todayDay
                    ? `${todayDay.sunEnergyMJ} MJ`
                    : "--"}
              </strong>
            </div>
            <span className="noma-fin-pill noma-fin-pill-good">
              {lab.sensorSeries.length >= 2 ? lab.deviceId : lab.name}
            </span>
          </div>

          <FintechMultiAreaChart
            bandMaxC={lab.optimalMaxC}
            desiredHumidity={lab.desiredHumidity}
            hourly={todayDay?.hourly ?? []}
            sensorSeries={lab.sensorSeries}
          />

          <div className="noma-fin-chart-foot noma-fin-chart-foot-3">
            <div>
              <span>
                <i style={{ background: "#84cc16" }} /> Crop ceiling
              </span>
              <strong>{lab.optimalMaxC}°C</strong>
            </div>
            <div>
              <span>
                <i style={{ background: "#3b82f6" }} /> Outside max
              </span>
              <strong>{todayDay ? `${todayDay.tempMax}°C` : "--"}</strong>
            </div>
            <div>
              <span>
                <i style={{ background: "#a855f7" }} /> Dew point
              </span>
              <strong>{weather ? `${weather.current.dewPoint}°C` : "--"}</strong>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function DoctorCameraContent({
  onScanDetail,
  onScanHistory,
}: {
  onScanDetail: (scan: ScanRecord) => void;
  onScanHistory: () => void;
}) {
  const { scans, submitting, submitScan } = useScans();
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<{
    name: string;
    type: "image" | "video";
    url: string;
    blob: Blob;
    mime: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    const url = preview?.url;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [preview]);

  function pickFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    setPreview({
      name: file.name,
      type: file.type.startsWith("image/") ? "image" : "video",
      url: URL.createObjectURL(file),
      blob: file,
      mime: file.type || "image/jpeg",
    });
    event.target.value = "";
  }

  async function startRecording() {
    setError("");
    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setError("Camera access is not available in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: true,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const mime = recorder.mimeType || "video/webm";
        const blob = new Blob(chunksRef.current, { type: mime });
        setPreview({
          name: "Recorded leaf clip",
          type: "video",
          url: URL.createObjectURL(blob),
          blob,
          mime,
        });
        setRecording(false);
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      };
      recorder.start();
      setRecording(true);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Camera permission was denied.",
      );
    }
  }

  function stopRecording() {
    recorderRef.current?.stop();
  }

  function analyze() {
    if (!preview) return;
    const file = new File([preview.blob], preview.name, { type: preview.mime });
    void submitScan(file);
  }

  return (
    <div className="noma-doctor-white-body">
      <div className="noma-mobile-capture-bar">
        <button
          className={`noma-mobile-action-tile ${recording ? "noma-mobile-action-live" : ""
            }`}
          onClick={recording ? stopRecording : startRecording}
          type="button"
        >
          <span className="noma-mobile-tile-icon">
            <NomaIcon name={recording ? "stop" : "videocam"} />
          </span>
          <div>
            <strong>{recording ? "Stop clip" : "Live camera"}</strong>
            <small>
              {recording ? "Capturing 1 fps clip…" : "Scan leaf video"}
            </small>
          </div>
        </button>

        <button
          className="noma-mobile-action-tile"
          onClick={() => fileInputRef.current?.click()}
          type="button"
        >
          <span className="noma-mobile-tile-icon">
            <NomaIcon name="photo_camera" />
          </span>
          <div>
            <strong>Library photo</strong>
            <small>800 px leaf frame</small>
          </div>
        </button>

        <input
          accept="image/*,video/*"
          className="noma-hidden-file-input"
          onChange={pickFile}
          ref={fileInputRef}
          type="file"
        />
      </div>

      {recording ? (
        <div className="noma-live-cam-box">
          <video
            autoPlay
            className="noma-media-preview"
            muted
            playsInline
            ref={videoRef}
          />
          <div className="noma-recording-pill">
            <i />
            <span>Recording live</span>
            <M3eLinearProgressIndicator mode="indeterminate" variant="wavy" />
          </div>
        </div>
      ) : null}

      {preview ? (
        <div className="noma-live-cam-box">
          <div className="noma-media-selected-head">
            <strong>{preview.name}</strong>
            <span className="noma-camera-ready-tag">Ready to analyze</span>
          </div>
          {preview.type === "image" ? (
            <div
              aria-label={preview.name}
              className="noma-media-preview"
              role="img"
              style={{ backgroundImage: `url(${preview.url})` }}
            />
          ) : (
            <video className="noma-media-preview" controls src={preview.url} />
          )}
          <div className="noma-analyze-row">
            <M3eButton disabled={submitting} onClick={analyze} variant="filled">
              {submitting ? (
                <M3eLoadingIndicator
                  aria-label="Analyzing"
                  className="noma-inline-loader"
                  slot="icon"
                />
              ) : (
                <NomaIcon name="send" slot="icon" />
              )}
              {submitting ? "Analyzing…" : "Analyze leaf"}
            </M3eButton>
            <M3eButton
              disabled={submitting}
              onClick={() => setPreview(null)}
              variant="text"
            >
              Discard
            </M3eButton>
          </div>
        </div>
      ) : null}

      {error ? (
        <p className="noma-camera-error">
          <NomaIcon name="error" />
          <span>{error}</span>
        </p>
      ) : null}

      <section className="noma-scan-history-container">
        <div className="noma-section-head noma-section-head-inline">
          <h3>Scan history</h3>
          <M3eButton onClick={onScanHistory} size="small" variant="text">
            View all
            <NomaIcon name="chevron_right" slot="trailing-icon" />
          </M3eButton>
        </div>

        <div className="noma-scan-history">
          {scans.map((scan) => {
            const isProcessing = scan.status === "processing";
            const isError = scan.status === "error";
            return (
              <article
                className={`noma-scan-thumb-card ${
                  isProcessing ? "noma-scan-thumb-processing" : ""
                } ${isError ? "noma-scan-thumb-error" : ""}`}
                key={scan.id}
                onClick={() => {
                  if (!isProcessing) onScanDetail(scan);
                }}
                onKeyDown={(event) => {
                  if (isProcessing) return;
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onScanDetail(scan);
                  }
                }}
                role={isProcessing ? undefined : "button"}
                tabIndex={isProcessing ? -1 : 0}
              >
                <div
                  className={
                    scan.thumbUrl
                      ? "noma-scan-thumb-media noma-scan-thumb-photo"
                      : `noma-scan-thumb-media noma-scan-art-${scan.id}`
                  }
                  style={
                    scan.thumbUrl
                      ? {
                          backgroundImage: `url(${scan.thumbUrl})`,
                          backgroundSize: "cover",
                          backgroundPosition: "center",
                        }
                      : undefined
                  }
                >
                  {scan.thumbUrl ? null : (
                    <svg
                      aria-hidden="true"
                      className="noma-scan-leaf-svg"
                      viewBox="0 0 160 220"
                    >
                      <path
                        d="M80 28 C126 52, 134 118, 82 178 C32 118, 36 56, 80 28 Z"
                        fill="rgba(255,255,255,0.22)"
                      />
                      <path
                        d="M80 44 L80 176 M80 86 L108 72 M80 118 L52 104 M80 136 L106 122"
                        stroke="rgba(255,255,255,0.34)"
                        strokeLinecap="round"
                        strokeWidth="2.5"
                      />
                    </svg>
                  )}
                  <span className="noma-scan-thumb-scrim" />
                  {isProcessing ? (
                    <span className="noma-scan-processing-pill">
                      <M3eLoadingIndicator
                        aria-label="Processing scan"
                        className="noma-inline-loader"
                      />
                      <span>Processing…</span>
                    </span>
                  ) : (
                    <span className="noma-scan-thumb-info-pill">
                      <NomaIcon name={isError ? "error" : "info"} />
                    </span>
                  )}
                  <div className="noma-scan-thumb-overlay">
                    <strong>{scan.crop}</strong>
                    <span>{isProcessing ? "Scoring leaf…" : scan.date}</span>
                  </div>
                </div>
                <div className="noma-scan-thumb-meta">
                  <strong>
                    {isProcessing
                      ? "Analyzing"
                      : isError
                        ? "Scan failed"
                        : scan.finding}
                  </strong>
                  <span>{isProcessing ? "…" : scan.confidence}</span>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function LabDoctorPanel({
  onScanDetail,
  onScanHistory,
}: {
  onScanDetail: (scan: ScanRecord) => void;
  onScanHistory: () => void;
}) {
  const [source, setSource] = useState<"camera" | "drone">("camera");

  return (
    <section className="noma-lab-panel">
      <div className="noma-source-shell">
        {/* Big top source choice tabs whose selected card merges seamlessly into the white stage below */}
        <div className="noma-source-grid">
          <button
            className={`noma-source-card noma-source-card-camera ${source === "camera" ? "noma-source-tab-active" : ""
              }`}
            onClick={() => setSource("camera")}
            type="button"
          >
            <M3eShape className="noma-source-big-shape" name="4-leaf-clover">
              <NomaIcon filled={source === "camera"} name="photo_camera" />
            </M3eShape>
            <strong>Phone camera</strong>
            <small>Live clip or leaf photo scan</small>
            <NomaIcon
              className="noma-source-chevron"
              name={
                source === "camera" ? "keyboard_arrow_down" : "chevron_right"
              }
            />
          </button>

          <button
            className={`noma-source-card noma-source-card-drone ${source === "drone" ? "noma-source-tab-active" : ""
              }`}
            onClick={() => setSource("drone")}
            type="button"
          >
            <M3eShape className="noma-source-big-shape" name="hexagon">
              <NomaIcon name="flight" />
            </M3eShape>
            <strong>Drone</strong>
            <small>Aerial thermal rig not paired</small>
            <span className="noma-source-unavailable">Soon</span>
          </button>
        </div>

        <div
          className={`noma-doctor-connected-stage ${source === "camera" ? "noma-stage-from-left" : "noma-stage-from-right"
            }`}
        >
          {source === "camera" ? (
            <DoctorCameraContent
              onScanDetail={onScanDetail}
              onScanHistory={onScanHistory}
            />
          ) : (
            <div className="noma-drone-panel">
              <NomaIcon name="flight" />
              <div>
                <strong>Thermal drone rig not paired</strong>
                <p>
                  Aerial sweep is outside v1 hardware scope. Switch to Phone
                  camera to capture and score leaf frames.
                </p>
              </div>
              <M3eButton
                onClick={() => setSource("camera")}
                size="small"
                variant="tonal"
              >
                Use phone camera
              </M3eButton>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function LabsSection({
  configBanner,
  labs,
  labView,
  weather,
  onAddLab,
  onAddModule,
  onModule,
  onOpenLog,
  onReconnectSuccess,
  onScanDetail,
  onScanHistory,
  onToggleLabAuto,
  onToggleModuleEnabled,
  selectedLabId,
  setLabView,
  setSelectedLabId,
}: {
  configBanner: { tone: "ok" | "pending" | "error"; text: string } | null;
  labs: Lab[];
  labView: LabView | null;
  weather: WeatherBundle | null;
  onAddLab: () => void;
  onAddModule: (lab: Lab) => void;
  onModule: (lab: Lab, module: LabModule, focus: "info" | "settings") => void;
  onOpenLog: (lab: Lab) => void;
  onReconnectSuccess: (labId: string, moduleId: string) => void;
  onScanDetail: (scan: ScanRecord) => void;
  onScanHistory: () => void;
  onToggleLabAuto: (lab: Lab, enabled: boolean) => void;
  onToggleModuleEnabled: (
    labId: string,
    moduleId: string,
    enabled: boolean,
  ) => void;
  selectedLabId: string;
  setLabView: (view: LabView | null) => void;
  setSelectedLabId: (id: string) => void;
}) {
  const selectedLab = labs.find((lab) => lab.id === selectedLabId) ?? labs[0];
  const tabsRef = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  const [feedTab, setFeedTab] = useState<"report" | "notifications" | null>(null);
  const scanCount = useScans().scans.length;

  const hasIndoorData = selectedLab.airTemp !== null && selectedLab.rh !== null;
  const vpdInside = hasIndoorData
    ? computeInsideVpdKpa(selectedLab.airTemp!, selectedLab.rh!)
    : null;
  const isLabActive = selectedLab.mode === "active";
  const isLabOffline = selectedLab.mode === "offline";
  const hasStormAlert = Boolean(weather?.insights.stormWatch);
  const combinedNotifications =
    hasStormAlert && weather
      ? [
        {
          id: "storm-watch-alert",
          level: "warning" as const,
          title: "Storm or high gusts in next 48h",
          detail: weather.insights.stormDetail,
          source: "Weather guard",
          lab: selectedLab.name,
          time: "Forecast",
        },
        ...selectedLab.notifications,
      ]
      : selectedLab.notifications;
  const visibleFeed =
    feedTab === "report"
      ? selectedLab.logs
      : feedTab === "notifications"
        ? combinedNotifications
        : [];
  const stickyShape = isLabOffline
    ? "square"
    : isLabActive
      ? "soft-burst"
      : "4-leaf-clover";

  useEffect(() => {
    const onScroll = () => {
      const top = tabsRef.current?.getBoundingClientRect().top ?? 1;
      setCompact(top <= 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section className="noma-block noma-labs-container" id="labs">
      <div className="noma-labs-workspace-head">
        <div>
          <M3eHeading emphasized level={2} size="small" variant="headline">
            Greenhouse sensors &amp; labs
          </M3eHeading>
          <p>
            Indoor ESP32 sensors, crop bands, personalized weather report &amp;
            Plant Doctor
          </p>
        </div>
        <M3eButton onClick={onAddLab} size="small" variant="tonal">
          <NomaIcon name="add" slot="icon" />
          Add lab
        </M3eButton>
      </div>

      <div
        className={`noma-lab-tabs ${compact ? "noma-lab-tabs-compact" : ""}`}
        ref={tabsRef}
      >
        {labs.map((lab) => {
          const active = lab.id === selectedLab.id;
          return (
            <button
              className={`noma-lab-tab ${active ? `noma-lab-tab-active noma-lab-tab-${lab.mode}` : ""
                }`}
              key={lab.id}
              onClick={() => setSelectedLabId(lab.id)}
              type="button"
            >
              <span>{lab.name}</span>
              {active ? <NomaIcon name="keyboard_arrow_down" /> : null}
            </button>
          );
        })}
      </div>

      <section className={`noma-lab-detail noma-lab-detail-${selectedLab.mode}`}>
        <div className="noma-lab-detail-head">
          <div>
            <h3>{selectedLab.name}</h3>
            <p>
              {selectedLab.location} · {selectedLab.cropProfile} ·{" "}
              {selectedLab.optimalLabel}
            </p>
          </div>
          <div className="noma-lab-head-actions">
            <M3eIconButton
              aria-label={`Settings for ${selectedLab.name}`}
              onClick={() =>
                selectedLab.modules[0] &&
                onModule(selectedLab, selectedLab.modules[0], "settings")
              }
              variant="tonal"
            >
              <NomaIcon name="settings" />
            </M3eIconButton>
          </div>
        </div>

        <div
          className={`noma-lab-summary-line ${!hasIndoorData ? "noma-card-nodata" : ""
            }`}
        >
          <span>{selectedLab.note}</span>
          <div className="noma-lab-mini-stats">
            <span>
              <small className="noma-stat-label-row">
                Air <InfoTip entryKey="air_temp_in" />
              </small>
              <strong>
                {selectedLab.airTemp !== null ? `${selectedLab.airTemp}°C` : "--"}
              </strong>
            </span>
            <span>
              <small className="noma-stat-label-row">
                RH <InfoTip entryKey="rh_in" />
              </small>
              <strong>
                {selectedLab.rh !== null ? `${selectedLab.rh}%` : "--"}
              </strong>
            </span>
            <span>
              <small className="noma-stat-label-row">
                VPD in <InfoTip entryKey="vpd_in" />
              </small>
              <strong>{vpdInside !== null ? `${vpdInside} kPa` : "--"}</strong>
            </span>
            <span>
              <small className="noma-stat-label-row">
                Soil <InfoTip entryKey="soil_moisture" />
              </small>
              <strong>
                {selectedLab.soilMoisture !== null
                  ? `${selectedLab.soilMoisture}%`
                  : "--"}
              </strong>
            </span>
          </div>
        </div>

        {configBanner ? (
          <div className={`noma-sync-toast noma-sync-toast-${configBanner.tone}`}>
            <NomaIcon
              name={
                configBanner.tone === "error"
                  ? "warning"
                  : configBanner.tone === "pending"
                    ? "schedule"
                    : "check_circle"
              }
            />
            <span>{configBanner.text}</span>
          </div>
        ) : null}

        <section
          aria-label="Sensor control & live hardware modules"
          className={`noma-advisory-unit ${feedTab ? "noma-advisory-expanded" : ""
            } ${isLabActive ? "noma-advisory-is-active" : ""}`}
        >
          <div className="noma-advisory-carousel">
            <div className="noma-advisory-sticky-card">
              <M3eShape
                className={`noma-advisory-blob ${isLabActive ? "noma-advisory-blob-live" : ""
                  }`}
                name={stickyShape}
              >
                <NomaIcon
                  filled={isLabActive}
                  name={
                    isLabOffline
                      ? "wifi_off"
                      : isLabActive
                        ? "toys_fan"
                        : "eco"
                  }
                />
              </M3eShape>

              <div className="noma-advisory-title-group">
                <h2>
                  {isLabOffline
                    ? "Offline"
                    : isLabActive
                      ? "Active control"
                      : "Advisory only"}
                </h2>
                <small className="noma-advisory-sync-meta">
                  {selectedLab.deviceId} ·{" "}
                  {selectedLab.configSynced
                    ? "Synced with ESP32"
                    : "Pending device apply"}
                </small>
                <label className="noma-mode-switch-label">
                  <M3eSwitch
                    aria-label={
                      isLabActive
                        ? "Turn sensor automation off (advisory only)"
                        : "Turn sensor automation on (active control)"
                    }
                    checked={isLabActive}
                    disabled={isLabOffline}
                    icons="both"
                    onChange={(event) => {
                      const el = event.currentTarget as HTMLElement & {
                        checked: boolean;
                      };
                      onToggleLabAuto(selectedLab, el.checked);
                    }}
                  />
                  <span>
                    {isLabOffline
                      ? "Reconnect node"
                      : isLabActive
                        ? "On · Controlling relays"
                        : "Off · Sensors only"}
                  </span>
                </label>
              </div>
            </div>

            {selectedLab.modules.map((module, index) => (
              <ModuleCard
                index={index}
                key={module.id}
                module={module}
                onOpen={(focus) => onModule(selectedLab, module, focus)}
                onReconnectSuccess={(moduleId) =>
                  onReconnectSuccess(selectedLab.id, moduleId)
                }
                onToggleEnabled={(moduleId, enabled) =>
                  onToggleModuleEnabled(selectedLab.id, moduleId, enabled)
                }
              />
            ))}

            <button
              className="noma-module-add"
              onClick={() => onAddModule(selectedLab)}
              type="button"
            >
              <M3eShape className="noma-add-shape" name="4-leaf-clover">
                <NomaIcon name="add" />
              </M3eShape>
              <span>Add module</span>
            </button>
          </div>

          <div className="noma-advisory-split">
            <button
              className={`noma-conjoined-btn noma-conjoined-left ${feedTab === "report" ? "noma-conjoined-active" : ""
                }`}
              onClick={() =>
                setFeedTab((cur) => (cur === "report" ? null : "report"))
              }
              type="button"
            >
              <NomaIcon name="analytics" />
              <div>
                <strong>Report log</strong>
                <span>{selectedLab.logs.length} device &amp; sensor events</span>
              </div>
              <NomaIcon
                className="noma-conjoined-arrow"
                name={
                  feedTab === "report"
                    ? "keyboard_arrow_up"
                    : "keyboard_arrow_down"
                }
              />
            </button>

            <button
              className={`noma-conjoined-btn noma-conjoined-right ${feedTab === "notifications" ? "noma-conjoined-active" : ""
                } ${hasStormAlert ? "noma-conjoined-alert-tone" : ""}`}
              onClick={() =>
                setFeedTab((cur) =>
                  cur === "notifications" ? null : "notifications",
                )
              }
              type="button"
            >
              <NomaIcon name={hasStormAlert ? "warning" : "notifications"} />
              <div>
                <strong>Notifications</strong>
                <span>
                  {combinedNotifications.length > 0
                    ? `${combinedNotifications.length} active checks`
                    : "All clear · inside bounds"}
                </span>
              </div>
              <NomaIcon
                className="noma-conjoined-arrow"
                name={
                  feedTab === "notifications"
                    ? "keyboard_arrow_up"
                    : "keyboard_arrow_down"
                }
              />
            </button>
          </div>

          {feedTab ? (
            <div className="noma-advisory-continuity-drawer">
              <div className="noma-advisory-feed-head">
                <span>
                  {feedTab === "report"
                    ? "Live telemetry & config transitions"
                    : "Thresholds, sync & field watches"}
                </span>
                <M3eButton
                  onClick={() => onOpenLog(selectedLab)}
                  size="small"
                  variant="text"
                >
                  Full sheet
                </M3eButton>
              </div>
              <div className="noma-log-list">
                {visibleFeed.length > 0 ? (
                  visibleFeed.map((log) => <LogRow key={log.id} log={log} />)
                ) : (
                  <p className="noma-collapsed-note">
                    No alerts or pending sync warnings on {selectedLab.name}.
                  </p>
                )}
              </div>
            </div>
          ) : null}
        </section>

        <M3eAccordion className="noma-lab-accordion">
          <M3eExpansionPanel
            onClosing={() => {
              if (labView === "report") setLabView(null);
            }}
            onOpening={() => setLabView("report")}
            open={labView === "report"}
          >
            <div className="noma-accordion-header" slot="header">
              <NomaIcon name="monitoring" />
              <span>Report</span>
              <small>
                {selectedLab.fungalRisk !== null
                  ? `Risk ${selectedLab.fungalRisk}/100`
                  : "Risk --"}{" "}
                ·{" "}
                {weather
                  ? `Out ${weather.current.temp.toFixed(0)}°C`
                  : "No weather"}
              </small>
            </div>
            {labView === "report" ? (
              <LabReportPanel
                key={selectedLab.id}
                lab={selectedLab}
                weather={weather}
              />
            ) : null}
          </M3eExpansionPanel>

          <M3eExpansionPanel
            onClosing={() => {
              if (labView === "doctor") setLabView(null);
            }}
            onOpening={() => setLabView("doctor")}
            open={labView === "doctor"}
          >
            <div className="noma-accordion-header" slot="header">
              <NomaIcon name="photo_camera" />
              <span>Doctor</span>
              <small>{scanCount} leaf scans · camera ready</small>
            </div>
            {labView === "doctor" ? (
              <LabDoctorPanel
                onScanDetail={onScanDetail}
                onScanHistory={onScanHistory}
              />
            ) : null}
          </M3eExpansionPanel>
        </M3eAccordion>
      </section>
    </section>
  );
}
