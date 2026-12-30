# AGENTS.md

Fokus is an offline-first Pomodoro timer and task manager built with React Native, Expo, and Expo Router (UI in `pt-BR`). Inspect `package.json` for dependencies and versions.

## Context Pointers

- **Architecture, storage schema & runtime boundaries**: Read [`CONTEXT.md`](CONTEXT.md) before changing providers, persistence, or background timer behavior.
- **Domain vocabulary (`pt-BR`)**: Read [`GLOSSARY.md`](GLOSSARY.md) when naming cycles, tasks, stats, or alerts.
- **Architectural decisions**: Read [`ADRs/`](ADRs/) (`0001`–`0010`; note this repo uses `ADRs/` rather than `docs/adr/`).
- **Planned initiatives**: Read [`ROADMAP.md`](ROADMAP.md) before adding native iOS Live Activities, an Android Quick Settings Tile, or OLED Zen mode.

## Commands

Non-interactive shells may default to Node 20. Prefix `PATH` with Node 24 (`export PATH="$HOME/.nvm/versions/node/v24.21.0/bin:$PATH"`) or run `nvm use` first.

```bash
npm run lint && npm run format:check && npm test
npm audit --omit=dev --audit-level=high
npx expo export --platform android --output-dir dist
```

## Architecture & Domain Invariants

- **Provider order**: Keep `SettingsProvider` > `TasksProvider` > `TimerProvider` in `app/_layout.jsx` so timer state always reads loaded settings and tasks.
- **Pure logic engines**: Keep `components/context/timerLogic.js`, `settingsLogic.js`, `historyLogic.js`, `taskLogic.js`, `backupLogic.js`, and `widgets/widgetLogic.js` pure functions (accepting `now` explicitly when time-dependent), free of React hooks, `Date.now()`, or I/O.
- **Presentational components**: Consume context hooks (`use*Context`) in route screens (`app/`) and `widgets/WidgetSync.jsx`, passing data and callbacks to `components/` via props (enforced by `eslint.config.js`).
- **Storage mount barrier**: Gate every `AsyncStorage` write behind a successful load (`usePersistedStorage`); `isLoaded` means the read settled. Gate `TimerProvider` ticks and `startTimer` behind `isLoaded && settingsLoaded && tasksLoaded`.
- **Target timestamp projection**: Compute remaining time as `endTime - Date.now()` from planned segment deadlines rather than tick-decrement counters.
- **Desktop viewport bounds**: Constrain screen containers and modal sheets on web to `maxWidth: 380`–`520` centered horizontally.
- **String task IDs**: Format and compare task IDs strictly as strings (`Date.now().toString()`), coercing legacy numeric IDs on load.

## Environment Gotchas

- **Node 22.13+ (`24` in `.nvmrc`)**: Non-interactive shells may default to Node 20; switch to Node 24 before `npx expo` or `npm ci`.
- **Android exact alarms**: Preserve `SCHEDULE_EXACT_ALARM` (Android 12) and `USE_EXACT_ALARM` (13+; the former is denied by default on 14+) in `app.json` for locked-screen alarm precision.
- **Immutable Android notification channels**: Create new channel IDs when changing sound or vibration policies; `timer` and `cycles-break-*` are purged on startup.
- **Notification sound file names**: Become Android resource names, so keep them lowercase and avoid Java reserved words (`break.wav` broke `expo prebuild`; it is now `pause.wav`).
- **Widgets**: On Android, `plugins/withWidgetUpdatePeriod.js` sets `updatePeriodMillis` (30 min) on the generated widget XML and the widget hides `focusCount` when `focusDay` is not today. On iOS, timeline props are written to `UserDefaults` (plist), so avoid `null` or `undefined` in `WidgetSync` snapshot/timeline payloads (use `0` for empty `timerEndTime`).
- **Web SPA shell & bundle**: Keep `web.output: "single"` and `asyncRoutes.web: false` in `app.json`, and keep `public/index.html` background color synced with `colors.background` (`constants/theme.js`).
- **Web audio, notification & backup parity**: Keep the 5 exported signatures in `services/audioService.web.js` (`prepareCycleSounds`, `playCycleSound`, `scheduleCycleAlarms`, `cancelCycleAlarms`, `releaseCycleSounds`) aligned with `services/audioService.js`, notification stubs/constants in `components/context/timerNotifications.web.js` aligned with `components/context/timerNotifications.js`, and `services/backupStorage.web.js` (`pick`, `share`) aligned with `services/backupStorage.js`.
- **React 19 + RNTL v14 async tests**: Always `await render(...)` and `await renderHook(...)`.
- **Dependency guardrails**: `.npmrc` sets `ignore-scripts=true`. Avoid `npx expo install --fix` (it downgrades 8 packages intentionally kept above SDK 58 defaults) and avoid `npm audit fix --force` (triggers breaking major downgrades).
- **Screenshots script**: `npm run screenshots` requires one-time `npx playwright install chromium` and outputs to `docs/screenshots/` and `docs/banner.png`.
