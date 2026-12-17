"use client";

import { useEffect, useState } from "react";
import { LogRow } from "@/components/noma/advisory-section";
import { InfoTip } from "@/components/noma/info-tip";
import {
  M3eButton,
  M3eFormField,
  M3eIconButton,
  M3eLinearProgressIndicator,
  M3eLoadingIndicator,
  M3eOption,
  M3eSelect,
  M3eShape,
  M3eSlider,
  M3eSliderThumb,
  M3eSwitch,
  NomaIcon,
} from "@/components/noma/m3e";
import { Drawer } from "@/components/noma/ui";
import { WeatherDrawerContent } from "@/components/noma/weather-section";
import { useScans } from "@/components/noma/scan-store";
import type {
  Lab,
  LabLogEntry,
  LabModule,
  ModuleStatus,
  ScanRecord,
} from "@/types/lab";
import type { WeatherBundle } from "@/lib/weather";

export type DrawerState =
  | { kind: "module"; lab: Lab; module: LabModule; focus?: "info" | "settings" }
  | { kind: "actions"; lab: Lab }
  | { kind: "add-lab" }
  | { kind: "add-module"; lab: Lab }
  | { kind: "scan-history" }
  | { kind: "scan-detail"; scan: ScanRecord }
  | { kind: "weather"; initialDate?: string }
  | null;

function statusLabel(status: ModuleStatus) {
  if (status === "active") return "Active";
  if (status === "advisory") return "Advisory";
  if (status === "offline") return "Disconnected";
  return "Ready";
}

function ModuleDrawerContent({
  lab,
  module,
  focus,
  onClose,
  onReconnectSuccess,
  onSaveTarget,
}: {
  lab: Lab;
  module: LabModule;
  focus: "info" | "settings";
  onClose: () => void;
  onReconnectSuccess: (labId: string, moduleId: string) => void;
  onSaveTarget: (
    labId: string,
    moduleId: string,
    nextTarget: number,
    nextHysteresis: number,
    enabled: boolean,
  ) => void;
}) {
  const irrigation = module.icon === "water" || module.icon === "soil";
  const initialTarget = module.target || (irrigation ? 70 : 25);
  const initialHyst = module.hysteresis ?? (irrigation ? 3 : 1);
  const [bandMin, setBandMin] = useState(
    Math.max(10, Number((initialTarget - initialHyst).toFixed(1))),
  );
  const [bandMax, setBandMax] = useState(
    Math.min(45, Number((initialTarget + initialHyst).toFixed(1))),
  );
  const [target, setTarget] = useState(initialTarget);
  const [enabled, setEnabled] = useState(module.enabled);
  const [applied, setApplied] = useState(lab.configSynced);
  const [reconnecting, setReconnecting] = useState(false);

  const offline = module.status === "offline";
  const sensorOnly = module.kind === "soil";

  useEffect(() => {
    if (!reconnecting) return;
    const timer = window.setTimeout(() => {
      setReconnecting(false);
      onReconnectSuccess(lab.id, module.id);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [lab.id, module.id, onReconnectSuccess, reconnecting]);

  const computedTarget = irrigation
    ? target
    : Number(((bandMin + bandMax) / 2).toFixed(1));
  const computedHyst = irrigation
    ? initialHyst
    : Math.max(0.5, Number((Math.abs(bandMax - bandMin) / 2).toFixed(1)));

  return (
    <div className={`noma-drawer-content noma-focus-${focus}`}>
      <div className="noma-drawer-intro">
        <div>
          <h3>{module.name}</h3>
          <p>
            {module.deviceId} · {module.detail} · {statusLabel(module.status)}
          </p>
        </div>
        <span className="noma-drawer-updated">Updated {module.updated}</span>
      </div>

      {offline ? (
        <section className="noma-offline-panel">
          <span className="noma-offline-icon">
            <NomaIcon name="wifi_off" />
          </span>
          <div>
            <h4>No heartbeat yet</h4>
            <p>
              NOMA keeps only the last known state. Reconnect before writing
              desired config to device_configurations.
            </p>
          </div>
          <div className="noma-offline-foot">
            <M3eButton
              disabled={reconnecting}
              onClick={() => setReconnecting(true)}
              size="small"
              variant={reconnecting ? "tonal" : "outlined"}
            >
              {reconnecting ? (
                <M3eLoadingIndicator
                  aria-label="Reconnecting"
                  className="noma-inline-loader"
                  slot="icon"
                />
              ) : (
                <NomaIcon name="refresh" slot="icon" />
              )}
              {reconnecting ? "Connecting…" : "Reconnect"}
            </M3eButton>
            <span>Last reading {module.updated}</span>
          </div>
        </section>
      ) : sensorOnly ? (
        <section className="noma-recommendation">
          <span className="noma-recommendation-icon">
            <NomaIcon name="monitoring" />
          </span>
          <div>
            <h4>Soil root-zone telemetry is read-only</h4>
            <p>
              EC, pH, N/P/K and root moisture inform climate &amp; watering advice.
              Automated valve actuators are outside v1 relay outputs.
            </p>
          </div>
        </section>
      ) : (
        <section className="noma-config">
          <div className="noma-config-head">
            <div>
              <h4>{irrigation ? module.metric : "Temperature band"}</h4>
              {!irrigation ? (
                <small className="noma-config-derived">
                  Target {computedTarget}°C · hysteresis ±{computedHyst}°C
                </small>
              ) : null}
            </div>
            <strong>
              {irrigation ? `${target}%` : `${bandMin}° – ${bandMax}°`}
            </strong>
          </div>

          {irrigation ? (
            <M3eSlider discrete labelled max={95} min={25} size="medium" step={1}>
              <M3eSliderThumb
                aria-label={module.metric}
                onInput={(event) => {
                  const thumb = event.currentTarget as HTMLElement & {
                    value: number | null;
                  };
                  if (typeof thumb.value === "number") {
                    setTarget(thumb.value);
                    setApplied(false);
                  }
                }}
                value={target}
              />
            </M3eSlider>
          ) : (
            <M3eSlider
              discrete
              labelled
              max={45}
              min={10}
              size="medium"
              step={0.5}
            >
              <M3eSliderThumb
                aria-label="Minimum temperature"
                onInput={(event) => {
                  const thumb = event.currentTarget as HTMLElement & {
                    value: number | null;
                  };
                  if (typeof thumb.value === "number") {
                    setBandMin(thumb.value);
                    setApplied(false);
                  }
                }}
                value={bandMin}
              />
              <M3eSliderThumb
                aria-label="Maximum temperature"
                onInput={(event) => {
                  const thumb = event.currentTarget as HTMLElement & {
                    value: number | null;
                  };
                  if (typeof thumb.value === "number") {
                    setBandMax(thumb.value);
                    setApplied(false);
                  }
                }}
                value={bandMax}
              />
            </M3eSlider>
          )}

          <div className="noma-config-row">
            <div>
              <strong>Control loop enabled</strong>
              <small className="noma-config-sub">
                ESP32 polls device_configurations every 5 seconds
              </small>
            </div>
            <M3eSwitch
              aria-label="Module enabled"
              checked={enabled}
              icons="both"
              onChange={(event) => {
                const el = event.currentTarget as HTMLElement & {
                  checked: boolean;
                };
                setEnabled(el.checked);
                setApplied(false);
              }}
            />
          </div>

          <div
            className={`noma-config-status ${
              applied ? "noma-config-synced" : "noma-config-pending"
            }`}
          >
            <NomaIcon name={applied ? "check_circle" : "schedule"} />
            <span>
              {applied
                ? "Synced · requested and applied device_state match."
                : "Pending · awaiting device_state.applied_* confirmation."}
            </span>
            <InfoTip entryKey="sync" />
          </div>
        </section>
      )}

      <section className="noma-drawer-section">
        <div className="noma-config-head">
          <h4>Telemetry &amp; firmware rules</h4>
          <InfoTip entryKey="outputs" />
        </div>
        <div className="noma-detail-grid">
          {module.stats.map((stat) => (
            <div key={stat.label}>
              <span>{stat.label}</span>
              <strong>
                {stat.value}
                {stat.unit ? ` ${stat.unit}` : ""}
              </strong>
            </div>
          ))}
        </div>
        <p className="noma-drawer-note">{module.note}</p>
      </section>

      <div className="noma-drawer-actions">
        <M3eButton
          disabled={offline || sensorOnly}
          onClick={() => {
            onSaveTarget(lab.id, module.id, computedTarget, computedHyst, enabled);
            setApplied(true);
            onClose();
          }}
          variant="filled"
        >
          Save to device
        </M3eButton>
        <M3eButton onClick={onClose} variant="text">
          Cancel
        </M3eButton>
      </div>
    </div>
  );
}

function LogDrawerContent({ lab }: { lab: Lab }) {
  const [filter, setFilter] = useState<"all" | "advisory" | "actions">("all");
  const allEntries: LabLogEntry[] = [...lab.notifications, ...lab.logs];
  const visible =
    filter === "advisory"
      ? allEntries.filter((log) => log.level === "info" || log.level === "warning")
      : filter === "actions"
        ? allEntries.filter((log) => log.level === "critical" || log.level === "success")
        : allEntries;

  return (
    <div className="noma-drawer-content">
      <div className="noma-log-toolbar">
        <M3eFormField variant="outlined">
          <label htmlFor="noma-log-filter" slot="label">
            Log view
          </label>
          <M3eSelect
            id="noma-log-filter"
            onChange={(event) => {
              const el = event.currentTarget as HTMLElement & {
                value: string | readonly string[] | null;
              };
              const val = Array.isArray(el.value) ? el.value[0] : el.value;
              if (val === "all" || val === "advisory" || val === "actions") {
                setFilter(val);
              }
            }}
            value={filter}
          >
            <M3eOption value="all">Advisory + actions</M3eOption>
            <M3eOption value="advisory">Advisory only</M3eOption>
            <M3eOption value="actions">Actions only</M3eOption>
          </M3eSelect>
        </M3eFormField>
        <span>{visible.length} entries</span>
      </div>
      <div className="noma-log-list noma-log-list-drawer">
        {visible.map((log) => (
          <LogRow key={log.id} log={log} />
        ))}
      </div>
    </div>
  );
}

function ScanHistoryDrawerContent() {
  const { scans } = useScans();
  return (
    <div className="noma-drawer-content">
      <div className="noma-scan-history noma-scan-history-drawer">
        {scans.map((scan, index) => {
          const isProcessing = scan.status === "processing";
          const isError = scan.status === "error";
          return (
            <article
              className={`noma-scan-card ${
                isProcessing ? "noma-scan-card-processing" : ""
              }`}
              key={scan.id}
            >
              {scan.thumbUrl ? (
                <span
                  className="noma-scan-thumb-shape noma-scan-thumb-photo"
                  style={{
                    backgroundImage: `url(${scan.thumbUrl})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }}
                />
              ) : (
                <M3eShape
                  className="noma-scan-thumb-shape"
                  name={index % 2 === 0 ? "4-sided-cookie" : "4-leaf-clover"}
                >
                  <NomaIcon
                    name={isProcessing ? "schedule" : isError ? "error" : "photo_camera"}
                  />
                </M3eShape>
              )}
              <div>
                <strong>
                  {isProcessing
                    ? `${scan.crop} · Analyzing…`
                    : `${scan.crop} · ${scan.finding} (${scan.severity})`}
                </strong>
                <span>
                  {isProcessing
                    ? "Plant Doctor is scoring this frame."
                    : `${scan.date} · ${scan.confidence} confidence · ${scan.riskContext}`}
                </span>
                {isProcessing ? (
                  <M3eLinearProgressIndicator
                    aria-label="Processing scan"
                    className="noma-scan-drawer-progress"
                    mode="indeterminate"
                    variant="wavy"
                  />
                ) : (
                  <>
                    <span>{scan.symptoms}</span>
                    <span>
                      Action: {scan.action} Confirm with an agronomist.
                    </span>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function ScanDetailDrawerContent({ scan }: { scan: ScanRecord }) {
  return (
    <div className="noma-drawer-content">
      {scan.thumbUrl ? (
        <div
          className="noma-scan-detail-hero"
          style={{
            backgroundImage: `url(${scan.thumbUrl})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <span className="noma-scan-thumb-scrim" />
          <div className="noma-scan-detail-hero-meta">
            <span>
              {scan.crop} · {scan.date}
            </span>
            <h3>
              {scan.finding} ({scan.confidence})
            </h3>
          </div>
        </div>
      ) : (
        <section className="noma-empty-state">
          <M3eShape className="noma-empty-shape" name="flower">
            <NomaIcon name="photo_camera" />
          </M3eShape>
          <h3>
            {scan.crop} · {scan.finding}
          </h3>
          <p>{scan.confidence} confidence</p>
        </section>
      )}

      <div className="noma-scan-scrim-facts">
        <div>
          <span>Severity</span>
          <strong>{scan.severity}</strong>
        </div>
        <div>
          <span>Greenhouse context</span>
          <strong>{scan.riskContext}</strong>
        </div>
      </div>

      <div className="noma-scan-scrim-block">
        <span>Observed symptoms</span>
        <p>{scan.symptoms}</p>
      </div>

      <div className="noma-scan-scrim-block noma-scan-scrim-action-box">
        <span>Recommended action</span>
        <p>{scan.action}</p>
      </div>

      <p className="noma-drawer-note">Confirm all detections with an agronomist.</p>
    </div>
  );
}

function EmptyStateDrawer({
  title,
  description,
  fields,
  onSubmit,
  onClose,
}: {
  title: string;
  description: string;
  fields: [string, string];
  onSubmit: (first: string, second: string) => void;
  onClose: () => void;
}) {
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");

  return (
    <div className="noma-drawer-content">
      <section className="noma-empty-state">
        <M3eShape className="noma-empty-shape" name="flower">
          <NomaIcon name="science" />
        </M3eShape>
        <h3>{title}</h3>
        <p>{description}</p>
      </section>
      <div className="noma-form-grid">
        <M3eFormField variant="outlined">
          <label htmlFor="noma-empty-field-1" slot="label">
            {fields[0]}
          </label>
          <input
            id="noma-empty-field-1"
            onChange={(event) => setFirst(event.target.value)}
            type="text"
            value={first}
          />
        </M3eFormField>
        <M3eFormField variant="outlined">
          <label htmlFor="noma-empty-field-2" slot="label">
            {fields[1]}
          </label>
          <input
            id="noma-empty-field-2"
            onChange={(event) => setSecond(event.target.value)}
            type="text"
            value={second}
          />
        </M3eFormField>
      </div>
      <div className="noma-drawer-actions">
        <M3eButton
          onClick={() => {
            onSubmit(first.trim(), second.trim());
            onClose();
          }}
          variant="filled"
        >
          Add
        </M3eButton>
        <M3eButton onClick={onClose} variant="text">
          Cancel
        </M3eButton>
      </div>
    </div>
  );
}

export function DrawerRouter({
  close,
  state,
  weather,
  onAddLabSubmit,
  onAddModuleSubmit,
  onReconnectSuccess,
  onSaveModuleTarget,
  onFocusSettings,
}: {
  close: () => void;
  state: DrawerState;
  weather: WeatherBundle | null;
  onAddLabSubmit: (name: string, location: string) => void;
  onAddModuleSubmit: (labId: string, name: string, kind: string) => void;
  onReconnectSuccess: (labId: string, moduleId: string) => void;
  onSaveModuleTarget: (
    labId: string,
    moduleId: string,
    nextTarget: number,
    nextHysteresis: number,
    enabled: boolean,
  ) => void;
  onFocusSettings: () => void;
}) {
  if (!state) return null;

  if (state.kind === "module") {
    return (
      <Drawer
        eyebrow={`${state.lab.name} · ${state.module.deviceId}`}
        extra={
          <M3eIconButton
            aria-label="Module settings"
            onClick={onFocusSettings}
            variant="standard"
          >
            <NomaIcon name="tune" />
          </M3eIconButton>
        }
        onClose={close}
        open
        subtitle="Control band, telemetry facts, and device sync status"
        title={state.module.name}
        wide
      >
        <ModuleDrawerContent
          focus={state.focus ?? "info"}
          lab={state.lab}
          module={state.module}
          onClose={close}
          onReconnectSuccess={onReconnectSuccess}
          onSaveTarget={onSaveTargetSafe(onSaveModuleTarget)}
        />
      </Drawer>
    );
  }

  if (state.kind === "weather") {
    return (
      <Drawer
        onClose={close}
        open
        subtitle="Past 14 days & next 16 days · Weather data from Open-Meteo"
        title="Weather & field rules"
        wide
      >
        <WeatherDrawerContent
          initialDate={state.initialDate}
          key={state.initialDate ?? "today"}
          weather={weather}
        />
      </Drawer>
    );
  }

  if (state.kind === "actions") {
    return (
      <Drawer
        eyebrow={state.lab.name}
        onClose={close}
        open
        subtitle={`${state.lab.deviceId} telemetry transitions & relay checks`}
        title="Full lab log"
      >
        <LogDrawerContent lab={state.lab} />
      </Drawer>
    );
  }

  if (state.kind === "scan-history") {
    return (
      <Drawer
        eyebrow="Plant Doctor"
        onClose={close}
        open
        subtitle="Scan records · confirm findings with an agronomist"
        title="Scan history"
      >
        <ScanHistoryDrawerContent />
      </Drawer>
    );
  }

  if (state.kind === "scan-detail") {
    return (
      <Drawer
        eyebrow="Plant Doctor"
        onClose={close}
        open
        subtitle="Scan result · confirm findings with an agronomist"
        title={state.scan.crop}
        wide
      >
        <ScanDetailDrawerContent scan={state.scan} />
      </Drawer>
    );
  }

  if (state.kind === "add-module") {
    return (
      <Drawer
        eyebrow={state.lab.name}
        onClose={close}
        open
        subtitle="Add a module to this lab"
        title="New module"
      >
        <EmptyStateDrawer
          description="Name a device module and choose its sensor focus."
          fields={["Module name", "Module type (climate, soil, water)"]}
          onClose={close}
          onSubmit={(name, kind) =>
            onAddModuleSubmit(state.lab.id, name, kind)
          }
          title="Bring in another signal"
        />
      </Drawer>
    );
  }

  return (
    <Drawer
      eyebrow="Labs"
      onClose={close}
      open
      subtitle="Add a greenhouse or bench"
      title="Add a lab"
    >
      <EmptyStateDrawer
        description="Add a name and location now. Connect ESP32 telemetry when ready."
        fields={["Lab name", "Location"]}
        onClose={close}
        onSubmit={onAddLabSubmit}
        title="Bring a new lab in"
      />
    </Drawer>
  );
}

function onSaveTargetSafe(
  fn: (
    labId: string,
    moduleId: string,
    nextTarget: number,
    nextHysteresis: number,
    enabled: boolean,
  ) => void,
) {
  return fn;
}
