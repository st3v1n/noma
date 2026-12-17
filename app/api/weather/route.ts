import { NextResponse } from "next/server";
import { transformOpenMeteo, type WeatherBundle } from "@/lib/weather";

const CACHE_TTL_MS = 60 * 60 * 1000;

let cachedEntry: {
  fetchedAtMs: number;
  bundle: WeatherBundle;
} | null = null;

function openMeteoUrl(lat = 9.9, lon = 8.9, elevation = 1200) {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    elevation: String(elevation),
    past_days: "14",
    forecast_days: "16",
    timezone: "Africa/Lagos",
    current: [
      "temperature_2m",
      "relative_humidity_2m",
      "dew_point_2m",
      "vapour_pressure_deficit",
      "cloud_cover",
      "wind_speed_10m",
      "wind_gusts_10m",
      "weather_code",
      "uv_index",
      "is_day",
      "precipitation",
      "shortwave_radiation",
    ].join(","),
    hourly: [
      "temperature_2m",
      "relative_humidity_2m",
      "dew_point_2m",
      "vapour_pressure_deficit",
      "cloud_cover",
      "shortwave_radiation",
      "et0_fao_evapotranspiration",
      "precipitation",
      "precipitation_probability",
      "wind_speed_10m",
      "wind_gusts_10m",
      "cape",
      "weather_code",
      "uv_index",
      "soil_temperature_6cm",
      "soil_moisture_3_to_9cm",
      "is_day",
      "leaf_wetness_probability",
    ].join(","),
    daily: [
      "temperature_2m_max",
      "temperature_2m_min",
      "temperature_2m_mean",
      "precipitation_sum",
      "precipitation_hours",
      "precipitation_probability_max",
      "shortwave_radiation_sum",
      "et0_fao_evapotranspiration",
      "sunrise",
      "sunset",
      "daylight_duration",
      "sunshine_duration",
      "uv_index_max",
      "wind_speed_10m_max",
      "wind_gusts_10m_max",
      "weather_code",
      "relative_humidity_2m_mean",
      "leaf_wetness_probability_mean",
    ].join(","),
  });

  return `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const forceRefresh = searchParams.get("refresh") === "1";
  const now = Date.now();

  if (
    !forceRefresh &&
    cachedEntry &&
    now - cachedEntry.fetchedAtMs < CACHE_TTL_MS
  ) {
    return NextResponse.json({ bundle: cachedEntry.bundle });
  }

  try {
    const response = await fetch(openMeteoUrl(), {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      throw new Error(`Open-Meteo HTTP ${response.status}`);
    }
    const json = await response.json();
    const bundle = transformOpenMeteo(json, new Date(now).toISOString());
    cachedEntry = { fetchedAtMs: now, bundle };
    return NextResponse.json({ bundle });
  } catch (err) {
    if (cachedEntry) {
      return NextResponse.json({ bundle: cachedEntry.bundle });
    }
    return NextResponse.json(
      {
        bundle: null,
        error: err instanceof Error ? err.message : "Open-Meteo unreachable",
      },
      { status: 503 },
    );
  }
}
