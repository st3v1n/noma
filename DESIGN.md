# NOMA Design System

This document is the design contract for NOMA AI. It is grounded in Material Design 3 and Material 3 Expressive (M3E), checked against the live stylesheet and components in this repo. When a future change conflicts with this file, change the contract deliberately instead of drifting.

Sources:
- Material 3 foundations: https://m3.material.io/foundations
- M3 Expressive overview: https://m3.material.io/blog/building-with-m3-expressive
- Usability / applying M3 Expressive: https://m3.material.io/foundations/usability/applying-m-3-expressive
- Color roles: https://m3.material.io/styles/color/roles
- Typography: https://m3.material.io/styles/typography
- Shape: https://m3.material.io/styles/shape/overview-principles
- Motion physics: https://m3.material.io/styles/motion/overview/how-it-works and https://m3.material.io/styles/motion/overview/specs
- M3E web components: https://matraic.github.io/m3e/

## 1. Product direction

NOMA helps greenhouse and field operators read live conditions, act on advisories, and trust the numbers from their labs. The interface should feel calm, alive, and expressive: a soft botanical green canvas, white focus surfaces, clear tonal hierarchy, and purposeful motion that gives feedback and emotion without turning into noise.

Non-negotiables:
- Build with `@m3e/react` primitives and `NomaIcon` before writing custom controls.
- Use expressive shapes, blobs, and motion classes deliberately; never leave a screen as a plain web dashboard.
- Keep one clear focal point per block. The greeting is a welcoming white-on-green moment; weather is compact; advisory is a single continuity container; labs are grouped by lab.
- No persisted top header or footer. Floating bottom navigation and bottom-docked Ask input frame the flow.
- Data is honest: real Open-Meteo and lab data only. Missing data renders a pale no-data state with `--`, never invented values.
- Responsive first: the same hierarchy holds from 360 px mobile to desktop.

## 2. Material foundations in NOMA

### 2.1 Color roles and contrast

Material color roles map intent to tokens instead of ad-hoc hex values: primary roles for the main action, secondary/tonal roles for supporting controls, tertiary accents for small emphasis, and surface roles for large low-emphasis areas. Text and icons must only be used on their paired "on" role. Material color pairings target at least 3:1 for large text and UI, and 4.5:1 for normal text; verify any new pair.

NOMA roles:
- Canvas / surface: `#e9f5e8` page, `#eef8ec` fallback surface, `#ffffff` hero and drawer cards, `#f1f8ef` drawer surface, `#f3f9f2` quiet inner wells.
- Primary: `#1f7a33` for active states, selected day cards, primary actions, focus ring. On-primary: `#ffffff`.
- Primary/ink: `#10331c` headings, `#12331f` body, `#2f4d39` / `#42624f` secondary text, `#4b6553` helper text.
- Containers: `#e3f4dd` / `#eaf7e5` tonal green wells, `#fbf1cf` warm sun tone, `#dceeff` rain tone, `#e7eef2` cloud tone, `#e3f3d5` cloud-sun tone.
- Semantic status: `#d79a2b` watch, `#cf674f` high, `#81b7e8` / `#3b82b6` / `#1b568f` water demand steps. Avoid introducing unrelated hues for decoration.
- Charts: green-harmonized tokens `--chart-1` through `--chart-5`, `--chart-positive: #238636`, `--chart-negative: #b34234`.
- Error / storm: warm red surface `#fce5d9` with ink `#8f3018`; do not mix with green primary fills.

Rules:
- Do not put a yellow icon on a yellow card or a grey icon on a grey well. Every weather glyph sits on a pure white expressive blob or directly on a light tonal surface with strong contrast. No translucent grey icon wells and no grey drop-shadow filters.
- One primary action per section. Secondary/tertiary actions use tonal or text M3E buttons.
- Use surface tone changes and spacing for hierarchy before borders or shadows. Large soft shadows are reserved for the floating drawer/nav layers.
- Prefer white icon blobs/pills on colored cards; keep tinted cards soft (minimum text contrast 4.5:1).

### 2.2 Typography

Material's type scale pairs display/headline/title/body/label roles; emphasized styles add weight/width for key moments. NOMA uses Geist Sans with Geist Mono fallback and maps to M3 roles through `M3eHeading`:

- Display large: greeting (`noma-greeting-title`): emphasized, tight tracking (`-0.045em`), strong green ink on white hero.
- Headline small: section headings ("Weather", "Labs").
- Title medium: card and drawer titles.
- Body medium/small: descriptions and supporting text; secondary copy uses `#4b6553` or darker.
- Label small: eyebrows, stat labels, metadata; uppercase only for short tags, never long sentences.
- Numeric data uses tabular figures (`font-variant-numeric: tabular-nums`) and compact units next to values (`52°C`, `4.2 mm`).

Rules:
- Avoid too many type sizes and weights in one card. Emphasis comes from scale contrast, not from bolding everything.
- Essential labels remain legible at 10–11 px only when secondary; primary values stay 16 px+ on desktop and 14 px+ on mobile.
- Use sentence case for headings and actions ("Open weather forecast", not "MORE DATA").

### 2.3 Shape

M3 Expressive expands shape into a playful system: mixed round and sharp corners create tension, shape morph communicates state, and abstract shapes add delight when used sparingly. Shape is expressive, not a strict semantic code — do not assign one fixed meaning to one blob.

NOMA shape scale:
- Hero container: 30 px radius (24 px on mobile).
- Cards/sections: 22–28 px; asymmetric pairs such as `28px 18px 28px 18px` and `22px 16px 22px 16px` create the expressive silhouette.
- Compact tiles: 18 px / 14 px alternating corners.
- Pills/chips: full round (9999 px).
- Icon shapes: `M3eShape` expressive masks (`sunny`, blob morph classes) with container sizes 76–108 px for hero/now icons and 28–38 px rounded blobs for list/tile icons.
- Shapes used in motion: `noma-blob-breathe`, `noma-module-shape-morph`, bubble floats, and the advisory/lab switch track. Keep these classes working; they are part of the design, not decoration to remove.

Rules:
- Keep touchable controls large enough even when using smaller decorative shapes.
- Shapes must not hide icon contrast: place colorful weather glyphs on white blobs, not on same-hue fills.
- Mix shape families intentionally per block; do not scatter random radii.

### 2.4 Motion

M3 Expressive replaces duration/easing primitives with spring-based motion physics. Two schemes exist: Expressive (bounces/overshoots, for hero moments and key interactions) and Standard (eases with minimal bounce, for utilitarian motion). Springs have two kinds:
- Spatial springs animate position, size, rotation, and shape; they may overshoot and settle.
- Effects springs animate color and opacity; they never overshoot.
Speeds are fast (small components), default (most motion, partial-screen surfaces), and slow (full-screen changes).

Web fallback curves from Material's spec:
- Expressive spatial: fast 350 ms `cubic-bezier(0.42, 1.67, 0.21, 0.90)`; default 500 ms `cubic-bezier(0.38, 1.21, 0.22, 1.00)`; slow 650 ms `cubic-bezier(0.39, 1.29, 0.35, 0.98)`.
- Expressive effects: fast 150 ms `cubic-bezier(0.31, 0.94, 0.34, 1.00)`; default 200 ms `cubic-bezier(0.34, 0.80, 0.34, 1.00)`; slow 300 ms `cubic-bezier(0.34, 0.88, 0.34, 1.00)`.
- Standard spatial (current NOMA default for drawer/controls): `cubic-bezier(0.27, 1.06, 0.18, 1.00)` at 260–350 ms.
- Standard effects: same curves as expressive effects.

NOMA motion inventory (must remain present):
- `noma-blob-breathe`: 3.2 s ease-in-out alternate for organic advisory/hero blobs.
- `noma-bubble-float-a/b`: ambient floating bubbles around expressive headers/toggles.
- `noma-module-shape-morph`: 3.4 s ease-in-out alternate morphing module shape.
- `noma-drawer-in`: 260 ms expressive ease for right-side sheets.
- `noma-blur-in`: 180–240 ms content reveal.
- Advisory active toggle: blob/shape morph + color swap when toggling; lab module enabled state morphs its shape.

Rules:
- Motion explains state changes (selected day, toggled advisory, active module, opening drawer); continuous ambient motion stays slow and low-amplitude.
- Use spatial curves for movement/shape and effects curves for color/opacity. Avoid bounce on critical numeric readouts.
- Respect `prefers-reduced-motion: reduce`: all animation/transition durations collapse (already enforced globally).
- Do not replace native M3E button/switch/ripple motion with custom jank.

### 2.5 Layout and containment

Usability tactics: clear scale and placement, consistent color roles, calm balanced layouts, grouping with containment, and one primary goal per page. The product flows vertically:

1. Greeting (white hero surface on green canvas) — establishes tone, time, and place.
2. Weather — compact today card plus six-day scan; opens the detailed weather drawer.
3. Advisory / activity log — conjoined continuity container with sticky control card and sliding cards.
4. Labs — white grouped container with lab switcher, module accordion/morph states, report and doctor surfaces.
5. Floating bottom nav + Ask bar — persistent navigation and questions; page bottom padding 116–124 px.

Layout tokens:
- Canvas max width 1360 px; desktop padding 28 px 30 px; mobile 16 px 14 px.
- Hero card radius 30 px; internal blocks 22–28 px; gaps 8–12 px for dense grids, 16–24 px between sections.
- Drawers: default 620 px, wide 1040 px (max 1080 px), 10 px inset, radius 28 px; full-screen on <=600 px.
- Breakpoints: 960 px collapses two-column grids to one; 600 px switches compact mobile spacing, full-width drawer/page sheets, and horizontal weather chips.

### 2.6 Interaction and accessibility

- Use semantic `<button>` elements for day chips; cards and role=button containers respond to Enter/Space with visible focus.
- Focus ring: 2 px primary `#1f7a33` outline with 2 px offset.
- Touch targets: 44 px minimum for primary controls; compact icon buttons get comfortable hit areas.
- Provide `aria-label` for icon-only actions and day chips; use `aria-pressed` for selected/toggle states where appropriate.
- InfoTips (`InfoTip` + `lib/glossary.ts`) are the single glossary pattern: tap/click to open a modal popover with term detail and an optional model tag; every key metric label keeps its InfoTip.
- Color is never the only signal: disease/water dots pair color with labels and InfoTips; selected states use filled surface + white text + shape; disabled controls reduce contrast and use `cursor: not-allowed`.
- Weather glyphs are decorative (`alt=""`, `aria-hidden`); readable labels carry meaning.

## 3. M3E component contract

Use these wrappers from `components/noma/m3e.tsx`:
- `M3eButton` variants: filled for the single main action, tonal for secondary actions (e.g. "Open weather forecast"), text/outlined for quiet actions; sizes small/medium.
- `M3eButtonGroup variant="connected"`: segmented choices such as Past 14 days vs Today & next 16 days, chart metric, Insights vs Field model.
- `M3eHeading` with `variant="display|headline|title"` and `emphasized` for focal headings.
- `M3eShape`: expressive icon containers and blob accents; always size through `--m3e-shape-size` and color through `--m3e-shape-container-color`.
- `M3eIconButton` for icon-only actions (close, tune, nav); `M3eIcon`/`NomaIcon` only with registered rounded icon imports.
- `M3eSwitch`, `M3eSlider`, `M3eFormField`, `M3eSelect`, `M3eExpansionPanel`, `M3eCard`, `M3eSuggestionChip` where M3E has a native equivalent.
- Do not invent custom tab text buttons or fake pill buttons when an M3E button/group exists. Do not use "More data" as a generic label; name the destination ("Open weather forecast").

## 4. Weather experience spec

Main weather block:
- Compact today card: temperature, condition, sunrise/sunset, UV badge, and four readings (humidity, VPD, wind, ET0) in white wells; white blob hero icon; no graph in the main panel.
- Six next days: compact tonal mini cards in a 2x3 grid on desktop (soft sun/rain/cloud tones, white asymmetric icon blob, weekday, high/low, rain chance, disease/water dots). On <=600 px they become a single horizontally scrollable row of small chips under today's card.
- CTA is an M3E tonal button "Open weather forecast" with a trailing chevron; the whole today card and each day chip also open the drawer on that date.
- No yellow-on-yellow or grey-on-grey icon treatment; keep mini cards shallow (padding 9–10 px, icon blob 38 px desktop / 34 px mobile, 32/28 px glyphs).

Weather drawer ("Weather & field rules"):
- Calm, grouped layout in the wide drawer: now summary panel (blob icon, temp, condition, high/low, rain chance, and four inline facts), a card with range toggle + legend + horizontal day strip, a two-column area with hourly chart + selected-day facts on the left and disease pressure gauge + field guidance list on the right.
- Disease gauge uses three cohesive green tones (`#14532d`, `#1f7a33`, `#8bc34a`) and matching legend; no rainbow segments.
- Insights/Field model use an M3E connected button group and simple icon/label/value list rows; no noisy gradient bars or tiny custom tabs.
- Footer attribution: "Weather data from Open-Meteo · field moisture and soil temperature are modelled estimates."

Greeting:
- White-on-green hero; time-based line ("Good morning." etc.) derived from the live weather timestamp, with formatted date, location, and elevation from the live bundle. Loading state says "Hello." / "Reading live outside weather…" rather than mock data.

## 5. Review checklist

Before merging UI changes:
- [ ] M3E primitives used for buttons, button groups, headings, shapes, switches, sliders, forms.
- [ ] Focal point and hierarchy are clear; no competing large elements or duplicate primary CTAs.
- [ ] Color roles/contrast verified; icons contrast against their surfaces; no yellow-on-yellow or grey icon wells.
- [ ] Weather panel stays compact; desktop 2x3 minis are small; mobile shows today then six scrollable chips.
- [ ] Expressive shape/motion classes (`noma-blob-breathe`, `noma-bubble-float-*`, `noma-module-shape-morph`, advisory/lab toggle, drawer-in) are intact.
- [ ] All labels keep InfoTips/glossary entries; no mock weather or fake numbers; no-data states are pale with `--`.
- [ ] Keyboard focus, aria labels/pressed states, reduced motion, and mobile <=600 px behavior verified.
- [ ] `pnpm exec tsc --noEmit`, `pnpm lint`, and `pnpm build` pass.
