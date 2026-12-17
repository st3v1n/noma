# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Lab operators checking greenhouse conditions, acting on alerts, and reviewing plant health from one dashboard. They need a calm daily view and fast access to module controls, scans, and reports.

## Product Purpose

NOMA AI gives a daily intelligence view of labs: weather, lab trends, activity logs, module states, plant diagnosis, and AI forecast/report details. Success is an operator understanding what needs attention and acting without navigating away from one page.

## Positioning

One page plus right-side drawers: every lab, module, doctor result, and report stays reachable without creating new pages. Active labs can use module controls; advisory labs give recommendations only.

## Operating Context

Six-day hackathon demo. Data is mocked and labeled Simulated or Recorded sample. Weather can show week, month, up to two months ahead; three to four months is only a low-confidence seasonal outlook, not a precise forecast. No auth is needed for the demo.

## Capabilities and Constraints

- Greeting first, then forecast, then horizontal overview, then action/advisor log, then labs.
- Horizontal overview cards are scrollable and summarize everything shown below.
- Active mode has a subtle moving edge; advisory mode has no animation.
- Action/advisor block is also the notification and alert center, severity color coded.
- Labs include module tiles, Doctor, Report, and an Add module item.
- Add lab tile is the same size as lab cards and doubles as the empty state.
- Module cards show quick stats/icons, disconnected grey/red states, reconnect, and open a near-full-width right drawer for info and config.
- Doctor supports image/video upload with progress, a disabled greyed drone/thermal-camera action, scan result screenshot, annotated video with bounding boxes, tracking logs, and scan history.
- Reports use Bklit charts for forecast details, maps, donuts, pills, and stats.
- Ask NOMA is a dock, not a basic note; it can propose changes only through a Confirm card.
- Use Material Design 3 for Web tokens/components, not the MUI React component library.
- Use Bklit UI recipes/components for charts. Use real designed SVG/icon assets, not hand-written SVG.

## Brand Commitments

- Product name: NOMA AI.
- Voice: plain-language, calm, and honest.
- Material 3 Web visual language with a green-tinted lab control-room feel.
- Mandatory Simulated and Recorded sample badges on non-live and canned data.

## Evidence on Hand

Existing mock data in `lib/noma-mock.ts`, docs in `docs/`, installed Bklit chart source in `components/charts/`, and installed Material Web components in `node_modules/@material/web`.

## Product Principles

1. One page and drawers before new routes.
2. Show real lab structure and module state, not generic dashboard cards.
3. Never fake live data, accuracy, or hardware capability.
4. Alerts are severity-coded and actionable.
5. Choose designed icon/illustration assets over hand-drawn SVG.
