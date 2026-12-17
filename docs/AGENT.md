# AGENT.md: instructions for AI coding assistants

NOTE files like Agrigard is sorta legacy oldest plan, know that i have ran greenhouse_schema.sql and all the commands in ranned.txt

You are helping build **NOMA AI**, a greenhouse intelligence web app, in a 6-day hackathon. Keep context small: read this file first, then only what the current task needs.

## How to work

1. Open `TODO.md`. Take the **next unchecked item** (or the one the user names). Do one item at a time.
2. Read only the relevant section of `PLAN.md`. Read `docs/DATA_CONTRACT.md` before touching any hardware table or control logic.
3. Make the smallest change that completes the item. No refactors, no extra features, no new dependencies unless needed (say why).
4. Before finishing: typecheck, lint, run unit tests for any `lib/engine` change, and check the UI against the simulated greenhouse.
5. Tick the item in `TODO.md`. If blocked, add a one-line note under the item and tell the user.
6. If a hardware field, behaviour or constraint is not in `DATA_CONTRACT.md`, **ask. Do not guess.**

## Stack and layout

Next.js App Router, TypeScript strict, Tailwind, Recharts, zod, `@supabase/supabase-js`. **No ORM.** Types come from `types/supabase.ts` (generated).

```
app/(auth)/login
app/(app)/overview, g/[id]/{page,control,forecast,doctor,alerts,soil}
app/api/{config,tick,ask,scan,scan/[id]}/route.ts
lib/supabase/{browser,server,admin}.ts
lib/engine/{dewpoint,risk,nowcast,forecast,breach,accuracy}.ts   pure functions + tests
lib/ai/{providers,context,intents,prompt}.ts
lib/{vision,weather,alerts,validate}.ts
components/  scripts/simulate.ts  supabase/migrations/  public/demo/
```

## Product vocabulary (use these exact names in UI copy, code and commits)

- **NOMA AI**: the product, and the voice of its assistant.
- **Live monitor**: realtime readings, output states, device connectivity.
- **Control center**: temperature band, humidity target, enable switches. Shows requested vs applied as **Synced** or **Pending**.
- **Active mode**: the greenhouse has actuators. NOMA edits the device's desired config and the device controls locally.
- **Advisory mode**: sensors only (e.g. a passive polytunnel). No Control center, no `set_config`. NOMA gives **Recommendations** instead.
- **Recommendation**: an Advisory card saying what to do, by when and why.
- **Nowcast / Forecast**: +15 to 60 min from our own telemetry / +1 to 24 h from Open-Meteo plus the greenhouse offset.
- **Time-to-trouble**: first predicted band breach (cold or hot), when, with confidence.
- **Fungal risk**: score 0 to 100, levels Low, Watch, High, Critical, always with plain-language reasons.
- **Plant Doctor**: video, best frames, YOLO plus vision model, diagnosis (condition, severity, symptoms, actions) plus climate risk context. Always says "confirm with an agronomist".
- **Ask NOMA**: docked chat that answers from greenhouse data. It may propose a change, shown as a **Confirm card**.
- **Confirm card**: the only path from the AI to a config change.
- **Accuracy page**: MAE per lead time vs the "same as now" baseline, labeled preliminary until enough rows exist.
- **Alerts**: info, warning, critical. Banner, sound, browser notification.
- **Simulated** and **Recorded sample** badges: mandatory on any non-live data.
- **NOMA Demo (Simulated)**: second greenhouse written by `scripts/simulate.ts`, runs in Advisory mode.

Code: `type GreenhouseMode = "active" | "advisory"`.

## Hard rules

- **Secrets stay server-side.** Service role key, AI keys, `VISION_SECRET`, `CRON_SECRET` never reach the browser. Server-only modules import `"server-only"`.
- **Hardware tables belong to the hardware teammate.** Never alter their schema. The only write is `PATCH device_configurations` via `/api/config`. Our own tables are prefixed `noma_`.
- **All control changes** go through `/api/config`: zod validation with safety bounds, then an audit row. The AI never writes. It can only propose, and the user confirms in the UI.
- **Timestamps:** store and compute in UTC ISO-8601. Display in `Africa/Lagos`.
- **Nulls stay null.** Sensor values can be NULL. Never substitute 0. Numeric values from Postgres may arrive as strings, so convert with `Number()`.
- **Honesty:** nothing non-live is shown unlabeled. Simulated data gets a **Simulated** badge, canned scans a **Recorded sample** badge. Never invent metrics or accuracy numbers. Accuracy shows real MAE or a "preliminary" label.
- **Modes:** in Advisory mode `/api/config` and the AI layer reject `set_config`, and the Control center is hidden.
- **Safety defaults:** controls are disabled until the user enables them. Never widen validation bounds without being asked.
- Do not log keys or full AI prompts containing user data.

## Domain cheat sheet

- Control logic runs **on the ESP32**. The dashboard only edits desired config. Fan ON at `T >= target + hyst`, OFF at `T <= target`. Heating indicator ON at `T <= target - hyst`, OFF at `T >= target`. Humidifier ON at `RH <= target - hyst`, OFF at `RH >= target`. Band min..max maps to `target=(min+max)/2`, `hyst=(max-min)/2`.
- Nothing can dehumidify. The humidifier only adds moisture. Heating is an indicator (see TODO B1).
- Device connectivity comes from the `device_status` view, never computed in the client from raw heartbeats.
- Risk, nowcast, forecast formulas live in `PLAN.md` section 5. Implement them as pure, tested functions in `lib/engine`.
- AI: rotated free keys, provider chain, **context-stuffing**, JSON-only replies validated with zod (`PLAN.md` section 6). Do not rely on native tool calling.
- Vision service is an external Colab FastAPI (YOLO + Qwen VL). Call it only from server routes with header `ngrok-skip-browser-warning: true` and the shared secret. Handle it being down.

## Conventions

- Server components by default. Client components only for interactivity, charts and realtime.
- Validate every API route input and every AI output with zod. Return `{ ok, data | error }` JSON with correct status codes.
- Small files, named exports, no dead code, no commented-out blocks. Comments explain why, not what.
- UI: mobile-first, clear loading/empty/error states, plain-language copy (no jargon for farmers).
- Commit style: `ID: short message` (e.g. `C1: add config route with bounds`).

## Definition of done

Typecheck and lint pass, engine tests pass, the feature works against the simulated greenhouse, no secrets in client bundles, labels present for any non-live data, TODO ticked.
