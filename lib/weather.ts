export type WeatherIconKey = "sun" | "cloud-sun" | "cloud" | "rain";

export type HourlyWeatherPoint = {
  time: string;
  label: string;
  temp: number;
  rh: number;
  dewPoint: number;
  vpd: number;
  sun: number;
  rain: number;
  wind: number;
  gust: number;
};

export type DailyWeatherPoint = {
  date: string;
  shortLabel: string;
  isToday: boolean;
  isPast: boolean;
  icon: WeatherIconKey;
  condition: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  tempMean: number;
  rainSum: number;
  rainHours: number;
  rainChance: number;
  sunEnergyMJ: number;
  et0: number;
  uvMax: number;
  windMax: number;
  gustMax: number;
  sunrise: string;
  sunset: string;
  daylightHours: number;
  sunshineHours: number;
  rhMean: number;
  leafWetChance: number;
  fieldMoistureMean: number | null;
  fieldSoilTempMean: number | null;
  diseaseScore: number;
  diseaseLevel: "Low" | "Watch" | "High";
  waterDemand: "Low" | "Medium" | "High";
  heatLoad: "Low" | "Medium" | "High";
  coldNight: boolean;
  hourly: HourlyWeatherPoint[];
};

export type WeatherCurrent = {
  time: string;
  temp: number;
  rh: number;
  dewPoint: number;
  vpdOut: number;
  cloudCover: number;
  windSpeed: number;
  windGusts: number;
  uv: number;
  sunNow: number;
  rainMm: number;
  weatherCode: number;
  icon: WeatherIconKey;
  condition: string;
};

export type WeatherInsights = {
  stormWatch: boolean;
  stormDetail: string;
  ventWindowNow: boolean;
  ventDetail: string;
  ventNote: string;
};

export type WeatherBundle = {
  fetchedAt: string;
  source: "open-meteo" | "fallback";
  locationLabel: string;
  elevationMeters: number;
  todayIndex: number;
  current: WeatherCurrent;
  days: DailyWeatherPoint[];
  insights: WeatherInsights;
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export function computeInsideDewPoint(tempC: number, rh: number): number {
  const safeRh = clamp(rh, 1, 100);
  const gamma = Math.log(safeRh / 100) + (17.27 * tempC) / (tempC + 237.3);
  return Number(((237.3 * gamma) / (17.27 - gamma)).toFixed(1));
}

export function computeInsideVpdKpa(tempC: number, rh: number): number {
  const es = 0.6108 * Math.exp((17.27 * tempC) / (tempC + 237.3));
  const ea = es * (clamp(rh, 0, 100) / 100);
  return Number(Math.max(0, es - ea).toFixed(2));
}

export function weatherCodeMeta(code: number): {
  condition: string;
  icon: WeatherIconKey;
} {
  if (code === 0) return { condition: "Clear sky", icon: "sun" };
  if (code === 1 || code === 2) {
    return { condition: "Partly cloudy", icon: "cloud-sun" };
  }
  if (code === 3 || code === 45 || code === 48) {
    return {
      condition: code >= 45 ? "Fog / overcast" : "Overcast",
      icon: "cloud",
    };
  }
  if (code >= 95) return { condition: "Thunderstorm", icon: "rain" };
  return { condition: "Rain showers", icon: "rain" };
}

function formatTimeClock(iso: string | undefined): string {
  if (!iso || !iso.includes("T")) return "--:--";
  return iso.split("T")[1].slice(0, 5);
}

function formatDayShort(isoDate: string, todayIso: string): string {
  if (isoDate === todayIso) return "Today";
  const date = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function computeRulesForDay(params: {
  leafWetChance: number;
  rhMean: number;
  rainHours: number;
  et0: number;
  sunEnergyMJ: number;
  tempMax: number;
  tempMin: number;
  cropMax?: number;
  coldNightThreshold?: number;
}) {
  const cropMax = params.cropMax ?? 28;
  const coldThreshold = params.coldNightThreshold ?? 12;

  const rhFactor = clamp((params.rhMean - 70) / 25, 0, 1);
  const rainFactor = clamp(params.rainHours / 8, 0, 1);
  const wetFactor = clamp(params.leafWetChance / 100, 0, 1);
  const diseaseRaw = 0.4 * wetFactor + 0.3 * rhFactor + 0.3 * rainFactor;
  const diseaseScore = Math.round(clamp(diseaseRaw, 0, 1) * 100);
  const diseaseLevel: "Low" | "Watch" | "High" =
    diseaseScore >= 60 ? "High" : diseaseScore >= 30 ? "Watch" : "Low";

  const waterDemand: "Low" | "Medium" | "High" =
    params.et0 > 5 ? "High" : params.et0 >= 3 ? "Medium" : "Low";

  const sunHot = params.sunEnergyMJ > 22;
  const tempHot = params.tempMax > cropMax;
  const heatLoad: "Low" | "Medium" | "High" =
    sunHot && tempHot ? "High" : sunHot || tempHot ? "Medium" : "Low";

  const coldNight = params.tempMin <= coldThreshold;

  return { diseaseScore, diseaseLevel, waterDemand, heatLoad, coldNight };
}

export function buildVentInsights(
  current: WeatherCurrent,
  days: DailyWeatherPoint[],
  insideDewPoint = 20.9,
  cropBandMin = 24,
  cropBandMax = 26,
): WeatherInsights {
  const todayIdx = Math.max(
    0,
    days.findIndex((d) => d.isToday),
  );
  const next48Hours = days.slice(todayIdx, todayIdx + 2).flatMap((d) => d.hourly);
  const maxGust48 = next48Hours.reduce((max, h) => Math.max(max, h.gust), 0);
  const hasThunder48 = days
    .slice(todayIdx, todayIdx + 3)
    .some((d) => d.weatherCode >= 95 || d.gustMax >= 50);
  const stormWatch = maxGust48 >= 50 || hasThunder48;

  const tempInBand =
    current.temp >= cropBandMin - 3 && current.temp <= cropBandMax + 3;
  const drierOutside = current.dewPoint <= insideDewPoint - 1;
  const ventWindowNow = tempInBand && drierOutside;

  return {
    stormWatch,
    stormDetail: stormWatch
      ? `Gusts up to ${Math.round(maxGust48)} km/h expected within 48h. Secure poly vents.`
      : `Next 48h peak gusts ${Math.round(maxGust48)} km/h (below 50 km/h trigger).`,
    ventWindowNow,
    ventDetail: ventWindowNow
      ? `Open vents: outside dew point (${current.dewPoint.toFixed(1)} °C) is ≥ 1 °C drier than inside.`
      : drierOutside
        ? `Outside air (${current.temp.toFixed(1)} °C) sits outside crop band ${cropBandMin - 3}–${cropBandMax + 3} °C.`
        : `Wait to vent: outside dew point (${current.dewPoint.toFixed(1)} °C) is not 1 °C drier than inside (${insideDewPoint} °C).`,
    ventNote: "Estimate assumes greenhouse baseline holds at current reading.",
  };
}

type OpenMeteoRaw = {
  elevation?: number;
  current?: {
    time?: string;
    temperature_2m?: number;
    relative_humidity_2m?: number;
    dew_point_2m?: number;
    vapour_pressure_deficit?: number;
    cloud_cover?: number;
    wind_speed_10m?: number;
    wind_gusts_10m?: number;
    weather_code?: number;
    uv_index?: number;
    precipitation?: number;
    shortwave_radiation?: number;
  };
  hourly?: {
    time?: string[];
    temperature_2m?: number[];
    relative_humidity_2m?: number[];
    dew_point_2m?: number[];
    vapour_pressure_deficit?: number[];
    shortwave_radiation?: number[];
    precipitation?: number[];
    wind_speed_10m?: number[];
    wind_gusts_10m?: number[];
    soil_temperature_6cm?: number[];
    soil_moisture_3_to_9cm?: number[];
  };
  daily?: {
    time?: string[];
    weather_code?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    temperature_2m_mean?: number[];
    precipitation_sum?: number[];
    precipitation_hours?: number[];
    precipitation_probability_max?: number[];
    shortwave_radiation_sum?: number[];
    et0_fao_evapotranspiration?: number[];
    sunrise?: string[];
    sunset?: string[];
    daylight_duration?: number[];
    sunshine_duration?: number[];
    uv_index_max?: number[];
    wind_speed_10m_max?: number[];
    wind_gusts_10m_max?: number[];
    relative_humidity_2m_mean?: number[];
    leaf_wetness_probability_mean?: number[];
  };
};

export function transformOpenMeteo(
  raw: OpenMeteoRaw,
  fetchedAt: string,
): WeatherBundle {
  const daily = raw.daily ?? {};
  const hourly = raw.hourly ?? {};
  const currentRaw = raw.current ?? {};

  const dates = daily.time ?? [];
  const todayIso =
    currentRaw.time?.split("T")[0] ??
    dates[Math.min(14, Math.max(0, dates.length - 1))] ??
    new Date().toISOString().split("T")[0];

  const hourlyTimes = hourly.time ?? [];
  const hourlyByDate = new Map<
    string,
    {
      points: HourlyWeatherPoint[];
      moistSum: number;
      moistCount: number;
      soilTempSum: number;
      soilTempCount: number;
    }
  >();

  for (let i = 0; i < hourlyTimes.length; i += 1) {
    const t = hourlyTimes[i];
    const [dKey, hm] = t.split("T");
    let bucket = hourlyByDate.get(dKey);
    if (!bucket) {
      bucket = {
        points: [],
        moistSum: 0,
        moistCount: 0,
        soilTempSum: 0,
        soilTempCount: 0,
      };
      hourlyByDate.set(dKey, bucket);
    }
    bucket.points.push({
      time: t,
      label: hm ? hm.slice(0, 5) : `${i}h`,
      temp: Number((hourly.temperature_2m?.[i] ?? 0).toFixed(1)),
      rh: Math.round(hourly.relative_humidity_2m?.[i] ?? 0),
      dewPoint: Number((hourly.dew_point_2m?.[i] ?? 0).toFixed(1)),
      vpd: Number((hourly.vapour_pressure_deficit?.[i] ?? 0).toFixed(2)),
      sun: Math.round(hourly.shortwave_radiation?.[i] ?? 0),
      rain: Number((hourly.precipitation?.[i] ?? 0).toFixed(1)),
      wind: Math.round(hourly.wind_speed_10m?.[i] ?? 0),
      gust: Math.round(hourly.wind_gusts_10m?.[i] ?? 0),
    });

    const m = hourly.soil_moisture_3_to_9cm?.[i];
    if (typeof m === "number" && !Number.isNaN(m)) {
      bucket.moistSum += m;
      bucket.moistCount += 1;
    }
    const st = hourly.soil_temperature_6cm?.[i];
    if (typeof st === "number" && !Number.isNaN(st)) {
      bucket.soilTempSum += st;
      bucket.soilTempCount += 1;
    }
  }

  let todayIndex = 0;
  const days: DailyWeatherPoint[] = dates.map((isoDate, idx) => {
    const isToday = isoDate === todayIso;
    if (isToday) todayIndex = idx;
    const isPast = isoDate < todayIso;
    const code = daily.weather_code?.[idx] ?? 0;
    const meta = weatherCodeMeta(code);
    const tempMax = Math.round(daily.temperature_2m_max?.[idx] ?? 28);
    const tempMin = Math.round(daily.temperature_2m_min?.[idx] ?? 15);
    const tempMean = Number((daily.temperature_2m_mean?.[idx] ?? 21).toFixed(1));
    const rainSum = Number((daily.precipitation_sum?.[idx] ?? 0).toFixed(1));
    const rainHours = Number((daily.precipitation_hours?.[idx] ?? 0).toFixed(1));
    const rainChance = Math.round(
      daily.precipitation_probability_max?.[idx] ?? 0,
    );
    const sunEnergyMJ = Number(
      (daily.shortwave_radiation_sum?.[idx] ?? 18).toFixed(1),
    );
    const et0 = Number(
      (daily.et0_fao_evapotranspiration?.[idx] ?? 4.2).toFixed(1),
    );
    const rhMean = Math.round(daily.relative_humidity_2m_mean?.[idx] ?? 48);
    const leafWetChance = Math.round(
      daily.leaf_wetness_probability_mean?.[idx] ?? 0,
    );
    const rules = computeRulesForDay({
      leafWetChance,
      rhMean,
      rainHours,
      et0,
      sunEnergyMJ,
      tempMax,
      tempMin,
    });
    const bucket = hourlyByDate.get(isoDate);

    return {
      date: isoDate,
      shortLabel: formatDayShort(isoDate, todayIso),
      isToday,
      isPast,
      icon: meta.icon,
      condition: meta.condition,
      weatherCode: code,
      tempMax,
      tempMin,
      tempMean,
      rainSum,
      rainHours,
      rainChance,
      sunEnergyMJ,
      et0,
      uvMax: Number((daily.uv_index_max?.[idx] ?? 7).toFixed(1)),
      windMax: Math.round(daily.wind_speed_10m_max?.[idx] ?? 12),
      gustMax: Math.round(daily.wind_gusts_10m_max?.[idx] ?? 24),
      sunrise: formatTimeClock(daily.sunrise?.[idx]),
      sunset: formatTimeClock(daily.sunset?.[idx]),
      daylightHours: Number(
        ((daily.daylight_duration?.[idx] ?? 41400) / 3600).toFixed(1),
      ),
      sunshineHours: Number(
        ((daily.sunshine_duration?.[idx] ?? 32400) / 3600).toFixed(1),
      ),
      rhMean,
      leafWetChance,
      fieldMoistureMean:
        bucket && bucket.moistCount > 0
          ? Number(((bucket.moistSum / bucket.moistCount) * 100).toFixed(1))
          : null,
      fieldSoilTempMean:
        bucket && bucket.soilTempCount > 0
          ? Number((bucket.soilTempSum / bucket.soilTempCount).toFixed(1))
          : null,
      ...rules,
      hourly: bucket?.points ?? [],
    };
  });

  const currCode = currentRaw.weather_code ?? days[todayIndex]?.weatherCode ?? 0;
  const currMeta = weatherCodeMeta(currCode);

  const current: WeatherCurrent = {
    time: currentRaw.time ?? fetchedAt,
    temp: Number((currentRaw.temperature_2m ?? 26).toFixed(1)),
    rh: Math.round(currentRaw.relative_humidity_2m ?? 44),
    dewPoint: Number((currentRaw.dew_point_2m ?? 13).toFixed(1)),
    vpdOut: Number((currentRaw.vapour_pressure_deficit ?? 1.4).toFixed(2)),
    cloudCover: Math.round(currentRaw.cloud_cover ?? 18),
    windSpeed: Math.round(currentRaw.wind_speed_10m ?? 11),
    windGusts: Math.round(currentRaw.wind_gusts_10m ?? 22),
    uv: Number((currentRaw.uv_index ?? 6.5).toFixed(1)),
    sunNow: Math.round(currentRaw.shortwave_radiation ?? 640),
    rainMm: Number((currentRaw.precipitation ?? 0).toFixed(1)),
    weatherCode: currCode,
    icon: currMeta.icon,
    condition: currMeta.condition,
  };

  return {
    fetchedAt,
    source: "open-meteo",
    locationLabel: "Jos · 9.9°N, 8.9°E",
    elevationMeters: Math.round(raw.elevation ?? 1200),
    todayIndex,
    current,
    days,
    insights: buildVentInsights(current, days),
  };
}

export function buildFallbackWeatherBundle(): WeatherBundle {
  const baseDate = new Date("2026-12-16T12:00:00Z");
  const days: DailyWeatherPoint[] = Array.from({ length: 30 }, (_, idx) => {
    const offset = idx - 14;
    const d = new Date(baseDate.getTime() + offset * 86400_000);
    const isoDate = d.toISOString().split("T")[0];
    const code = idx % 9 === 0 ? 61 : idx % 4 === 0 ? 3 : idx % 3 === 0 ? 2 : 0;
    const meta = weatherCodeMeta(code);
    const tempMax = 27 + (idx % 4);
    const tempMin = 13 + (idx % 3);
    const rainHours = code >= 61 ? 3 : 0;
    const rhMean = code >= 61 ? 74 : 42 + (idx % 12);
    const et0 = Number((4.1 + (idx % 3) * 0.6).toFixed(1));
    const sunEnergyMJ = Number((20.4 + (idx % 4) * 1.1).toFixed(1));
    const leafWetChance = code >= 61 ? 45 : 8;
    const rules = computeRulesForDay({
      leafWetChance,
      rhMean,
      rainHours,
      et0,
      sunEnergyMJ,
      tempMax,
      tempMin,
    });
    const hourly: HourlyWeatherPoint[] = Array.from({ length: 24 }, (__, hr) => {
      const wave = Math.sin(((hr - 7) / 24) * Math.PI * 2);
      const t = Number(((tempMax + tempMin) / 2 + ((tempMax - tempMin) / 2) * wave).toFixed(1));
      const rh = Math.round(clamp(68 - wave * 26, 22, 92));
      return {
        time: `${isoDate}T${String(hr).padStart(2, "0")}:00`,
        label: `${String(hr).padStart(2, "0")}:00`,
        temp: t,
        rh,
        dewPoint: computeInsideDewPoint(t, rh),
        vpd: computeInsideVpdKpa(t, rh),
        sun: hr >= 7 && hr <= 17 ? Math.round(Math.max(0, Math.sin(((hr - 6) / 12) * Math.PI) * 820)) : 0,
        rain: code >= 61 && hr >= 15 && hr <= 17 ? 1.2 : 0,
        wind: 9 + (hr % 6),
        gust: 18 + (hr % 8),
      };
    });

    return {
      date: isoDate,
      shortLabel: offset === 0 ? "Today" : formatDayShort(isoDate, "2026-12-16"),
      isToday: offset === 0,
      isPast: offset < 0,
      icon: meta.icon,
      condition: meta.condition,
      weatherCode: code,
      tempMax,
      tempMin,
      tempMean: Number(((tempMax + tempMin) / 2).toFixed(1)),
      rainSum: rainHours > 0 ? 3.6 : 0,
      rainHours,
      rainChance: rainHours > 0 ? 60 : 5 + (idx % 3) * 5,
      sunEnergyMJ,
      et0,
      uvMax: Number((7.2 + (idx % 3) * 0.4).toFixed(1)),
      windMax: 12 + (idx % 4),
      gustMax: 24 + (idx % 6),
      sunrise: "06:34",
      sunset: "18:04",
      daylightHours: 11.5,
      sunshineHours: 9.8,
      rhMean,
      leafWetChance,
      fieldMoistureMean: 18.2,
      fieldSoilTempMean: 21.4,
      ...rules,
      hourly,
    };
  });

  const current: WeatherCurrent = {
    time: "2026-12-16T09:00",
    temp: 25.4,
    rh: 42,
    dewPoint: 11.6,
    vpdOut: 1.88,
    cloudCover: 18,
    windSpeed: 12,
    windGusts: 23,
    uv: 7.4,
    sunNow: 680,
    rainMm: 0,
    weatherCode: 1,
    icon: "cloud-sun",
    condition: "Partly cloudy",
  };

  return {
    fetchedAt: new Date().toISOString(),
    source: "fallback",
    locationLabel: "Jos · 9.9°N, 8.9°E",
    elevationMeters: 1200,
    todayIndex: 14,
    current,
    days,
    insights: buildVentInsights(current, days),
  };
}
