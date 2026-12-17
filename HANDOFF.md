# NOMA AI Handoff

This is a consolidated, refined brief of every prompt in the session. It is written for the next agent. Read it before touching the UI.

## User state

The user is extremely frustrated after roughly 24 hours of iteration. They have about one day left to prepare for a hackathon. They do not want more questions, more summaries, or another generic card dashboard. They want Material 3 Expressive executed properly, and they want the existing work finished rather than restarted.

Do not answer with process. Do not claim something is done unless it compiles and visibly matches the brief. Do not ask the user to repeat requirements that are already here.

## Product

NOMA AI is a web-only lab-intelligence dashboard for greenhouse and lab operators. One page, plus drawers/side panels. The demo is frontend-first with mock data. Backend and hardware work are coming separately.

The primary object is a lab. A lab contains modules. A module is a device, and one device can expose many sensors and readings. Do not describe a module as a single sensor.

## Non-negotiable layout

- No top header. No footer. The app should feel like an app, not a website.
- A floating bottom navigation bar. Only the active nav item shows icon plus text; inactive items show their icon only.
- Greeting first, then weather, then the advisory/notification area, then labs.
- One page. New content opens in a right-side drawer or an in-place section. Do not add pages unless absolutely necessary.
- Remove the old “3 labs connected” line. It does not belong at the top.
- Group related content clearly. Sections should feel like one system, with intentional continuity and spacing.
- Scrollable regions need faded edges so users know they can scroll.
- No footer.

## Material 3 Expressive visual direction

This is Material 3 Expressive, not basic Material, not a vintage dashboard, not a generic SaaS card grid.

- Use the real `@material/web` primitives where they exist: buttons, icon buttons, select, switch, slider, progress, text field, tabs, chips, checkbox, radio, list, dialog, ripple. Do not fake a Material control with a plain div when the primitive exists.
- Material Web 2.5.0 is the installed library. It is in maintenance mode and does not ship the full M3 Expressive package. Use its primitives and tokens, then add the expressive layer with documented M3 Expressive behavior: emphasized easing, shape morphing, bold tonal containers, state layers, large expressive shapes, and motion from origin.
- Do not blame the library. Do not pretend the library has features it lacks.
- Use complete M3 color, shape, typography, and motion tokens. Unset tokens fall back to the library’s baseline purple.
- Lively green is the product’s primary color, with expressive supporting tones. Avoid the boring green-grey tint.
- Active and inactive containers must look clearly different. State belongs on the whole container, not in a small badge.
- Use bigger shapes and more shape variety. Not every surface should be the same 12px rectangle.
- Icons should be real, designed icons. Use the installed icon libraries and the Meteocons weather assets. Do not hand-write SVG illustrations.
- Where an icon carries a card, make the icon large and the text small. Do not put a tiny icon in a chip and call it a card.
- No badge spam. No tiny status pills repeating what the container already says.
- Cards do not need borders. Hover should feel premium: subtle movement, tonal shift, or elevation. Do not use a border appearing on hover as the main state.
- Motion should be smooth and alive: fade or blur from origin, shape change, state-layer change, shared-axis transitions. Do not swap blocks abruptly.
- Do not use cheap pulsating lines. Do not use a pulsing chip as the “live” signal.
- NOMA Brief must feel alive, not just a gradient. It needs intentional loading and entry behavior.
- Use connected-container logic: when elements form one continuous object, round only the outer places that need it so the group reads as one shape. Do not scatter the group back into unrelated cards.

## Weather

- Weather belongs in the same top group as the greeting.
- Today’s weather is the largest card. It shows the big current weather, plus small current sensor readings from the lab. If a sensor has no value, show `--`.
- Remaining days form a compact color-coded grid: 2 rows by 3 columns, six upcoming days, so the whole week fits in one view even on mobile.
- Weather is the outside weather. The small forecast cards are not indoor readings. Indoor sensor readings belong in the big today card.
- Use real weather icons: sun, cloud, rain with real colors. Sun is warm/yellow, rain is blue, cloud is neutral. Show UV/sun severity where relevant.
- Clicking a weather day opens a side panel with that day’s prediction.
- No forecast-range dropdown in the weather section.
- The month view opens from the top. It is calendar-like: each day has its weather, the current month is visible, previous and next months are above/below, the panel scrolls vertically, snaps by month, and has faded edges.
- The month side panel may use a Material slider to move between months. It is a month slider, not a forecast-range picker.

## Advisory / notification section

- This replaces the old “lab reports” overview. Remove the lab-reports block.
- The big advisory card is the overview. It is horizontally scrollable and shows useful stats/setups, not repeated lab-module detail.
- The card has a real advisory/action mode switch. Toggling it must visibly change the card’s content, not just a label.
- The buttons below the advisory card are the controls for the content above them: Advisory log and Notifications. The content being toggled belongs to the card above, not duplicated above the buttons.
- The active button must connect visually to the content it controls.
- Do not wrap the toggle in an extra unrelated container.
- If the clicked section shows the card, do not repeat a redundant title.
- Severity is carried by the row or container color, not a chip. Red is critical, blue is information, green is normal/completed.
- The log is the notification. Do not put a separate notification concept in the nav.
- The user wants the advisory card and its actions to look connected: the top card is rounded on top, the left bottom action is rounded on the bottom left, and the right bottom action is rounded on the bottom right, so the group reads as one continuous surface.
- Remove filler copy that explains implementation state. Real data or a clear action only.

## Labs

- The lab selector is a scrollable tab/selector strip, not pills.
- The selected lab’s data is not inside the selector card. The detail appears below.
- On scroll, the lab selector becomes sticky and compacts so the lab name and all labs remain visible and clickable.
- The active lab tab should show where it leads (chevron/indicator), and the active state should connect to the content below.
- The “Add lab” item is the empty state and a real clickable container. It uses a thick green treatment so it is obviously actionable. It should not look like a tinted disabled card.
- Do not use a mode pill in the lab header. The lab surface itself should carry the mode: active, advisory, or offline.
- The detail area is populated below the selector. Do not cram everything into one card.
- The lab detail has distinct sections, not a row of subtabs. Use section headers with dropdown/accordion behavior. The user explicitly rejected the `md-tabs` pattern here.
- Sections: Modules, Report, Doctor.
- Each section header is a dropdown/accordion control with a chevron. Content opens below it. Only the open section shows its content.
- The modules section is horizontally scrollable, snap-friendly, has faded edges, and can collapse/minimize.
- The module list has an “Add module” container using the same language as the lab empty state.
- Each lab has a report section and a Doctor section.

## Modules

- A module is a device. It can provide multiple sensor readings.
- Module cards must be visually distinct enough to tell apart at a glance. Use the module’s state and content, not identical card shells.
- Whole module card carries state:
  - active: green tonal container
  - advisory: secondary/tertiary tonal container
  - disconnected/offline: muted error container with a WiFi-disconnected state
  - ready: quiet tonal container
- Do not put a separate “Offline” chip inside an already-offline card. The card itself is the state.
- Offline card shows WiFi disconnected, and a bottom-right button that tries to reconnect.
- Reconnect behavior: idle button, connecting state with a green activity treatment, then connected (green) or back to grey if it fails. If connected, it stays connected.
- Module card stats are small real readings with small icons from the icon library: humidity, air, temperature, soil, light, etc.
- Each module has a toggle switch at the bottom.
- “More info” has a chevron, but clicking the whole card should also open the side panel.
- The side panel is a near-full-width right-side sheet with details, settings, configuration fields, status, and a bottom-left info/reconnect affordance where relevant.
- Settings live top-right of the sheet for configuration changes.

## Report

- The report section starts with a NOMA-original AI overview. Name it as a NOMA product concept, not “AI summary”. The current name `NOMA Brief` is acceptable.
- NOMA Brief has an intentional loading state while data populates. Do not show grey placeholder rectangles with no purpose.
- The report contains real, useful charts and stats: climate, disease mix, risk map, forecast detail, donuts, gauges, pills only when they carry real status.
- Use Bklit recipes/components for charts. Do not hand-build cheap chart shells.
- Stats should be compact and icon-led, not four huge blocks covering the screen.
- Do not put aimless insight copy in the report.

## Doctor

- The Doctor section has two large source cards: phone camera and drone.
- The cards are big side-by-side surfaces with full-size icons and small supporting text. The user explicitly complained that this looked like four small cards.
- Phone camera is the working source. It must actually offer Record or Pick a file.
  - Record uses the browser camera and MediaRecorder.
  - Pick a file uses a real file input for image/video.
  - Show a real preview of the chosen/recorded media.
- Do not fake detection. If the analysis model is not connected, do not draw fake bounding boxes over the user’s media.
- Drone is unavailable. It is not “red because it is active”. It is not “disconnected” unless that is the true state. Use a neutral unavailable/disabled treatment and a clear disabled action.
- Scan history is a thumbnail rail. Each thumbnail has a scrim and an info button. The info button opens the scan-history side panel.
- The side panel shows scan details, dates, confidence, findings, and actions.
- The camera/drone source toggles must follow the same connected/tab-to-content principle as the advisory section.

## Ask NOMA

- The Ask NOMA dock is a real dock, not a basic note.
- It can propose changes, but a change only appears in a Confirm card with the exact target, reason, and device.
- Do not write generic “this would appear here” placeholder copy. Use the real proposed change.

## Data and honesty

- Mock data is acceptable for the frontend skeleton, but do not invent hardware capabilities.
- The user asked to remove visible “Simulated” and “Recorded sample” badges and filler disclaimers. Keep honesty in the data model and handoff; do not clutter the UI with repeated disclaimers.
- The hardware data contract in `docs/DATA_CONTRACT.md` is authoritative. Six hardware tables are owned by the hardware teammate. Do not change the schema. Writes go only through `device_configurations`. No `fan_force` or `humidifier_force`. Poll every 5 seconds; no Supabase Realtime.
- Weather beyond about two months is not a precise forecast. Three to four months is a low-confidence seasonal outlook.

## Engineering constraints

- Next.js 16.5.1 app router, React 19, TypeScript, Tailwind CSS 4, pnpm 11.17.0.
- Charts: Bklit UI registry in `components.json` at `https://bklit.com/r/{name}.json`. Valid installed items include area, line, pie, gauge, heatmap, ring, sparkline, bar, bar-depth, radar, radial.
- Installed icon sources include `@mui/icons-material` (Material Symbols) and `@meteocons/svg-static` for weather assets.
- Use `pnpm add --config.node-linker=hoisted ...` when adding dependencies.
- Never read or reference `.env`; it contains an exposed DB password. Rotate it outside this agent.
- Do not read `docs/AGENT.md`, `docs/PLAN.md`, `docs/DATA_CONTRACT.md`, or `.env` again unless the user asks.
- Run `pnpm exec tsc --noEmit`, `pnpm lint`, and `pnpm build` after changes.
- Run the Impeccable detector on changed UI targets when available.

## Current known gaps

- The user still does not accept the visual result as Material 3 Expressive enough.
- Lab detail subtabs were implemented as `md-tabs`; the user wants accordion/dropdown sections instead.
- Advisory and notification buttons were disconnected from the top card in one pass; the user wants the connected-container logic restored.
- Drone card was red-tinted while merely unavailable; use neutral disabled treatment unless truly disconnected.
- Some controls have weak padding/affordance, especially record buttons.
- Some “View all” / “More” actions lost chevrons.
- NOMA Brief still reads as a gradient more than a living surface.
- Motion is still not consistently origin-aware, blur/fade, or shared-axis.
- Module cards still need stronger state carried by the container.
- Scan history thumbnail treatment needs to stay consistent.
- There is no screenshot-based visual verification available in this environment, so do not claim the render is perfect.

## Definition of done

- No header, no footer, bottom floating nav.
- Weather grouped with greeting, today hero, six-day 2x3 grid, real weather icons, month side panel.
- Advisory card scrollable, mode switch changes content, action buttons control the card above and are visually connected.
- Labs sticky compact selector, detail below, accordion sections for Modules/Report/Doctor.
- Modules horizontal, collapsible, stateful containers, real toggles, reconnect states, side panel.
- Report with NOMA Brief loading state and Bklit charts/stats.
- Doctor with two big source cards, real record/file capture, honest analysis state, thumbnail scan history with scrim + info.
- Ask NOMA with a real confirm card.
- Material Web primitives and tokens used correctly; expressive shape/motion/state applied on top.
- `tsc`, lint, and build pass.
