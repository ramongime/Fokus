# 0010. Android Exact Alarm Permissions (`SCHEDULE_EXACT_ALARM` and `USE_EXACT_ALARM`)

**Status**: Accepted  
**Date**: 2026-12-23  

## Context

On Android 12+, local scheduled notifications are batched by the OS under power-saving windows unless the app holds exact-alarm capability. Starting in Android 14 (API 34), `SCHEDULE_EXACT_ALARM` is denied by default on new installs until the user manually enables "Alarms & reminders" in system settings. In testing a 2-minute focus cycle without `USE_EXACT_ALARM`, the completion notification arrived 80 seconds late (`window=+1m20s`).

## Decision

Declare both `android.permission.SCHEDULE_EXACT_ALARM` (for Android 12) and `android.permission.USE_EXACT_ALARM` (automatically granted on install on Android 13+) in `app.json`. With `USE_EXACT_ALARM`, the OS schedules cycle alerts with `window=0` (observed delivery latency: 43 ms) without forcing users through a system settings detour.

## Considered Options

- **`SCHEDULE_EXACT_ALARM` only**: Denied by default on Android 14+, breaking exact Pomodoro completion alerts out of the box and requiring an onboarding permission prompt to system settings.
- **Inexact alarms / foreground service**: Inexact alarms defeat the core promise of timely cycle endings; a continuous foreground service drains battery and adds unnecessary OS overhead.

## Consequences

- Google Play restricts `USE_EXACT_ALARM` strictly to alarm, timer, and calendar apps and requires a declaration justifying the permission when publishing to the Play Store (Fokus qualifies as a Pomodoro timer).
- Removing `USE_EXACT_ALARM` later silently reintroduces delayed cycle notifications on Android 14+ devices.
