# NOMA AI

Greenhouse intelligence for growers. NOMA reads live telemetry from ESP32 greenhouse units, forecasts the next hours, scores fungal risk, lets operators set the climate band from the dashboard, checks plant health from camera video, and answers questions about the greenhouse in plain language.

Built for a 6-day hackathon. A teammate owns the hardware and firmware. This repo is the whole software product: web app, intelligence engine and AI layer.

## Modules

| Module | What it does |
|---|---|
| Live monitor | Realtime air and soil readings, output states, device connectivity |
| Control center | Set the temperature band and humidity target. The device polls and applies it |
| Forecast and risk | Next-hours temperature and humidity, time-to-trouble, fungal risk score with reasons, accuracy vs baseline |
| Plant Doctor | Video in, frames out, YOLO plus vision-model diagnosis, fused with current climate risk |
| Ask NOMA | Chat that answers from the greenhouse data and can propose setting changes (user confirms) |
| Alerts | In-app banner, sound and browser notifications |
| Active / Advisory mode | Active: NOMA configures a device that controls the climate. Advisory: sensors only, NOMA gives timed Recommendations |

## Docs

- `PLAN.md`: scope, architecture, specs
- `TODO.md`: build checklist (source of truth for what to do next)
- `AGENT.md`: instructions for AI coding assistants
- `docs/DATA_CONTRACT.md`: hardware tables, REST rules, firmware control logic

## Run locally

```bash
npm install
cp .env.example .env.local   # fill values, see PLAN.md section 9
npm run dev
npm run simulate             # writes simulated telemetry for the demo greenhouse
```

## Honesty rule

Anything not coming live from a device is labeled in the UI: **Simulated** or **Recorded**.
