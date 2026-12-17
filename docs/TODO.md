# NOMA AI: TODO

Mark `[x]` when done. Work top to bottom. IDs are stable, so reference them in commits.

## Setup (do first, about half a day)

- [ ] **SU1** Create the GitHub repo, drop in README, PLAN, TODO, AGENT.md and `docs/DATA_CONTRACT.md`, point the copilot at `AGENT.md`
- [ ] **SU2** Get Supabase URL, publishable key and secret key from the hardware teammate (or your own project). Keep them only in `.env.local` and Vercel env
- [ ] **SU3** Install the Supabase CLI and log in (needed for migrations and `gen types`)
- [ ] **SU4** Create Vercel project linked to the repo, add env vars
- [ ] **SU5** Rotating AI keys: create accounts for Groq and OpenRouter (2 keys each) plus Mistral and Cerebras as backups (1 to 2 each). Put them comma-separated in `GROQ_KEYS`, `OPENROUTER_KEYS`, `MISTRAL_KEYS`, `CEREBRAS_KEYS`
- [ ] **SU6** Check each console for current model IDs and limits, set `GROQ_MODEL` and the other model env vars, set `AI_CHAIN` order
- [ ] **SU7** Smoke-test every key with a one-line curl chat request. Drop any that fail. Note which models reply with clean JSON
- [ ] **SU8** Generate `CRON_SECRET` (`openssl rand -hex 32`) and `VISION_SECRET`
- [ ] **SU9** Supabase Auth: enable email/password, create the one demo user, disable open signup
- [ ] **SU10** Colab: T4 runtime, run the install cell (`qwen-vl-utils`, `bitsandbytes>=0.46.1`, restart session), ngrok token in Colab Secrets, start the API, note the URL (it changes every session) into `VISION_URL`
- [ ] **SU11** Pick the demo crop and collect 15 to 20 real leaf photos (used later in V6)

## Blockers and asks (send today)

- [ ] **B1** Hardware: does the heater output drive anything real or is it an indicator only? - this doesnt even matter anyting, all we knwwe manipulate trigger
- [ ] **B2** Hardware: add manual force fields (`fan_force`,`humidifier_force`)? If not, no manual output control. -  i think the new file - ranned.txt answers this
- [ ] **B3** Hardware: Realtime publication enabled for `device_state`, `device_heartbeats`, `device_configurations`? are you asking if we should do realtime or polling well update time is cnfigurable obviously even dwn to 1sec but no socket if that is what you are asking double down if its not it
- [ ] **B4** Hardware: confirm CHECK constraints on config bounds, final `device_id` and greenhouse id, who owns the Supabase project and keys. i won the keys and eveythign it sin my sb proj, although conn string should be neougth to cnenect init? ITS ALREADY IN .ENV DNT CHECK IT YOU CAN JSUT INJECT IT TO VERIFY OR SOMTHING
- [ ] **B5** Hardware: unit runs 24/7 from now (the forecast backtest needs days of data), UTC timestamps via NTP....WHILE TESTING THE POSTGRES WULD BE UPDATED AS HE DEVES I JUST PINGED HIM TO LET THE MODULE RUN TO PUPULATE DB
- [ ] **B6** Weather teammate: crop thresholds for the demo crop (temp, RH, soil moisture, EC, pH) for `noma_crop_profiles`. I DONT GET THIS YOU MEAN HE SHOULD LABEL DATA FOR US? NO NEED FOR THAT NOW         

## Day 1: Foundation, live, control loop

- [ ] **F1** Create Next.js app (TS strict, Tailwind, Recharts, zod, supabase-js), connect repo, first Vercel deploy
- [ ] **F2** `.env.example`, Supabase clients (`browser`, `server`, `admin` with `server-only`)
- [ ] **F3** `supabase gen types` into `types/supabase.ts`
- [ ] **F4** Migration `001_noma_tables.sql` (all `noma_` tables including `mode`, RLS: authenticated read)
- [ ] **F5** Email/password auth, `/login`, route protection
- [x] **F6** App shell: nav, greenhouse switcher, status badge, Ask NOMA dock placeholder - demo one-page lab shell; lab cards provide the switcher
- [ ] **L1** Live monitor: tiles for air T/RH, soil fields, fan/humidifier/heating state
- [ ] **L2** Realtime subscription on `device_state` with 5 s polling fallback
- [ ] **L3** Connectivity badge from `device_status` (online/delayed/offline), recalc on a timer
- [ ] **L4** History chart from `sensor_readings` (1h/6h/24h/7d), SQL downsampling
- [ ] **C1** `/api/config` PATCH: zod bounds, service key, audit row, reject in Advisory mode
- [ ] **C2** Control center: band slider to target/hysteresis, humidity target, enable switches
- [ ] **C3** Requested vs applied (Pending/Synced) from `device_state.applied_*`
- [ ] **C4** Prove the loop on real hardware: dashboard change, device applies within about 10 s

## Day 2: Engine core, alerts, AI chain

- [ ] **E1** `lib/engine/dewpoint.ts` plus unit tests
- [ ] **E2** `lib/engine/risk.ts` (weights per PLAN section 5) plus tests
- [ ] **E3** `/api/tick` with `CRON_SECRET`, computes risk and stores `noma_risk`
- [ ] **E4** pg_cron + pg_net schedule (or GitHub Actions fallback)
- [ ] **E5** Fungal risk card on Live monitor and Forecast page with plain-language reasons
- [ ] **P1** `noma_crop_profiles` seed and settings UI; band and thresholds read from the profile
- [ ] **A1** Alert rules (PLAN section 11) inside tick, dedupe plus auto-resolve
- [ ] **A2** Alerts page, header banner, sound, browser notification, acknowledge
- [ ] **N1** `lib/ai/providers.ts`: rotated keys, 60 s cooldowns, chain from `AI_CHAIN`, plus a tiny `/api/ai-health` check (moved up so key problems show early)

## Day 3: Nowcast, forecast, accuracy, modes

- [ ] **W1** `lib/weather.ts` Open-Meteo fetch (temp, RH, shortwave, `past_days`)
- [ ] **W2** `lib/engine/nowcast.ts` plus tests
- [ ] **W3** `lib/engine/forecast.ts` (baseline, K, humidity via dew gap, blend) plus tests
- [ ] **W4** Tick stores `noma_predictions` and `noma_prediction_history` (leads 15/60/180/360)
- [ ] **W5** `lib/engine/breach.ts` time-to-trouble, hero card
- [ ] **W6** Forecast chart with band shading and uncertainty
- [ ] **W7** Tick joins actuals, Accuracy page (MAE per lead vs persistence, "preliminary" label)
- [ ] **W8** Refit K when 48 h or more of idle-output data exists
- [ ] **R1** Mode switch per greenhouse in settings (Active / Advisory)
- [ ] **R2** `lib/engine/recommendations.ts` (PLAN section 8b) plus tests
- [ ] **R3** Recommendations card on Live monitor in Advisory mode; hide Control center

## Day 4: Plant Doctor, soil

- [ ] **V1** Colab code: fix the stray `]`, define `NGROK_TOKEN`, add shared-secret check, add `/chat`
- [ ] **V2** Client frame extraction plus sharpness pick, resize to 800 px
- [ ] **V3** `/api/scan` (forward frames, store `noma_scans`) and `/api/scan/[id]` (read `/logs`, save report, stamp risk)
- [ ] **V4** Plant Doctor page: capture/upload, progress, result card, scan history
- [ ] **V5** Recorded sample fallback (`public/demo/recorded-scan.json`) with visible badge
- [ ] **V6** Test on the 15 to 20 real leaf photos, choose demo leaves
- [ ] **S1** Soil panel: moisture trend, irrigate-by estimate, EC/pH flags vs crop profile

## Day 5: Ask NOMA, simulator, polish

- [ ] **N2** `lib/ai/context.ts` snapshot builder
- [ ] **N3** `lib/ai/intents.ts` zod schemas, JSON-only prompt, retry once on invalid JSON, `set_config` blocked in Advisory mode
- [ ] **N4** `/api/ask`, chat dock UI, Confirm card calling `/api/config`
- [ ] **N5** Colab `/chat` as the last provider in the chain
- [ ] **M1** `scripts/simulate.ts`: NOMA Demo (Simulated), own device id, day/night cycle, writes every minute, mode set to Advisory
- [ ] **M2** Simulated badge everywhere that greenhouse appears; Overview lists both greenhouses
- [ ] **U1** Mobile pass, PWA manifest, empty/loading/error states
- [ ] **U2** Dark mode (optional)

## Day 6: Freeze and rehearse

- [ ] **Z1** Walk the demo path (PLAN section 14) three times end to end
- [ ] **Z2** Warm Colab 30 min before, hit `/health`, verify fallbacks (recorded scan, AI chain)
- [ ] **Z3** Remove debug UI, check all keys are server-side only, check env on Vercel
- [ ] **Z4** Fix only what breaks. No new features.
