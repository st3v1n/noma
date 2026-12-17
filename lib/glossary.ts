export type GlossaryKey =
  | "temp_out"
  | "rh_out"
  | "dew_point"
  | "vpd_out"
  | "vpd_in"
  | "cloud"
  | "uv"
  | "sun_now"
  | "sun_day"
  | "sunshine"
  | "daylight"
  | "sun_times"
  | "rain"
  | "rain_hours"
  | "rain_chance"
  | "sky"
  | "wind"
  | "gust"
  | "et0"
  | "field_moisture"
  | "field_soil_temp"
  | "leaf_wet"
  | "gdd"
  | "disease_pressure"
  | "water_demand"
  | "heat_load"
  | "cold_night"
  | "storm_watch"
  | "vent_window"
  | "irrigate"
  | "air_temp_in"
  | "rh_in"
  | "condensation"
  | "fungal_risk"
  | "soil_moisture"
  | "soil_ec"
  | "soil_ph"
  | "soil_npk"
  | "soil_temp_in"
  | "outputs"
  | "sync"
  | "connectivity";

export type GlossaryEntry = {
  key: GlossaryKey;
  label: string;
  detail: string;
  howUsed?: string;
  isModel?: boolean;
};

export const GLOSSARY: Record<GlossaryKey, GlossaryEntry> = {
  temp_out: {
    key: "temp_out",
    label: "Outside temperature",
    detail:
      "How warm or cold the air is outside. Compare it with your greenhouse reading to see how much the structure is helping.",
    howUsed: "Weather page & Monitor Outside now.",
  },
  rh_out: {
    key: "rh_out",
    label: "Outside humidity",
    detail:
      "How much water vapour is in the air, as a share of the most it could hold. Above about 85% fungus grows easily.",
    howUsed: "Weather page & disease pressure score.",
  },
  dew_point: {
    key: "dew_point",
    label: "Dew point",
    detail:
      "The temperature at which water starts to form on surfaces. A leaf or plastic sheet colder than this gets wet.",
    howUsed: "Ventilation window & condensation risk checks.",
  },
  vpd_out: {
    key: "vpd_out",
    label: "Air dryness outside (VPD)",
    detail:
      "How strongly the air pulls water out of leaves. Below 0.4 kPa plants drink little and stay damp; above 1.6 kPa they lose water fast.",
    howUsed: "Outside transpiration & vent drying context.",
  },
  vpd_in: {
    key: "vpd_in",
    label: "Air dryness inside (VPD)",
    detail:
      "Same VPD balance measured inside your greenhouse. Comfortable crop range is roughly 0.4 to 1.6 kPa.",
    howUsed: "Computed from indoor air temp and RH sensors.",
  },
  cloud: {
    key: "cloud",
    label: "Cloud cover",
    detail:
      "How much of the sky is covered. Cloudy days mean less light for plants and a cooler greenhouse.",
    howUsed: "Daylight & greenhouse heat-gain context.",
  },
  uv: {
    key: "uv",
    label: "UV index",
    detail:
      "Strength of the sun's ultraviolet rays. High values can scorch young leaves and are hard on workers.",
    howUsed: "Day cards — plan shade and early-morning work.",
  },
  sun_now: {
    key: "sun_now",
    label: "Sunlight strength",
    detail:
      "How much sun energy reaches the ground right now (W/m²). More sun means faster growth and a hotter greenhouse.",
    howUsed: "Hourly weather chart (Sun tab).",
  },
  sun_day: {
    key: "sun_day",
    label: "Sun energy today",
    detail:
      "Total sun energy for the whole day (MJ/m²). High numbers mean a bright, hot day with thirstier plants.",
    howUsed: "Drives daily heat-load insight.",
  },
  sunshine: {
    key: "sunshine",
    label: "Sunshine hours",
    detail:
      "Hours of direct sunshine. A quick check on how much direct light your crop received.",
    howUsed: "Day card summary.",
  },
  daylight: {
    key: "daylight",
    label: "Day length",
    detail: "Hours between sunrise and sunset.",
    howUsed: "Day card summary.",
  },
  sun_times: {
    key: "sun_times",
    label: "Sunrise & sunset",
    detail:
      "Daily sunrise and sunset times. Watering early in the morning wastes less water to evaporation.",
    howUsed: "Today card & irrigation timing.",
  },
  rain: {
    key: "rain",
    label: "Rain",
    detail:
      "Expected rain for the day in mm (1 mm = 1 litre/m²). Rain raises humidity and slows leaf drying.",
    howUsed: "Day cards & hourly Rain chart.",
  },
  rain_hours: {
    key: "rain_hours",
    label: "Hours of rain",
    detail:
      "How many hours of the day it rains. Long wet spells are when fungal diseases spread fastest.",
    howUsed: "Daily disease-pressure score.",
  },
  rain_chance: {
    key: "rain_chance",
    label: "Chance of rain",
    detail:
      "Probability of rain across forecast runs. 70% means rain occurs in about 7 of 10 similar cases.",
    howUsed: "Day cards & spray/vent timing.",
  },
  sky: {
    key: "sky",
    label: "Weather summary",
    detail:
      "The day in one icon: clear, cloudy, rain, fog, or thunderstorm. Fog and storms matter most to growers.",
    howUsed: "Day cards & storm watch.",
  },
  wind: {
    key: "wind",
    label: "Wind speed",
    detail:
      "How fast steady wind blows outside. Wind moves air through vents but can stress plastic and tall plants.",
    howUsed: "Day cards & ventilation exchange.",
  },
  gust: {
    key: "gust",
    label: "Wind gusts",
    detail:
      "Short, strong bursts of wind. Gusts at or above 50 km/h can tear poly sheeting and damage structures.",
    howUsed: "Next-48h storm watch flag.",
  },
  et0: {
    key: "et0",
    label: "Water demand (ET₀)",
    detail:
      "How much water a well-watered crop loses in a day (mm). Greenhouses lose slightly less, but high ET₀ warns soil dries faster.",
    howUsed: "Water-demand badge & root-zone context.",
  },
  field_moisture: {
    key: "field_moisture",
    label: "Field soil moisture",
    detail:
      "A weather-model estimate of outdoor soil wetness (3–9 cm), NOT a sensor inside your greenhouse bed.",
    howUsed: "Labeled Model — outdoor field context only.",
    isModel: true,
  },
  field_soil_temp: {
    key: "field_soil_temp",
    label: "Field soil temperature",
    detail:
      "Estimated outdoor topsoil temperature (6 cm), NOT measured inside your greenhouse bed.",
    howUsed: "Labeled Model — outdoor seedbed comparison only.",
    isModel: true,
  },
  leaf_wet: {
    key: "leaf_wet",
    label: "Leaf wetness chance",
    detail:
      "Likelihood leaves stay wet for prolonged stretches. Prolonged leaf wetness is where mildew and blight spores germinate.",
    howUsed: "40% weight in daily disease-pressure score.",
  },
  gdd: {
    key: "gdd",
    label: "Growing heat points (GDD)",
    detail:
      "Running warmth total adding daily mean temperature minus crop base temperature. Higher means faster crop development.",
    howUsed: "Optional crop-stage tracking.",
  },
  disease_pressure: {
    key: "disease_pressure",
    label: "Disease pressure",
    detail:
      "Fungal suitability outside from 40% leaf wetness, 30% mean RH above 70%, and 30% rain hours.",
    howUsed: "Raises the disease score shown in the weather panel.",
  },
  water_demand: {
    key: "water_demand",
    label: "Water demand level",
    detail:
      "Low below 3 mm/day, Medium 3–5 mm/day, High above 5 mm/day ET₀. High days pull water out of beds quickly.",
    howUsed: "Dot on day cards & soil irrigation cue.",
  },
  heat_load: {
    key: "heat_load",
    label: "Heat load",
    detail:
      "High when solar energy exceeds 22 MJ/m² and outside max tops your crop limit; Medium if one triggers.",
    howUsed: "Flags days needing wide vents or shade cloth.",
  },
  cold_night: {
    key: "cold_night",
    label: "Cold night alert",
    detail:
      "Triggered when outside overnight minimum drops to or below your crop cold threshold (default 12 °C).",
    howUsed: "Close vents before dusk to retain thermal mass.",
  },
  storm_watch: {
    key: "storm_watch",
    label: "Storm watch",
    detail:
      "Triggered when gusts reach 50 km/h or thunderstorm weather code (≥95) appears in the next 48 hours.",
    howUsed: "Banner & Alerts — latch vents and secure film.",
  },
  vent_window: {
    key: "vent_window",
    label: "Ventilation window",
    detail:
      "Outside dew point is at least 1 °C lower than inside dew point AND outside air sits within crop band ±3 °C.",
    howUsed: "Safe window to exchange warm humid indoor air.",
  },
  irrigate: {
    key: "irrigate",
    label: "Irrigation timing",
    detail:
      "Calculated from your true greenhouse soil-moisture drying slope (reset after upward watering jumps), with ET₀ as speed context.",
    howUsed: "Projects time before hitting crop minimum moisture.",
  },
  air_temp_in: {
    key: "air_temp_in",
    label: "Greenhouse temperature",
    detail:
      "Live indoor canopy air temperature measured by your greenhouse ESP32 sensor node.",
    howUsed: "Drives fan/heating hysteresis around your target band.",
  },
  rh_in: {
    key: "rh_in",
    label: "Greenhouse humidity",
    detail:
      "Indoor relative humidity. Sustained levels above 80% raise blight and mildew risk; very dry air stresses pollination.",
    howUsed: "Drives humidifier loop & fungal risk engine.",
  },
  condensation: {
    key: "condensation",
    label: "Condensation risk (Dew gap)",
    detail:
      "Degrees between indoor air temperature and Magnus dew point. Narrow gaps (< 2.5 °C) risk leaf droplets overnight.",
    howUsed: "Shows overnight dew-gap margin.",
  },
  fungal_risk: {
    key: "fungal_risk",
    label: "Fungal risk",
    detail:
      "A 0 to 100 composite index combining current RH, narrow dew gap, forecast humidity, and recent hours above 80% RH.",
    howUsed: "Guides night ventilation & Plant Doctor scan urgency.",
  },
  soil_moisture: {
    key: "soil_moisture",
    label: "Soil moisture",
    detail:
      "Root-zone wetness measured at the sensor probe. Units depend on probe calibration, so watch the drying trend vs wet/dry baselines.",
    howUsed: "Primary truth for irrigation timing (rain doesn't reach covered beds).",
  },
  soil_ec: {
    key: "soil_ec",
    label: "Soil salts (EC)",
    detail:
      "Electrical conductivity of soil solution (µS/cm). High EC makes it harder for roots to draw water.",
    howUsed: "Flags fertilizer buildup before tip burn.",
  },
  soil_ph: {
    key: "soil_ph",
    label: "Soil acidity (pH)",
    detail:
      "Measures soil acidity or alkalinity. Most greenhouse vegetables uptake nutrients best between pH 6.0 and 6.8.",
    howUsed: "Monitors root nutrient availability.",
  },
  soil_npk: {
    key: "soil_npk",
    label: "Soil nutrients (N, P, K)",
    detail:
      "Approximate nitrogen, phosphorus, and potassium readings from the soil probe — treat low-cost NPK numbers as directional trends.",
    howUsed: "Tracks depletion over crop stages.",
  },
  soil_temp_in: {
    key: "soil_temp_in",
    label: "Soil temperature",
    detail:
      "Temperature inside your greenhouse root bed. Seeds and feeder roots thrive inside crop-specific warmth bounds.",
    howUsed: "Seedling germination & root activity check.",
  },
  outputs: {
    key: "outputs",
    label: "Fan & humidifier demand",
    detail:
      "What the controller is requesting (command state), rather than a separate airflow or mist sensor measurement.",
    howUsed: "Reflects firmware hysteresis around target bands.",
  },
  sync: {
    key: "sync",
    label: "Config sync status",
    detail:
      "Pending means a new setting is queued; Synced means your ESP32 picked it up on its 5-second poll and applied it.",
    howUsed: "Confirms controller settings match desired DB state.",
  },
  connectivity: {
    key: "connectivity",
    label: "Device connectivity",
    detail:
      "Shows Online, Delayed, or Offline based on last heartbeat age. Missing sensor rows stay null (never replaced by zero).",
    howUsed: "Protects schedules & alerts against stale telemetry.",
  },
};
