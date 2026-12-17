"use client";

import { useCallback, useEffect, useState } from "react";
import { AskPanel } from "@/components/noma/ask-dock";
import { DrawerRouter, type DrawerState } from "@/components/noma/drawers";
import { LabsSection, type LabView } from "@/components/noma/labs-section";
import { M3eFab, M3eTheme, NomaIcon } from "@/components/noma/m3e";
import { Greeting, WeatherSection } from "@/components/noma/weather-section";
import { ScanProvider } from "@/components/noma/scan-store";
import type { Lab, LabMode } from "@/types/lab";
import type { WeatherBundle } from "@/lib/weather";

type NavId = "overview" | "labs" | "doctor";

const navItems: { id: NavId; label: string; icon: string }[] = [
  { id: "overview", label: "Overview", icon: "monitoring" },
  { id: "labs", label: "Labs", icon: "science" },
  { id: "doctor", label: "Doctor", icon: "photo_camera" },
];

function scrollToId(id: string) {
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function withDerived(lab: Lab): Lab {
  const temp = lab.modules.find((m) => m.kind === "temperature");
  const hum = lab.modules.find((m) => m.kind === "humidity");
  const offline = temp?.status === "offline" || hum?.status === "offline";
  const active = Boolean(temp?.enabled || hum?.enabled);
  const mode: LabMode = offline ? "offline" : active ? "active" : "advisory";
  if (!temp) return { ...lab, mode };
  const hyst = temp.hysteresis ?? 1;
  const optimalMinC = Number((temp.target - hyst).toFixed(1));
  const optimalMaxC = Number((temp.target + hyst).toFixed(1));
  return {
    ...lab,
    mode,
    optimalMinC,
    optimalMaxC,
    cropHeatMaxC: Number((optimalMaxC + 2).toFixed(1)),
    coldNightC: Number((optimalMinC - 6).toFixed(1)),
    optimalLabel: `${optimalMinC}–${optimalMaxC} °C · ${hum?.target ?? 70}% RH`,
  };
}

function BottomDock({
  active,
  askOpen,
  onNavigate,
  onToggleAsk,
}: {
  active: NavId;
  askOpen: boolean;
  onNavigate: (id: NavId) => void;
  onToggleAsk: () => void;
}) {
  return (
    <div className="noma-bottom-dock">
      <nav aria-label="Primary" className="noma-bottom-nav">
        {navItems.map((item) => {
          const isActive = active === item.id;
          return (
            <button
              aria-label={item.label}
              className={isActive ? "noma-nav-active" : ""}
              key={item.id}
              onClick={() => onNavigate(item.id)}
              type="button"
            >
              <NomaIcon filled={isActive} name={item.icon} />
              {isActive ? <span>{item.label}</span> : null}
            </button>
          );
        })}
      </nav>

      {/* Separated Ask NOMA FAB outside the navigation pill */}
      <M3eFab
        aria-label={askOpen ? "Close Ask NOMA" : "Open Ask NOMA"}
        className="noma-ask-fab"
        extended
        onClick={onToggleAsk}
        size="medium"
        variant={askOpen ? "primary-container" : "primary"}
      >
        <NomaIcon filled name={askOpen ? "close" : "star_shine"} />
        <span slot="label">{askOpen ? "Close" : "Ask NOMA"}</span>
      </M3eFab>
    </div>
  );
}

export function NomaDashboard({ initialLabs }: { initialLabs: Lab[] }) {
  const [labsState, setLabsState] = useState<Lab[]>(initialLabs);
  const [weather, setWeather] = useState<WeatherBundle | null>(null);
  const [drawer, setDrawer] = useState<DrawerState>(null);
  const [selectedLabId, setSelectedLabId] = useState(initialLabs[0]?.id ?? "");
  const [labView, setLabView] = useState<LabView | null>(null);
  const [activeNav, setActiveNav] = useState<NavId>("overview");
  const [askOpen, setAskOpen] = useState(false);
  const [configBanner, setConfigBanner] = useState<{
    tone: "ok" | "pending" | "error";
    text: string;
  } | null>(null);

  const refreshLabs = useCallback(async () => {
    try {
      const res = await fetch("/api/labs", { cache: "no-store" });
      if (!res.ok) return;
      const payload = (await res.json()) as { labs?: Lab[] };
      if (Array.isArray(payload.labs) && payload.labs.length > 0) {
        setLabsState((current) => {
          const freshById = new Map(payload.labs!.map((l) => [l.id, l]));
          const merged = payload.labs!.slice();
          for (const existing of current) {
            if (!freshById.has(existing.id)) {
              merged.push(existing);
            }
          }
          return merged;
        });
      }
    } catch {
      /* Keep last known telemetry during transient network drops */
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void refreshLabs();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [refreshLabs]);

  useEffect(() => {
    if (!configBanner || configBanner.tone !== "ok") return;
    const timer = window.setTimeout(() => setConfigBanner(null), 4000);
    return () => window.clearTimeout(timer);
  }, [configBanner]);

  async function persistDeviceConfig(
    deviceId: string,
    patch: Record<string, boolean | number>,
  ) {
    setConfigBanner({
      tone: "pending",
      text: `Sending desired config to ${deviceId}…`,
    });
    try {
      const res = await fetch("/api/device-config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId, ...patch }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        ok?: boolean;
      };
      if (!res.ok || !json.ok) {
        setConfigBanner({
          tone: "error",
          text: json.error ?? `Config write failed (${res.status})`,
        });
        return;
      }
      setConfigBanner({
        tone: "ok",
        text: `Saved to device_configurations (${deviceId}) · ESP32 applies on next poll`,
      });
      await refreshLabs();
    } catch {
      setConfigBanner({
        tone: "error",
        text: "Network error writing device_configurations",
      });
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/weather")
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { bundle?: WeatherBundle | null } | null) => {
        if (active && payload?.bundle) {
          setWeather(payload.bundle);
        }
      })
      .catch(() => {
        /* Stay in honest null/no-data pale state if offline */
      });
    return () => {
      active = false;
    };
  }, []);

  const activeLab =
    labsState.find((lab) => lab.id === selectedLabId) ?? labsState[0];
  const close = () => setDrawer(null);

  function openWeather(initialDate?: string) {
    setDrawer({ kind: "weather", initialDate });
  }

  function navigate(id: NavId) {
    setActiveNav(id);
    if (id === "overview") scrollToId("top");
    if (id === "labs") {
      setLabView(null);
      scrollToId("labs");
    }
    if (id === "doctor") {
      setLabView("doctor");
      scrollToId("labs");
    }
  }

  function openLabReport(id: string) {
    setSelectedLabId(id);
    setLabView("report");
    scrollToId("labs");
  }

  function handleReconnectSuccess(labId: string, moduleId: string) {
    setLabsState((current) =>
      current.map((lab) => {
        if (lab.id !== labId) return lab;
        const modules = lab.modules.map((mod) =>
          mod.id === moduleId
            ? {
              ...mod,
              status:
                mod.kind === "soil" || !mod.enabled
                  ? ("advisory" as const)
                  : ("active" as const),
              updated: "Just now",
            }
            : mod,
        );
        return withDerived({ ...lab, modules });
      }),
    );
  }

  function handleToggleLabAuto(targetLab: Lab, enabled: boolean) {
    setLabsState((current) =>
      current.map((lab) => {
        if (lab.id !== targetLab.id) return lab;
        const modules = lab.modules.map((mod) => {
          if (mod.kind === "soil") return mod;
          return {
            ...mod,
            enabled,
            status:
              lab.mode === "offline"
                ? ("offline" as const)
                : enabled
                  ? ("active" as const)
                  : ("advisory" as const),
            updated: "Syncing…",
          };
        });
        return withDerived({
          ...lab,
          tempControlEnabled: enabled,
          humidityControlEnabled: enabled,
          configSynced: false,
          modules,
        });
      }),
    );

    void persistDeviceConfig(targetLab.deviceId, {
      temperature_control_enabled: enabled,
      humidity_control_enabled: enabled,
    });
  }

  function handleToggleModuleEnabled(
    labId: string,
    moduleId: string,
    enabled: boolean,
  ) {
    const targetLab = labsState.find((l) => l.id === labId);
    const targetMod = targetLab?.modules.find((m) => m.id === moduleId);

    setLabsState((current) =>
      current.map((lab) => {
        if (lab.id !== labId) return lab;
        const modules = lab.modules.map((mod) => {
          if (mod.id !== moduleId) return mod;
          if (mod.kind === "soil") return mod;
          return {
            ...mod,
            enabled,
            status:
              mod.status === "offline"
                ? ("offline" as const)
                : enabled
                  ? ("active" as const)
                  : ("advisory" as const),
            updated: "Syncing…",
          };
        });
        return withDerived({
          ...lab,
          configSynced: false,
          tempControlEnabled:
            targetMod?.kind === "temperature" ? enabled : lab.tempControlEnabled,
          humidityControlEnabled:
            targetMod?.kind === "humidity" ? enabled : lab.humidityControlEnabled,
          modules,
        });
      }),
    );

    if (targetLab && targetMod && targetMod.kind !== "soil") {
      void persistDeviceConfig(
        targetLab.deviceId,
        targetMod.kind === "temperature"
          ? { temperature_control_enabled: enabled }
          : { humidity_control_enabled: enabled },
      );
    }
  }

  function handleAddModuleSubmit(labId: string, name: string, kind: string) {
    const lower = kind.toLowerCase();
    const moduleKind = lower.includes("soil")
      ? ("soil" as const)
      : lower.includes("water") || lower.includes("irrig")
        ? ("humidity" as const)
        : ("temperature" as const);
    const icon =
      moduleKind === "soil"
        ? ("soil" as const)
        : moduleKind === "humidity"
          ? ("water" as const)
          : ("climate" as const);
    setLabsState((current) =>
      current.map((lab) => {
        if (lab.id !== labId) return lab;
        return withDerived({
          ...lab,
          modules: [
            ...lab.modules,
            {
              id: `mod-${Date.now()}`,
              deviceId: lab.deviceId,
              name: name || "Aux sensor",
              detail: kind || "Environmental module",
              status: "ready" as const,
              kind: moduleKind,
              metric: "Target",
              target: moduleKind === "temperature" ? 25 : 70,
              hysteresis: 2,
              appliedTarget: null,
              enabled: false,
              reading: "--",
              readingUnit: moduleKind === "temperature" ? "°C" : "%",
              updated: "Just added",
              icon,
              stats: [
                { label: "Status", value: "Ready" },
                { label: "Reading", value: "--" },
                { label: "Mode", value: lab.mode },
              ],
              trend: [0, 0, 0, 0, 0, 0, 0],
              note: "Module registered in lab workspace.",
            },
          ],
        });
      }),
    );
  }

  function handleSaveModuleTarget(
    labId: string,
    moduleId: string,
    nextTarget: number,
    nextHysteresis: number,
    enabled: boolean,
  ) {
    const targetLab = labsState.find((l) => l.id === labId);
    const targetMod = targetLab?.modules.find((m) => m.id === moduleId);

    setLabsState((current) =>
      current.map((lab) => {
        if (lab.id !== labId) return lab;
        const modules = lab.modules.map((mod) => {
          if (mod.id !== moduleId) return mod;
          const isSoil = mod.kind === "soil";
          return {
            ...mod,
            target: nextTarget,
            hysteresis: nextHysteresis,
            enabled: isSoil ? false : enabled,
            status: isSoil
              ? mod.status
              : enabled
                ? ("active" as const)
                : ("advisory" as const),
            updated: "Syncing…",
            stats: mod.stats.map((stat) =>
              stat.label === "Target"
                ? { ...stat, value: String(nextTarget) }
                : stat,
            ),
          };
        });
        return withDerived({
          ...lab,
          configSynced: false,
          desiredTemp:
            targetMod?.kind === "temperature" ? nextTarget : lab.desiredTemp,
          tempHysteresis:
            targetMod?.kind === "temperature" ? nextHysteresis : lab.tempHysteresis,
          tempControlEnabled:
            targetMod?.kind === "temperature" ? enabled : lab.tempControlEnabled,
          desiredHumidity:
            targetMod?.kind === "humidity" ? nextTarget : lab.desiredHumidity,
          humidityHysteresis:
            targetMod?.kind === "humidity"
              ? nextHysteresis
              : lab.humidityHysteresis,
          humidityControlEnabled:
            targetMod?.kind === "humidity" ? enabled : lab.humidityControlEnabled,
          modules,
        });
      }),
    );

    if (targetLab && targetMod && targetMod.kind !== "soil") {
      void persistDeviceConfig(
        targetLab.deviceId,
        targetMod.kind === "temperature"
          ? {
              desired_temperature: nextTarget,
              temperature_hysteresis: nextHysteresis,
              temperature_control_enabled: enabled,
            }
          : {
              desired_humidity: nextTarget,
              humidity_hysteresis: nextHysteresis,
              humidity_control_enabled: enabled,
            },
      );
    }
  }

  function handleAddLabSubmit(name: string, location: string) {
    const cleanName = name || `Lab ${labsState.length + 1}`;
    const cleanLocation = location || "New greenhouse bay";
    const id = `lab-${Date.now()}`;
    const deviceId = `GH00000${labsState.length + 1}`;
    const newLab: Lab = {
      id,
      deviceId,
      cropProfile: "Tomato · Default",
      optimalMinC: 18,
      optimalMaxC: 26,
      cropHeatMaxC: 28,
      coldNightC: 12,
      optimalLabel: "Advisory · 18–26 °C",
      name: cleanName,
      location: `${cleanLocation} · ${deviceId}`,
      mode: "advisory",
      note: "Awaiting first ESP32 telemetry heartbeat.",
      health: "Awaiting telemetry",
      airTemp: null,
      rh: null,
      soilMoisture: null,
      soilEc: null,
      soilPh: null,
      soilNpk: null,
      soilTemp: null,
      lastHeartbeat: null,
      connectionStatus: "offline",
      wifiRssi: null,
      firmwareVersion: null,
      uptimeSeconds: null,
      bufferedReadings: null,
      tempControlEnabled: false,
      humidityControlEnabled: false,
      desiredTemp: 22,
      tempHysteresis: 4,
      desiredHumidity: 70,
      humidityHysteresis: 3,
      appliedTemp: null,
      appliedHumidity: null,
      fanActive: null,
      humidifierActive: null,
      heatingActive: null,
      configSynced: true,
      dewPoint: "--",
      dewGap: "--",
      fungalRisk: null,
      fungalLevel: "Pending",
      fungalDrivers: ["No RH history - sensor feed not configured"],
      timeToTrouble: "--",
      nowcast60m: "--",
      sensorSeries: [],
      logs: [
        {
          id: `${id}-created`,
          level: "info",
          title: "Lab registered in workspace",
          detail: `Waiting for ${deviceId} telemetry heartbeat in Supabase.`,
          source: deviceId,
          lab: cleanName,
          time: "Now",
        },
      ],
      notifications: [],
      stats: [
        { label: "Air", value: "--", delta: "Waiting", state: "offline" },
        { label: "Humidity", value: "--", delta: "Waiting", state: "offline" },
        { label: "Soil", value: "--", delta: "Waiting", state: "offline" },
      ],
      trend: [0, 0, 0, 0, 0, 0, 0],
      modules: [
        {
          id: `${id}-temperature`,
          deviceId,
          name: "Temperature control",
          detail: "Sensors awaiting pairing",
          status: "ready",
          kind: "temperature",
          metric: "Temperature target",
          target: 22,
          hysteresis: 4,
          appliedTarget: null,
          enabled: false,
          reading: "--",
          readingUnit: "°C",
          updated: "Pending",
          icon: "climate",
          stats: [
            { label: "Target", value: "22", unit: "°C (±4°)" },
            { label: "Now", value: "--", unit: "°C" },
            { label: "Fan", value: "--" },
          ],
          trend: [0, 0, 0, 0, 0, 0, 0],
          note: "Ready to link ESP32 telemetry.",
        },
        {
          id: `${id}-humidity`,
          deviceId,
          name: "Humidity control",
          detail: "Sensors awaiting pairing",
          status: "ready",
          kind: "humidity",
          metric: "Humidity target",
          target: 70,
          hysteresis: 3,
          appliedTarget: null,
          enabled: false,
          reading: "--",
          readingUnit: "%",
          updated: "Pending",
          icon: "water",
          stats: [
            { label: "Target", value: "70", unit: "% (±3%)" },
            { label: "Now", value: "--", unit: "%" },
            { label: "Humidifier", value: "--" },
          ],
          trend: [0, 0, 0, 0, 0, 0, 0],
          note: "Ready to link ESP32 telemetry.",
        },
        {
          id: `${id}-soil`,
          deviceId,
          name: "Soil & root zone",
          detail: "Sensors awaiting pairing",
          status: "ready",
          kind: "soil",
          metric: "Soil moisture",
          target: 0,
          appliedTarget: null,
          enabled: false,
          reading: "--",
          readingUnit: "%",
          updated: "Pending",
          icon: "soil",
          stats: [
            { label: "Moisture", value: "--", unit: "%" },
            { label: "EC / pH", value: "--" },
            { label: "NPK", value: "--" },
          ],
          trend: [0, 0, 0, 0, 0, 0, 0],
          note: "Ready to link ESP32 telemetry.",
        },
      ],
    };
    setLabsState((current) => [...current, newLab]);
    setSelectedLabId(id);
    setLabView(null);
  }

  if (!labsState.length) {
    return (
      <M3eTheme
        color="#4CAF50"
        motion="expressive"
        scheme="light"
        strongFocus
        variant="vibrant"
      >
        <div className="noma-root">
          <main className="noma-main">
            <section className="noma-hero" id="top">
              <Greeting weather={weather} />
              <WeatherSection
                onOpenWeather={openWeather}
                weather={weather}
              />
            </section>
            <section className="noma-block">
              <p>
                No greenhouses found. Add one in Supabase and it will appear
                here.
              </p>
            </section>
          </main>
        </div>
      </M3eTheme>
    );
  }

  return (
    <ScanProvider>
      <M3eTheme
        color="#4CAF50"
        motion="expressive"
        scheme="light"
        strongFocus
        variant="vibrant"
      >
        <div
          className="noma-root"
          data-weather={weather?.current.icon ?? "unknown"}
        >
        <main className="noma-main">
          <section className="noma-hero" id="top">
            <Greeting weather={weather} />
            <WeatherSection
              onOpenWeather={openWeather}
              weather={weather}
            />
          </section>

          <LabsSection
            configBanner={configBanner}
            labs={labsState}
            labView={labView}
            onAddLab={() => setDrawer({ kind: "add-lab" })}
            onAddModule={(lab) => setDrawer({ kind: "add-module", lab })}
            onModule={(lab, module, focus) =>
              setDrawer({ kind: "module", lab, module, focus })
            }
            onOpenLog={(lab) => setDrawer({ kind: "actions", lab })}
            onReconnectSuccess={handleReconnectSuccess}
            onScanDetail={(scan) => setDrawer({ kind: "scan-detail", scan })}
            onScanHistory={() => setDrawer({ kind: "scan-history" })}
            onToggleLabAuto={handleToggleLabAuto}
            onToggleModuleEnabled={handleToggleModuleEnabled}
            selectedLabId={selectedLabId}
            setLabView={setLabView}
            setSelectedLabId={setSelectedLabId}
            weather={weather}
          />
        </main>

        {askOpen ? (
          <AskPanel
            activeLab={activeLab}
            onClose={() => setAskOpen(false)}
            onConfirmProposal={(labId, nextTempTarget, nextTempHysteresis) => {
              const targetLab = labsState.find((l) => l.id === labId);
              const climateMod = targetLab?.modules.find(
                (m) => m.kind === "temperature",
              );
              if (climateMod) {
                handleSaveModuleTarget(
                  labId,
                  climateMod.id,
                  nextTempTarget,
                  nextTempHysteresis,
                  true,
                );
              }
            }}
            onReport={() => openLabReport(selectedLabId)}
          />
        ) : null}

        <BottomDock
          active={activeNav}
          askOpen={askOpen}
          onNavigate={navigate}
          onToggleAsk={() => setAskOpen((current) => !current)}
        />

        <DrawerRouter
          close={close}
          onAddLabSubmit={handleAddLabSubmit}
          onAddModuleSubmit={handleAddModuleSubmit}
          onFocusSettings={() => {
            if (drawer?.kind === "module") {
              setDrawer({ ...drawer, focus: "settings" });
            }
          }}
          onReconnectSuccess={handleReconnectSuccess}
          onSaveModuleTarget={handleSaveModuleTarget}
          state={drawer}
          weather={weather}
        />
      </div>
      </M3eTheme>
    </ScanProvider>
  );
}
