"use client";

import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { HourlyWeatherPoint } from "@/lib/weather";
import type { SensorSeriesPoint } from "@/types/lab";

function buildSemiArcPaths(
  segments: { color: string; weight: number }[],
  dimmed: boolean,
) {
  const cx = 110;
  const cy = 104;
  const r = 78;
  const totalSpan = 180;
  const gapDeg = 7;
  const totalWeight = segments.reduce((acc, s) => acc + s.weight, 0) || 1;
  const usable = totalSpan - gapDeg * (segments.length - 1);

  return segments.reduce<{
    deg: number;
    items: { idx: number; color: string; d: string }[];
  }>(
    (state, seg, idx) => {
      const span = Math.max(12, (seg.weight / totalWeight) * usable);
      const radStart = (state.deg * Math.PI) / 180;
      const radEnd = ((state.deg - span) * Math.PI) / 180;
      const xStart = cx + r * Math.cos(radStart);
      const yStart = cy - r * Math.sin(radStart);
      const xEnd = cx + r * Math.cos(radEnd);
      const yEnd = cy - r * Math.sin(radEnd);
      const largeArc = span > 180 ? 1 : 0;

      return {
        deg: state.deg - (span + gapDeg),
        items: [
          ...state.items,
          {
            idx,
            color: dimmed ? "#dde3de" : seg.color,
            d: `M ${xStart.toFixed(2)} ${yStart.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${xEnd.toFixed(2)} ${yEnd.toFixed(2)}`,
          },
        ],
      };
    },
    { deg: 180, items: [] },
  ).items;
}

/**
 * Fintech-inspired segmented semi-arc gauge for Disease Pressure / Fungal Risk Index.
 */
export function FintechSemiArcGauge({
  value,
  label,
  sublabel,
  segments,
}: {
  value: number | null;
  label: string;
  sublabel: string;
  segments: { color: string; weight: number }[];
}) {
  const arcPaths = buildSemiArcPaths(segments, value === null);

  return (
    <div className="noma-semi-gauge-wrap">
      <svg
        aria-label={label}
        className="noma-semi-gauge-svg"
        viewBox="0 0 220 124"
      >
        {arcPaths.map((arc) => (
          <path
            d={arc.d}
            fill="none"
            key={arc.idx}
            stroke={arc.color}
            strokeLinecap="round"
            strokeWidth={16}
          />
        ))}
      </svg>
      <div className="noma-semi-gauge-center">
        <strong>{value !== null ? `${value}%` : "--"}</strong>
        <span>{sublabel}</span>
      </div>
    </div>
  );
}

/**
 * Fintech composed chart: pill-rounded Dew-Gap / Thermal bars + smooth Temp overlay line.
 */
export function FintechComposedBarLineChart({
  hourly,
}: {
  hourly: HourlyWeatherPoint[];
}) {
  if (!hourly.length) {
    return (
      <div className="noma-chart-nodata">
        <strong>--</strong>
        <span>Awaiting Open-Meteo hourly stream</span>
      </div>
    );
  }

  const points = hourly.filter((_, idx) => idx % 2 === 0).slice(0, 12);
  const data = points.map((pt) => {
    const gap = Number(Math.max(0, pt.temp - pt.dewPoint).toFixed(1));
    return {
      hour: pt.label.slice(0, 2) + "h",
      gap,
      temp: pt.temp,
      dew: pt.dewPoint,
      fill: gap >= 4 ? "#84cc16" : gap >= 2.5 ? "#eab308" : "#f97316",
    };
  });

  return (
    <div className="noma-rechart-wrap">
      <ResponsiveContainer height={210} width="100%">
        <ComposedChart
          data={data}
          margin={{ top: 10, right: 8, bottom: 0, left: -18 }}
        >
          <CartesianGrid
            stroke="rgba(16, 51, 28, 0.06)"
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            axisLine={false}
            dataKey="hour"
            stroke="#64748b"
            tick={{ fontSize: 11 }}
            tickLine={false}
          />
          <YAxis
            axisLine={false}
            stroke="#64748b"
            tick={{ fontSize: 11 }}
            tickLine={false}
            unit="°"
            yAxisId="left"
          />
          <YAxis
            axisLine={false}
            domain={[10, 36]}
            orientation="right"
            stroke="#3b82f6"
            tick={{ fontSize: 11 }}
            tickLine={false}
            unit="°"
            yAxisId="right"
          />
          <Tooltip
            contentStyle={{
              borderRadius: "14px",
              border: "none",
              background: "#102a17",
              color: "#ffffff",
              fontSize: "12px",
            }}
          />
          <ReferenceLine
            stroke="#ef4444"
            strokeDasharray="4 4"
            y={2.5}
            yAxisId="left"
          />
          <Bar
            barSize={14}
            dataKey="gap"
            name="Dew margin (°C)"
            radius={[8, 8, 8, 8]}
            yAxisId="left"
          >
            {data.map((row) => (
              <Cell fill={row.fill} key={row.hour} />
            ))}
          </Bar>
          <Line
            activeDot={{ r: 5 }}
            dataKey="temp"
            dot={{ fill: "#3b82f6", r: 3.5, stroke: "#ffffff", strokeWidth: 1.5 }}
            name="Outside °C"
            stroke="#3b82f6"
            strokeWidth={2.5}
            type="monotone"
            yAxisId="right"
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * Fintech multi-series smooth gradient curve plotting REAL ESP32 indoor telemetry alongside target band or outdoor weather.
 */
export function FintechMultiAreaChart({
  hourly,
  sensorSeries,
  bandMaxC,
  desiredHumidity,
}: {
  hourly: HourlyWeatherPoint[];
  sensorSeries: SensorSeriesPoint[];
  bandMaxC: number;
  desiredHumidity: number;
}) {
  if (sensorSeries.length >= 2) {
    const data = sensorSeries.map((pt) => ({
      hour: pt.label,
      airTemp: pt.airTemp,
      airHumidity: pt.airHumidity,
      ceiling: bandMaxC,
      targetRh: desiredHumidity,
    }));

    return (
      <div className="noma-rechart-wrap">
        <ResponsiveContainer height={210} width="100%">
          <AreaChart
            data={data}
            margin={{ top: 10, right: 10, bottom: 0, left: -18 }}
          >
            <defs>
              <linearGradient id="nomaLiveTempGrad" x1="0" x2="0" y1="0" y2="1">
                <stop offset="5%" stopColor="#16a34a" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#16a34a" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="nomaLiveRhGrad" x1="0" x2="0" y1="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid
              stroke="rgba(16, 51, 28, 0.06)"
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              axisLine={false}
              dataKey="hour"
              minTickGap={22}
              stroke="#64748b"
              tick={{ fontSize: 11 }}
              tickLine={false}
            />
            <YAxis
              axisLine={false}
              domain={[0, 100]}
              stroke="#64748b"
              tick={{ fontSize: 11 }}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                borderRadius: "14px",
                border: "none",
                background: "#102a17",
                color: "#ffffff",
                fontSize: "12px",
              }}
            />
            <Area
              dataKey="ceiling"
              fill="transparent"
              name="Target ceiling (°C)"
              stroke="#84cc16"
              strokeDasharray="4 4"
              strokeWidth={1.8}
              type="monotone"
            />
            <Area
              dataKey="airTemp"
              fill="url(#nomaLiveTempGrad)"
              name="Indoor air (°C)"
              stroke="#16a34a"
              strokeWidth={2.4}
              type="monotone"
            />
            <Area
              dataKey="airHumidity"
              fill="url(#nomaLiveRhGrad)"
              name="Indoor RH (%)"
              stroke="#3b82f6"
              strokeWidth={2.2}
              type="monotone"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (!hourly.length) {
    return (
      <div className="noma-chart-nodata">
        <strong>--</strong>
        <span>Awaiting indoor sensor_readings</span>
      </div>
    );
  }

  const points = hourly.filter((_, idx) => idx % 2 === 0).slice(0, 12);
  const data = points.map((pt) => ({
    hour: pt.label.slice(0, 2) + "h",
    bandMax: bandMaxC,
    outside: pt.temp,
    dewPoint: pt.dewPoint,
  }));

  return (
    <div className="noma-rechart-wrap">
      <ResponsiveContainer height={210} width="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 10, bottom: 0, left: -18 }}
        >
          <defs>
            <linearGradient id="nomaGreenGrad" x1="0" x2="0" y1="0" y2="1">
              <stop offset="5%" stopColor="#84cc16" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#84cc16" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="nomaBlueGrad" x1="0" x2="0" y1="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="nomaVioletGrad" x1="0" x2="0" y1="0" y2="1">
              <stop offset="5%" stopColor="#a855f7" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#a855f7" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid
            stroke="rgba(16, 51, 28, 0.06)"
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            axisLine={false}
            dataKey="hour"
            stroke="#64748b"
            tick={{ fontSize: 11 }}
            tickLine={false}
          />
          <YAxis
            axisLine={false}
            domain={[8, 36]}
            stroke="#64748b"
            tick={{ fontSize: 11 }}
            tickLine={false}
            unit="°"
          />
          <Tooltip
            contentStyle={{
              borderRadius: "14px",
              border: "none",
              background: "#102a17",
              color: "#ffffff",
              fontSize: "12px",
            }}
          />
          <Area
            dataKey="bandMax"
            fill="url(#nomaGreenGrad)"
            name="Crop ceiling (°C)"
            stroke="#84cc16"
            strokeWidth={2}
            type="monotone"
          />
          <Area
            dataKey="outside"
            fill="url(#nomaBlueGrad)"
            name="Outside air (°C)"
            stroke="#3b82f6"
            strokeWidth={2.2}
            type="monotone"
          />
          <Area
            dataKey="dewPoint"
            fill="url(#nomaVioletGrad)"
            name="Dew point (°C)"
            stroke="#a855f7"
            strokeWidth={2}
            type="monotone"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * Clean gradient Recharts area chart for selected-day hourly weather tabs (Temp, Humidity, Sun, Rain).
 */
export function WeatherHourlyChart({
  points,
  metric,
}: {
  points: HourlyWeatherPoint[];
  metric: "temp" | "rh" | "sun" | "rain";
}) {
  if (!points.length) {
    return (
      <div className="noma-chart-nodata">
        <strong>--</strong>
        <span>No hourly forecast available</span>
      </div>
    );
  }

  const palette: Record<typeof metric, { stroke: string; unit: string; name: string }> = {
    temp: { stroke: "#65a30d", unit: "°C", name: "Temperature" },
    rh: { stroke: "#2563eb", unit: "%", name: "Humidity" },
    sun: { stroke: "#eab308", unit: " W/m²", name: "Solar" },
    rain: { stroke: "#0284c7", unit: " mm", name: "Rain" },
  };
  const cfg = palette[metric];
  const data = points.map((pt) => ({
    label: pt.label.slice(0, 2) + "h",
    value: pt[metric],
  }));

  return (
    <div className="noma-rechart-wrap">
      <ResponsiveContainer height={205} width="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 12, bottom: 0, left: -14 }}
        >
          <defs>
            <linearGradient id="nomaHourlyGrad" x1="0" x2="0" y1="0" y2="1">
              <stop offset="5%" stopColor={cfg.stroke} stopOpacity={0.32} />
              <stop offset="95%" stopColor={cfg.stroke} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid
            stroke="rgba(16, 51, 28, 0.06)"
            strokeDasharray="3 3"
            vertical={false}
          />
          <XAxis
            axisLine={false}
            dataKey="label"
            interval={3}
            stroke="#64748b"
            tick={{ fontSize: 11 }}
            tickLine={false}
          />
          <YAxis
            axisLine={false}
            stroke="#64748b"
            tick={{ fontSize: 11 }}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              borderRadius: "14px",
              border: "none",
              background: "#102a17",
              color: "#ffffff",
              fontSize: "12px",
            }}
          />
          <Area
            dataKey="value"
            fill="url(#nomaHourlyGrad)"
            name={`${cfg.name} (${cfg.unit.trim()})`}
            stroke={cfg.stroke}
            strokeWidth={2.4}
            type="monotone"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
