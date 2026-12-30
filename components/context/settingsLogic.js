/*
 * Normalização das configurações do usuário em funções puras (sem React nem armazenamento).
 * Completa valores ausentes com os padrões e garante os limites de constants/settings.js.
 */
import { DEFAULT_SETTINGS, SETTINGS_LIMITS } from "../../constants/settings";

const clamp = (value, { min, max }) => Math.min(max, Math.max(min, value));

const toBoundedInt = (raw, fallback, limits) => {
  const numeric = Number(raw);
  const valid =
    Number.isFinite(numeric) && numeric !== 0 ? Math.round(numeric) : fallback;
  return clamp(valid, limits);
};

// Completa com os padrões e corrige valores fora dos limites (ex.: dados antigos)
export const normalizeSettings = (saved = {}) => {
  const source =
    saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  const savedDurations =
    source.durations &&
    typeof source.durations === "object" &&
    !Array.isArray(source.durations)
      ? source.durations
      : {};
  return {
    autoStartCycles:
      typeof source.autoStartCycles === "boolean"
        ? source.autoStartCycles
        : DEFAULT_SETTINGS.autoStartCycles,
    vibrate:
      typeof source.vibrate === "boolean"
        ? source.vibrate
        : DEFAULT_SETTINGS.vibrate,
    distinctSounds:
      typeof source.distinctSounds === "boolean"
        ? source.distinctSounds
        : DEFAULT_SETTINGS.distinctSounds,
    hasSeenWelcome: source.hasSeenWelcome === true,
    longBreakInterval: toBoundedInt(
      source.longBreakInterval,
      DEFAULT_SETTINGS.longBreakInterval,
      SETTINGS_LIMITS.longBreakInterval,
    ),
    dailyFocusGoal: toBoundedInt(
      source.dailyFocusGoal,
      DEFAULT_SETTINGS.dailyFocusGoal,
      SETTINGS_LIMITS.dailyFocusGoal,
    ),
    durations: Object.fromEntries(
      Object.keys(DEFAULT_SETTINGS.durations).map((id) => [
        id,
        toBoundedInt(
          savedDurations[id],
          DEFAULT_SETTINGS.durations[id],
          SETTINGS_LIMITS.durations[id],
        ),
      ]),
    ),
  };
};
