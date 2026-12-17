"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import {
  FintechSemiArcGauge,
  WeatherHourlyChart,
} from "@/components/noma/charts";
import { InfoTip } from "@/components/noma/info-tip";
import {
  M3eButton,
  M3eButtonGroup,
  M3eHeading,
  M3eShape,
  NomaIcon,
} from "@/components/noma/m3e";
import type {
  DailyWeatherPoint,
  HourlyWeatherPoint,
  WeatherBundle,
} from "@/lib/weather";

function greetingLineForHour(hour: number) {
  if (hour < 5) return "Good night.";
  if (hour < 12) return "Good morning.";
  if (hour < 17) return "Good afternoon.";
  if (hour < 21) return "Good evening.";
  return "Good night.";
}

function formatGreetingDate(localIso: string) {
  const date = new Date(`${localIso.slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return localIso.slice(0, 10);
  return date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}

function weatherAssetFor(icon: string) {
  if (icon === "sun") return "/weather/clear-day.svg";
  if (icon === "cloud-sun") return "/weather/partly-cloudy-day.svg";
  if (icon === "cloud") return "/weather/overcast-day.svg";
  return "/weather/rain.svg";
}

export function WeatherGlyph({
  icon,
  className = "",
}: {
  icon: string;
  className?: string;
}) {
  return (
    <Image
      alt=""
      aria-hidden="true"
      className={`noma-weather-img ${className}`}
      height={48}
      src={weatherAssetFor(icon)}
      unoptimized
      width={48}
    />
  );
}

export function Greeting({ weather }: { weather: WeatherBundle | null }) {
  const localIso = weather?.current.time ?? "";
  const hour = Number(localIso.slice(11, 13));
  const hasTime = localIso.length >= 13 && Number.isFinite(hour);
  const line = hasTime ? greetingLineForHour(hour) : "Hello.";
  const dateLine = hasTime
    ? `${formatGreetingDate(localIso)} · ${weather?.locationLabel ?? "Field"} · ${weather?.elevationMeters ?? "--"}m`
    : "Reading live outside weather…";

  return (
    <section className="noma-greeting">
      <M3eHeading
        className="noma-greeting-title"
        emphasized
        level={1}
        size="large"
        variant="display"
      >
        {line}
      </M3eHeading>
      <p className="noma-greeting-date">{dateLine}</p>
    </section>
  );
}

const MINI_SHAPES = [
  "sunny",
  "soft-burst",
  "8-leaf-clover",
  "4-sided-cookie",
  "7-sided-cookie",
  "flower",
] as const;

type GraphPoint = { x: number; y: number };

function buildSmoothGraphPath(points: GraphPoint[]) {
  if (!points.length) return "";
  if (points.length === 1) {
    return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  }

  let path = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[index - 1] ?? points[index];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[index + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    path += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return path;
}

function TodayHourlyGraph({
  currentTime,
  hourly,
}: {
  currentTime?: string;
  hourly: HourlyWeatherPoint[];
}) {
  if (!hourly.length) {
    return (
      <div className="noma-today-graph noma-today-graph-empty">
        <span>Hourly curve appears when live weather arrives</span>
      </div>
    );
  }

  const width = 360;
  const height = 84;
  const padX = 6;
  const plotTop = 16;
  const plotBottom = 54;
  const rainBase = 81;
  const temps = hourly.map((point) => point.temp);
  const minTemp = Math.min(...temps);
  const maxTemp = Math.max(...temps);
  const range = Math.max(4, maxTemp - minTemp);
  const mid = (maxTemp + minTemp) / 2;
  const low = mid - range / 2;
  const high = mid + range / 2;
  const points = hourly.map((point, index) => ({
    x: padX + (index / Math.max(1, hourly.length - 1)) * (width - padX * 2),
    y:
      plotTop +
      (1 - (point.temp - low) / (high - low)) * (plotBottom - plotTop),
  }));
  const linePath = buildSmoothGraphPath(points);
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(2)} ${plotBottom} L ${points[0].x.toFixed(2)} ${plotBottom} Z`;
  const maxRain = Math.max(...hourly.map((point) => point.rain), 0);
  const nowHour = Number(currentTime?.slice(11, 13));
  const nowIndex = Number.isFinite(nowHour)
    ? hourly.findIndex(
        (point) => Number(point.time.slice(11, 13)) === nowHour,
      )
    : -1;
  const nowPoint = nowIndex >= 0 ? points[nowIndex] : null;
  const peakIndex = temps.indexOf(maxTemp);
  const troughIndex = temps.indexOf(minTemp);
  const lastIndex = hourly.length - 1;
  const tickIndices = Array.from(
    new Set(
      hourly.length >= 24
        ? [0, 6, 12, 18, lastIndex]
        : [0, Math.round(lastIndex / 2), lastIndex],
    ),
  );

  return (
    <div
      className="noma-today-graph"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="noma-today-graph-canvas">
        <svg
          aria-label={`Today's hourly temperature curve from ${hourly[0].label} to ${hourly[lastIndex].label}, low ${Math.round(minTemp)} degrees, high ${Math.round(maxTemp)} degrees`}
          className="noma-today-graph-svg"
          preserveAspectRatio="none"
          role="img"
          viewBox={`0 0 ${width} ${height}`}
        >
          <defs>
            <linearGradient
              id="nomaTodayGraphFill"
              x1="0"
              x2="0"
              y1="0"
              y2="1"
            >
              <stop offset="0%" stopColor="#3f8f4a" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#3f8f4a" stopOpacity="0" />
            </linearGradient>
          </defs>
          <line
            stroke="rgba(16, 51, 28, 0.12)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
            x1={padX}
            x2={width - padX}
            y1={plotBottom}
            y2={plotBottom}
          />
          {maxRain > 0
            ? hourly.map((point, index) => {
                if (point.rain <= 0) return null;
                const barHeight = Math.max(3, (point.rain / maxRain) * 17);
                return (
                  <rect
                    fill="rgba(58, 132, 191, 0.42)"
                    height={barHeight}
                    key={`rain-${point.time}`}
                    rx="2"
                    width="4"
                    x={points[index].x - 2}
                    y={rainBase - barHeight}
                  />
                );
              })
            : null}
          <path
            className="noma-today-graph-area"
            d={areaPath}
            fill="url(#nomaTodayGraphFill)"
          />
          <path
            className="noma-today-graph-line"
            d={linePath}
            fill="none"
            stroke="#1f6b2e"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.4"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {nowPoint ? (
          <span
            aria-hidden="true"
            className="noma-today-graph-dot"
            style={{
              left: `${(nowPoint.x / width) * 100}%`,
              top: `${(nowPoint.y / height) * 100}%`,
            }}
          />
        ) : null}
        <span
          className="noma-today-graph-extreme noma-today-graph-peak"
          style={{
            left: `${(points[peakIndex].x / width) * 100}%`,
            top: `${(points[peakIndex].y / height) * 100}%`,
          }}
        >
          {Math.round(maxTemp)}°
        </span>
        <span
          className="noma-today-graph-extreme noma-today-graph-trough"
          style={{
            left: `${(points[troughIndex].x / width) * 100}%`,
            top: `${(points[troughIndex].y / height) * 100}%`,
          }}
        >
          {Math.round(minTemp)}°
        </span>
      </div>
      <div aria-hidden="true" className="noma-today-graph-labels">
        {tickIndices.map((index) => (
          <span
            className="noma-today-graph-tick"
            data-edge={
              index === 0 ? "start" : index === lastIndex ? "end" : undefined
            }
            key={hourly[index].time}
            style={{ left: `${(points[index].x / width) * 100}%` }}
          >
            {hourly[index].label.slice(0, 2)}
          </span>
        ))}
      </div>
    </div>
  );
}

export function WeatherSection({
  onOpenWeather,
  weather,
}: {
  onOpenWeather: (dateIso?: string) => void;
  weather: WeatherBundle | null;
}) {
  const hasWeather = Boolean(weather && weather.days.length > 0);
  const todayDay = hasWeather
    ? (weather!.days[weather!.todayIndex] ?? weather!.days[0])
    : null;
  const nextSixDays = hasWeather
    ? weather!.days.slice(weather!.todayIndex + 1, weather!.todayIndex + 7)
    : Array.from({ length: 6 }, (_, i) => ({
        date: `pending-${i}`,
        shortLabel: "--",
      }));

  const current = weather?.current ?? null;
  const insights = weather?.insights ?? null;

  return (
    <section className="noma-block noma-weather-section" id="weather">
      <div className="noma-section-head">
        <div className="noma-weather-head-title">
          <M3eHeading emphasized level={2} size="small" variant="headline">
            Weather
          </M3eHeading>
          {insights?.stormWatch ? (
            <span className="noma-storm-pill">
              <NomaIcon name="warning" />
              Storm watch
              <InfoTip entryKey="storm_watch" />
            </span>
          ) : null}
        </div>
      </div>

      <div className="noma-weather-layout">
        <div
          className={`noma-weather-today ${!hasWeather ? "noma-card-nodata" : ""}`}
          onClick={() => hasWeather && onOpenWeather(todayDay?.date)}
        >
          <div className="noma-weather-today-head">
            <span>
              Today · outside now <InfoTip entryKey="temp_out" />
            </span>
            <M3eButton
              className="noma-weather-cta"
              disabled={!hasWeather}
              onClick={(event) => {
                event.stopPropagation();
                onOpenWeather(todayDay?.date);
              }}
              size="small"
              variant="filled"
            >
              <M3eShape
                className="noma-weather-cta-shape"
                name="soft-burst"
                slot="icon"
              >
                <NomaIcon name="wb_sunny" />
              </M3eShape>
              Open weather forecast
              <NomaIcon name="chevron_right" slot="trailing-icon" />
            </M3eButton>
          </div>

          <div className="noma-weather-today-main">
            <div>
              <strong>{current ? `${Math.round(current.temp)}°C` : "--"}</strong>
              <span>
                {current ? current.condition : "No outside weather"}{" "}
                <InfoTip entryKey="sky" />
              </span>
              <small>
                High {todayDay?.tempMax ?? "--"}° · Low{" "}
                {todayDay?.tempMin ?? "--"}° · Sunrise{" "}
                {todayDay?.sunrise ?? "--"}{" "}
                <InfoTip entryKey="sun_times" />
              </small>
            </div>
            <M3eShape className="noma-weather-hero-shape" name="sunny">
              <WeatherGlyph
                className="noma-weather-img-hero"
                icon={current?.icon ?? "cloud"}
              />
            </M3eShape>
          </div>

          <TodayHourlyGraph
            currentTime={current?.time}
            hourly={todayDay?.hourly ?? []}
          />

          <div className="noma-weather-stat-line">
            <span className="noma-weather-stat">
              <NomaIcon name="water_drop" />
              <span>
                Humidity <InfoTip entryKey="rh_out" />
              </span>
              <strong>{current ? `${current.rh}%` : "--"}</strong>
            </span>
            <span aria-hidden="true" className="noma-weather-stat-sep" />
            <span className="noma-weather-stat">
              <NomaIcon name="analytics" />
              <span>
                VPD <InfoTip entryKey="vpd_out" />
              </span>
              <strong>
                {current ? `${current.vpdOut.toFixed(1)} kPa` : "--"}
              </strong>
            </span>
            <span aria-hidden="true" className="noma-weather-stat-sep" />
            <span className="noma-weather-stat">
              <NomaIcon name="air" />
              <span>
                Wind <InfoTip entryKey="wind" />
              </span>
              <strong>{current ? `${current.windSpeed} km/h` : "--"}</strong>
            </span>
            <span aria-hidden="true" className="noma-weather-stat-sep" />
            <span className="noma-weather-stat">
              <NomaIcon name="potted_plant" />
              <span>
                ET₀ <InfoTip entryKey="et0" />
              </span>
              <strong>{todayDay ? `${todayDay.et0} mm` : "--"}</strong>
            </span>
            <span aria-hidden="true" className="noma-weather-stat-sep" />
            <span className="noma-weather-stat">
              <NomaIcon name="wb_sunny" />
              <span>
                UV <InfoTip entryKey="uv" />
              </span>
              <strong>{current ? current.uv : "--"}</strong>
            </span>
          </div>
        </div>

        <div className="noma-week-grid">
          {nextSixDays.map((item, index) => {
            if (!hasWeather || !("tempMax" in item)) {
              return (
                <div
                  className="noma-weather-mini noma-card-nodata"
                  key={item.date}
                >
                  <div className="noma-weather-mini-top">
                    <span>--</span>
                  </div>
                  <div className="noma-weather-mini-foot">
                    <strong>--</strong>
                    <small>--</small>
                  </div>
                </div>
              );
            }

            const point = item as DailyWeatherPoint;
            return (
              <button
                aria-label={`${point.shortLabel}: ${point.condition}, high ${point.tempMax} degrees, low ${point.tempMin} degrees, ${point.rainChance}% rain chance`}
                className={`noma-weather-mini noma-weather-tone-${point.icon}`}
                key={point.date}
                onClick={() => onOpenWeather(point.date)}
                type="button"
              >
                <div className="noma-weather-mini-top">
                  <span>{point.shortLabel}</span>
                  <span className="noma-mini-dots" aria-hidden="true">
                    <i
                      className={`noma-dot-disease noma-dot-${point.diseaseLevel.toLowerCase()}`}
                      title={`Disease pressure: ${point.diseaseLevel}`}
                    />
                    <i
                      className={`noma-dot-water noma-dot-water-${point.waterDemand.toLowerCase()}`}
                      title={`Water demand: ${point.waterDemand}`}
                    />
                  </span>
                </div>
                <M3eShape
                  className="noma-weather-mini-shape"
                  name={MINI_SHAPES[index % MINI_SHAPES.length]}
                >
                  <WeatherGlyph
                    className="noma-weather-img-mini"
                    icon={point.icon}
                  />
                </M3eShape>
                <div className="noma-weather-mini-foot">
                  <strong>
                    {point.tempMax}°<small>{point.tempMin}°</small>
                  </strong>
                  <small>{point.rainChance}%</small>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function WeatherDrawerContent({
  initialDate,
  weather,
}: {
  initialDate?: string;
  weather: WeatherBundle | null;
}) {
  const days = useMemo(() => weather?.days ?? [], [weather?.days]);
  const [range, setRange] = useState<"future" | "past">(() => {
    const match = days.find((d) => d.date === initialDate);
    return match?.isPast ? "past" : "future";
  });
  const [selectedDate, setSelectedDate] = useState<string>(
    initialDate ?? days[weather?.todayIndex ?? 0]?.date ?? days[0]?.date ?? "",
  );
  const [chartMetric, setChartMetric] = useState<"temp" | "rh" | "sun" | "rain">(
    "temp",
  );

  const pastDays = useMemo(() => days.filter((d) => d.isPast), [days]);
  const futureDays = useMemo(() => days.filter((d) => !d.isPast), [days]);
  const stripDays = range === "past" ? pastDays : futureDays;

  const [sideTab, setSideTab] = useState<"rules" | "field">("rules");

  if (!weather || !days.length) {
    return (
      <div className="noma-drawer-content">
        <section className="noma-weather-prediction noma-card-nodata">
          <strong>--</strong>
          <p>Outside weather is unavailable right now. No data is shown.</p>
        </section>
      </div>
    );
  }

  const selectedDay: DailyWeatherPoint =
    days.find((d) => d.date === selectedDate) ??
    days[weather.todayIndex] ??
    days[0];
  const todayDay = days[weather.todayIndex] ?? days[0];
  const { current, insights } = weather;

  const metricGlossaryKey =
    chartMetric === "temp"
      ? "temp_out"
      : chartMetric === "rh"
        ? "rh_out"
        : chartMetric === "sun"
          ? "sun_now"
          : "rain";

  const sideRows =
    sideTab === "rules"
      ? [
          {
            icon: "air",
            label: "Vent window",
            val: insights.ventWindowNow ? "Good now" : "Hold",
            pct: insights.ventWindowNow ? 84 : 38,
            tip: "vent_window" as const,
          },
          {
            icon: "water_drop",
            label: "Water demand",
            val: `${selectedDay.waterDemand} (${selectedDay.et0}mm)`,
            pct: Math.min(95, Math.round((selectedDay.et0 / 7) * 100)),
            tip: "water_demand" as const,
          },
          {
            icon: "wb_sunny",
            label: "Heat load",
            val: `${selectedDay.heatLoad} · ${selectedDay.sunEnergyMJ}MJ`,
            pct: selectedDay.heatLoad === "High" ? 86 : selectedDay.heatLoad === "Medium" ? 56 : 28,
            tip: "heat_load" as const,
          },
          {
            icon: "thermostat",
            label: "Cold night",
            val: selectedDay.coldNight ? `Flag (${selectedDay.tempMin}°)` : `OK (${selectedDay.tempMin}°)`,
            pct: selectedDay.coldNight ? 82 : 26,
            tip: "cold_night" as const,
          },
          {
            icon: "warning",
            label: "Storm watch",
            val: insights.stormWatch ? "Warning" : "Clear",
            pct: insights.stormWatch ? 88 : 20,
            tip: "storm_watch" as const,
          },
        ]
      : [
          {
            icon: "eco",
            label: "Soil moisture (model)",
            val:
              selectedDay.fieldMoistureMean !== null
                ? `${selectedDay.fieldMoistureMean}%`
                : "--",
            pct: selectedDay.fieldMoistureMean ?? 0,
            tip: "field_moisture" as const,
          },
          {
            icon: "thermostat",
            label: "Soil temp, 6 cm (model)",
            val:
              selectedDay.fieldSoilTempMean !== null
                ? `${selectedDay.fieldSoilTempMean}°C`
                : "--",
            pct: selectedDay.fieldSoilTempMean
              ? Math.min(90, Math.round((selectedDay.fieldSoilTempMean / 35) * 100))
              : 0,
            tip: "field_soil_temp" as const,
          },
          {
            icon: "cloud",
            label: "Cloud cover",
            val: `${current.cloudCover}%`,
            pct: current.cloudCover,
            tip: "cloud" as const,
          },
          {
            icon: "air",
            label: "Peak gusts",
            val: `${selectedDay.gustMax} km/h`,
            pct: Math.min(96, Math.round((selectedDay.gustMax / 60) * 100)),
            tip: "gust" as const,
          },
        ];

  return (
    <div className="noma-drawer-content noma-weather-drawer">
      <section className="noma-weather-now-panel">
        <div className="noma-weather-now-main">
          <M3eShape className="noma-weather-now-shape" name="sunny">
            <WeatherGlyph
              className="noma-weather-img-now"
              icon={current.icon}
            />
          </M3eShape>
          <div className="noma-weather-now-copy">
            <span className="noma-weather-now-kicker">
              Outside now <InfoTip entryKey="temp_out" />
            </span>
            <div className="noma-weather-now-temp">
              <strong>{current.temp.toFixed(1)}°C</strong>
              <span>
                {current.condition} <InfoTip entryKey="sky" />
              </span>
            </div>
            <small>
              High {todayDay.tempMax}° · Low {todayDay.tempMin}° ·{" "}
              {todayDay.rainChance}% rain
            </small>
          </div>
        </div>

        <div className="noma-weather-now-facts">
          <div>
            <span className="noma-stat-label-row">
              Humidity · VPD <InfoTip entryKey="vpd_out" />
            </span>
            <strong>{current.rh}%</strong>
            <small>{current.vpdOut.toFixed(2)} kPa</small>
          </div>
          <div>
            <span className="noma-stat-label-row">
              Wind <InfoTip entryKey="wind" />
            </span>
            <strong>{current.windSpeed} km/h</strong>
            <small>Gusts {current.windGusts} km/h</small>
          </div>
          <div>
            <span className="noma-stat-label-row">
              Sunrise · sunset <InfoTip entryKey="sun_times" />
            </span>
            <strong>{todayDay.sunrise}</strong>
            <small>Set {todayDay.sunset}</small>
          </div>
          <div>
            <span className="noma-stat-label-row">
              ET₀ demand <InfoTip entryKey="et0" />
            </span>
            <strong>{todayDay.et0} mm</strong>
            <small>{todayDay.waterDemand}</small>
          </div>
        </div>
      </section>

      <section className="noma-fin-card">
        <div className="noma-weather-strip-head">
          <M3eButtonGroup size="small" variant="connected">
            <M3eButton
              onClick={() => {
                setRange("past");
                if (pastDays[pastDays.length - 1]) {
                  setSelectedDate(pastDays[pastDays.length - 1].date);
                }
              }}
              selected={range === "past"}
              toggle
              variant="tonal"
            >
              Past 14 days
            </M3eButton>
            <M3eButton
              onClick={() => {
                setRange("future");
                if (futureDays[0]) setSelectedDate(futureDays[0].date);
              }}
              selected={range === "future"}
              toggle
              variant="tonal"
            >
              Today &amp; next 16 days
            </M3eButton>
          </M3eButtonGroup>
          <div className="noma-strip-legend">
            <span>
              <i className="noma-dot-disease noma-dot-watch" /> Disease{" "}
              <InfoTip entryKey="disease_pressure" />
            </span>
            <span>
              <i className="noma-dot-water noma-dot-water-high" /> Water{" "}
              <InfoTip entryKey="water_demand" />
            </span>
          </div>
        </div>

        <div className="noma-day-strip-scroll">
          {stripDays.map((day) => {
            const isSelected = day.date === selectedDay.date;
            return (
              <button
                aria-label={`${day.shortLabel}: ${day.condition}`}
                aria-pressed={isSelected}
                className={`noma-strip-day-card noma-weather-tone-${day.icon} ${
                  isSelected ? "noma-strip-day-selected" : ""
                }`}
                key={day.date}
                onClick={() => setSelectedDate(day.date)}
                type="button"
              >
                <span className="noma-strip-day-label">{day.shortLabel}</span>
                <span className="noma-strip-day-icon">
                  <WeatherGlyph
                    className="noma-weather-img-cal"
                    icon={day.icon}
                  />
                </span>
                <strong>
                  {day.tempMax}° <small>{day.tempMin}°</small>
                </strong>
                <span className="noma-strip-day-meta">
                  {day.rainSum > 0
                    ? `${day.rainSum}mm`
                    : `${day.rainChance}%`}{" "}
                  · {day.windMax}k
                </span>
                <span className="noma-mini-dots">
                  <i
                    className={`noma-dot-disease noma-dot-${day.diseaseLevel.toLowerCase()}`}
                  />
                  <i
                    className={`noma-dot-water noma-dot-water-${day.waterDemand.toLowerCase()}`}
                  />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="noma-weather-panel-grid">
        <div className="noma-weather-panel-main">
          <section className="noma-fin-card">
            <div className="noma-weather-hourly-head">
              <div>
                <h3>{selectedDay.shortLabel} hourly</h3>
                <small>
                  {selectedDay.date} · {selectedDay.sunshineHours}h sun{" "}
                  <InfoTip entryKey="sunshine" /> ·{" "}
                  {selectedDay.daylightHours}h day{" "}
                  <InfoTip entryKey="daylight" />
                </small>
              </div>
            </div>

            <div className="noma-weather-metric-row">
              <span className="noma-stat-label-row">
                Metric <InfoTip entryKey={metricGlossaryKey} />
              </span>
              <M3eButtonGroup size="small" variant="connected">
                <M3eButton
                  onClick={() => setChartMetric("temp")}
                  selected={chartMetric === "temp"}
                  toggle
                  variant="tonal"
                >
                  Temp
                </M3eButton>
                <M3eButton
                  onClick={() => setChartMetric("rh")}
                  selected={chartMetric === "rh"}
                  toggle
                  variant="tonal"
                >
                  Humidity
                </M3eButton>
                <M3eButton
                  onClick={() => setChartMetric("sun")}
                  selected={chartMetric === "sun"}
                  toggle
                  variant="tonal"
                >
                  Sun
                </M3eButton>
                <M3eButton
                  onClick={() => setChartMetric("rain")}
                  selected={chartMetric === "rain"}
                  toggle
                  variant="tonal"
                >
                  Rain
                </M3eButton>
              </M3eButtonGroup>
            </div>

            <WeatherHourlyChart
              metric={chartMetric}
              points={selectedDay.hourly}
            />

            <div className="noma-selected-day-facts">
              <div>
                <span className="noma-stat-label-row">
                  Rain / hrs <InfoTip entryKey="rain_hours" />
                </span>
                <strong>
                  {selectedDay.rainSum} mm · {selectedDay.rainHours}h
                </strong>
              </div>
              <div>
                <span className="noma-stat-label-row">
                  Leaf wet <InfoTip entryKey="leaf_wet" />
                </span>
                <strong>{selectedDay.leafWetChance}%</strong>
              </div>
              <div>
                <span className="noma-stat-label-row">
                  Sun energy <InfoTip entryKey="sun_day" />
                </span>
                <strong>{selectedDay.sunEnergyMJ} MJ</strong>
              </div>
              <div>
                <span className="noma-stat-label-row">
                  Dew point <InfoTip entryKey="dew_point" />
                </span>
                <strong>{current.dewPoint}°C</strong>
              </div>
            </div>
          </section>
        </div>

        <aside className="noma-weather-panel-side">
          <section className="noma-fin-card">
            <div className="noma-fin-card-head">
              <div>
                <span className="noma-stat-label-row noma-fin-card-title">
                  Disease pressure <InfoTip entryKey="disease_pressure" />
                </span>
                <strong>{selectedDay.diseaseLevel}</strong>
              </div>
              <span className="noma-fin-pill noma-fin-pill-good">
                RH {selectedDay.rhMean}%
              </span>
            </div>

            <FintechSemiArcGauge
              label="Outside disease pressure"
              segments={[
                { color: "#14532d", weight: 40 },
                { color: "#1f7a33", weight: 30 },
                { color: "#8bc34a", weight: 30 },
              ]}
              sublabel={selectedDay.shortLabel}
              value={selectedDay.diseaseScore}
            />

            <div className="noma-fin-arc-legend">
              <span>
                <i style={{ background: "#14532d" }} /> Wet{" "}
                {selectedDay.leafWetChance}%
              </span>
              <span>
                <i style={{ background: "#1f7a33" }} /> RH{" "}
                {selectedDay.rhMean}%
              </span>
              <span>
                <i style={{ background: "#8bc34a" }} /> Rain{" "}
                {selectedDay.rainHours}h
              </span>
            </div>
          </section>

          <section className="noma-fin-card">
            <div className="noma-fin-card-head">
              <div>
                <span className="noma-fin-card-title">Field guidance</span>
                <strong>
                  {sideTab === "rules" ? "Daily insights" : "Field model"}
                </strong>
              </div>
            </div>

            <M3eButtonGroup size="small" variant="connected">
              <M3eButton
                onClick={() => setSideTab("rules")}
                selected={sideTab === "rules"}
                toggle
                variant="tonal"
              >
                Insights
              </M3eButton>
              <M3eButton
                onClick={() => setSideTab("field")}
                selected={sideTab === "field"}
                toggle
                variant="tonal"
              >
                Field model
              </M3eButton>
            </M3eButtonGroup>

            <div className="noma-weather-rule-list">
              {sideRows.map((row) => (
                <div className="noma-weather-rule-row" key={row.label}>
                  <span className="noma-weather-rule-icon">
                    <NomaIcon name={row.icon} />
                  </span>
                  <span className="noma-weather-rule-label">
                    {row.label} <InfoTip entryKey={row.tip} />
                  </span>
                  <strong>{row.val}</strong>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>

      <p className="noma-weather-credit">
        Weather data from Open-Meteo · field moisture and soil temperature are
        modelled estimates.
      </p>
    </div>
  );
}
