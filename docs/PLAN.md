# NOMA AI: Plan

## 1. Scope

**Build:** Live monitor, Control center, Forecast and risk (with accuracy page), Plant Doctor, Ask NOMA, Alerts, minimal Soil panel, Active and Advisory modes, Simulated greenhouse.
**Not building:** autopilot, SMS/Telegram, multi-tenant auth/MFA, reports, thermal imaging, ML model training, ORM.
**Demo length:** under 10 minutes, friendly audience (hub owners, agro people). Corners are cut in engineering, never in claims.

## 2. Architecture

```
ESP32 --HTTPS--> Supabase (hardware tables) <--read-- Next.js app (UI + API routes)
   ^  polls device_configurations every 5s          |-- /api/config  (writes config, service key)
   |                                                |-- /api/tick    (cron: forecast, risk, alerts, accuracy)
   +---- applied settings in device_state           |-- /api/ask     (AI chain + context)
                                                    |-- /api/scan    (frames -> vision service)
Open-Meteo (outside forecast) --> lib/engine        +-- AI providers (rotated free keys) / Colab vision
```

## 3. Decisions (locked)

- Next.js App Router, TypeScript strict, Tailwind, Recharts, zod, supabase-js. **No ORM.** Types from `supabase gen types`.
- Deploy on Vercel. Check current function limits. Set `maxDuration` on AI and scan routes. Request bodies are limited to about 4.5 MB, so send small JPEG frames, never raw video.
- Scheduler: Supabase pg_cron + pg_net hitting `/api/tick` every minute. Fallback: GitHub Actions every 5 minutes. Dashboard can also trigger a refresh.
- Auth: Supabase email/password, one login. Everything behind it. No roles.
- Writes to hardware tables: only `device_configurations` PATCH via `/api/config`. Never change his schema.

## 4. Ownership

- **Hardware teammate:** firmware, six hardware tables, telemetry/heartbeat/state writes.
- **Weather teammate:** crop thresholds research (fills `noma_crop_profiles`), test scenarios, QA. His zip is reference only, already absorbed into section 5.
- **You:** everything else.

## 5. Intelligence engine (`lib/engine`, pure functions, unit-tested)

**Dew point (Magnus):** a=17.62, b=243.12. `g = ln(RH/100) + a*T/(b+T)`, `Td = b*g/(a-g)`. Dew gap = T - Td.

**Fungal risk 0 to 100** (rules of thumb, confirm with an agronomist):

| Factor | Weight | Scale |
|---|---|---|
| Hours RH > 85% in last 24 h | 0.30 | hours/12, clamp 0..1 |
| RH now | 0.20 | (RH-70)/25, clamp |
| Dew gap | 0.25 | (5-gap)/5, clamp |
| Temperature favourability | 0.10 | 1 at 16-22 C, linear to 0 at 10 and 28 |
| Forecast next 6 h (max RH factor) | 0.15 | (RH_pred-70)/25, clamp |

Levels: <25 Low, <50 Watch, <75 High, else Critical. Output includes the top 3 contributing reasons as plain sentences.

**Nowcast (+15, +60 min):** robust slope over the last 30 to 60 min of `air_temperature`, extrapolated with damping. Lower confidence if an output toggled in that window.

**Forecast (+1 to +24 h):** Open-Meteo hourly `temperature_2m`, `relative_humidity_2m`, `shortwave_radiation` (site lat/lon from `greenhouses`, default 9.9/8.9).
`baseline = (T_in_now - T_out_now) - K*solar_now`; `T_in(h) = T_out(h) + baseline + K*solar(h)`.
Humidity: inside dew point = outside dew point + current dew gap, converted back at predicted T.
K starts at 0.008. Once 48 h or more of data exists, refit K by least squares on rows with fan, humidifier and heating all off. Store K in `noma_greenhouse_settings`.
Baseline uses the last 15 min average. Clamp baseline to -5..+10 C and flag `baselineClamped`.
Blend: nowcast weight `exp(-h/1.5)`, forecast gets the rest.

**Time-to-trouble:** first timestamp where predicted T leaves the crop band. Return `{kind: cold|hot|none, at, minutesAhead, confidence}`. High for <=60 min, medium <=6 h, otherwise low.

**Accuracy:** every tick stores predictions at leads 15, 60, 180, 360 min in `noma_prediction_history` with the base reading. When target time passes, join the nearest actual (within 5 min). Page shows MAE per lead vs persistence ("same as now"). Show "preliminary" until enough rows exist.

## 6. AI layer (`lib/ai`)

- **Rotated free keys.** Env holds comma-separated keys per provider. Round-robin. On 429 or 5xx, put the key in a 60 s cooldown and move on. Chain order from `AI_CHAIN` (e.g. `groq,openrouter,mistral,cerebras,colab`). All use the OpenAI-compatible chat completions format. Model IDs come from env, never hardcoded.
- **Context-stuffing, not native tool calling.** `/api/ask` builds a compact JSON snapshot: latest state, 24 h min/max/avg, risk with reasons, next 6 h forecast, open alerts, latest scan. Temperature 0.
- **Structured reply.** Model returns JSON only: `{"intent":"answer","text":"..."}` or `{"intent":"set_config","temp_min":18,"temp_max":25,"rh_target":70,"reason":"..."}`. Validate with zod. If `set_config` passes the safety bounds, the UI shows a Confirm card. Only Confirm calls `/api/config`. The model never writes.
- **Last resort:** Colab `/chat` using the already-loaded Qwen model. Short prompts, short answers.

## 7. Plant Doctor

Browser: capture or upload video, extract 1 frame/s on a canvas, score sharpness (Laplacian variance), keep the best 3 to 4, resize to 800 px JPEG. `POST /api/scan` forwards frames to `VISION_URL/track-frame` (header `ngrok-skip-browser-warning: true` plus shared secret). Store `hit_ids` in `noma_scans`. Client polls `/api/scan/[id]`, which reads `VISION_URL/logs`, saves completed VLM reports and stamps the current risk score and level. UI shows condition, severity, symptoms, actions, risk context and "confirm with an agronomist". If the vision service is unreachable, show `public/demo/recorded-scan.json` with a visible **Recorded sample** badge.

## 8. Control center

Band slider min..max converts to `target = (min+max)/2`, `hysteresis = (max-min)/2`. Example 18..25 gives target 21.5, hysteresis 3.5: fan ON at >=25, OFF at <=21.5, heating indicator ON at <=18, OFF at >=21.5. Humidity target plus hysteresis for the humidifier (adds moisture only; nothing dehumidifies). Enable switches for each control (default off until commissioning). `/api/config` validates with zod, writes `device_configurations`, logs to `noma_audit`. UI shows **requested vs applied** using `device_state.applied_*`, with a pending/synced badge. No manual force-output unless hardware adds fields. Bounds (verify against schema CHECKs): temp target 10..35, hysteresis 0.5..5, humidity target 30..95, hysteresis 1..10.

## 8b. Modes: Active and Advisory

Per greenhouse (`noma_greenhouse_settings.mode`, default `active`).

- **Active:** the unit has actuators. Control center shown, NOMA edits the device's desired config, the device controls locally. Ask NOMA can propose `set_config`.
- **Advisory:** sensors only (e.g. a passive polytunnel). Control center hidden, `set_config` rejected by `/api/config` and the AI layer. NOMA shows **Recommendations** instead: what to do, by when, why. Same engine, no actuators needed.

`lib/engine/recommendations.ts` (pure, tested) turns forecast, time-to-trouble, risk and soil data into cards:

- Cold breach within 6 h: close vents or roll down sides before it, with the expected minimum and time.
- Hot breach within 6 h: open vents or roll up sides before it, with the expected peak and time.
- Risk High or above: increase airflow, avoid late watering. Open vents only if the outside dew point is at least 1 C below inside, otherwise keep vents closed and use fans if available.
- Soil moisture below the crop minimum or drying fast: irrigate by HH:MM.

Each card has a title, deadline time, reasons from engine output and a severity. No chemical or treatment advice. The simulated greenhouse runs in Advisory mode so both modes can be shown, clearly labeled Simulated.

## 9. Env

`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server only), `CRON_SECRET`, `DISPLAY_TZ=Africa/Lagos`, `DEFAULT_LAT=9.9`, `DEFAULT_LON=8.9`, `AI_CHAIN`, `GROQ_KEYS`, `GROQ_MODEL`, `OPENROUTER_KEYS`, `OPENROUTER_MODEL`, `MISTRAL_KEYS`, `MISTRAL_MODEL`, `CEREBRAS_KEYS`, `CEREBRAS_MODEL`, `COLAB_CHAT_URL` (optional), `VISION_URL`, `VISION_SECRET`.

## 10. Our tables (prefix `noma_`, RLS: authenticated read, writes server-side only)

- `noma_crop_profiles`: id, name, temp_min, temp_max, rh_min, rh_max, soil_moisture_min/max, ec_min/max, ph_min/max
- `noma_greenhouse_settings`: greenhouse_id (pk), crop_profile_id, mode (`active`|`advisory`, default `active`), k_solar (default 0.008)
- `noma_predictions`: greenhouse_id, ts, out_temp, in_temp, in_rh, status, generated_at (pk greenhouse_id+ts)
- `noma_prediction_history`: id, greenhouse_id, generated_at, target_ts, lead_minutes, t_base, t_pred, rh_pred, t_actual, rh_actual
- `noma_risk`: id, greenhouse_id, computed_at, score, level, reasons jsonb
- `noma_alerts`: id, greenhouse_id, kind, severity, message, created_at, acked_at, resolved_at
- `noma_scans`: id, greenhouse_id, created_at, status, label, frame_paths jsonb, hit_ids jsonb, report jsonb, risk_score, risk_level, source (live|recorded)
- `noma_audit`: id, greenhouse_id, user_id, at, action, before jsonb, after jsonb

## 11. Alert rules (deduped per kind, auto-resolve when clear)

Device offline (`device_status`). No valid air reading for 5 min. Temperature outside band now. Forecast breach within 2 h (warning). Risk High (warning) or Critical (critical). Soil moisture below crop minimum.

## 12. Pages

`/login`, `/overview`, `/g/[id]` (live), `/g/[id]/control`, `/g/[id]/forecast` (forecast, risk, accuracy), `/g/[id]/doctor`, `/g/[id]/alerts`, `/g/[id]/soil`, Ask NOMA as a docked chat on every page. Mobile-first, installable PWA, dark mode if time.

## 13. Schedule

D1 foundation, live, control loop. D2 engine core, alerts, crop profiles. D3 forecast, nowcast, accuracy. D4 Plant Doctor, soil. D5 Ask NOMA, simulator, polish. D6 freeze, rehearsal, fixes only.
**Cut order if late:** soil, Ask NOMA write intent, PWA/dark mode, accuracy page polish. Never cut: control, risk, forecast, Plant Doctor.

## 14. Demo path (acceptance test)

1. Live tiles move. 2. Change band in Control, device applies it, badge goes synced. 3. Cool or humidify the box: risk climbs, banner fires. 4. Forecast shows time-to-trouble and accuracy numbers. 5. Plant Doctor scan of a real leaf with risk context. 6. Ask NOMA a question, then a "set to 20-24" Confirm. 7. Pull Wi-Fi: status goes delayed/offline, data back-fills.

## 15. Risks

Colab disconnects (warm up 30 min before, recorded fallback). Free AI keys throttle (rotation plus chain). Hardware blockers in TODO. Vision model misdiagnoses (always show confidence and "confirm"). Open-Meteo is non-commercial only. Hardware anon key is open by design (prototype).
