import { createContext, useCallback, useMemo, useState } from "react";
import { DEFAULT_SETTINGS } from "../../constants/settings";
import { normalizeSettings } from "./settingsLogic";
import { usePersistedStorage } from "./usePersistedStorage";

/*
 * Configurações do usuário (emendar ciclos, durações, intervalo da pausa longa),
 * salvas no aparelho. Todo valor passa por normalizeSettings, que completa com os
 * padrões e respeita os limites de constants/settings.js.
 */
export const SettingsContext = createContext();

// Os valores numéricos aceitam número ou função do valor atual, como no setState
const resolveValue = (next, current) =>
  typeof next === "function" ? next(current) : next;

const SETTINGS_STORAGE_KEY = "fokus-settings";

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const hydrateSettings = useCallback((parsed) => {
    setSettings(normalizeSettings(parsed));
  }, []);

  const { isLoaded } = usePersistedStorage({
    storageKey: SETTINGS_STORAGE_KEY,
    onHydrate: hydrateSettings,
    valueToSave: settings,
    parseErrorMessage: "Configurações salvas inválidas, usando padrão",
    loadErrorMessage: "Erro ao carregar configurações",
    saveErrorMessage: "Erro ao salvar configurações",
  });

  const setAutoStartCycles = useCallback((autoStartCycles) => {
    setSettings((oldState) => ({
      ...oldState,
      autoStartCycles: Boolean(autoStartCycles),
    }));
  }, []);

  const markWelcomeSeen = useCallback(() => {
    setSettings((oldState) => ({ ...oldState, hasSeenWelcome: true }));
  }, []);

  const setVibrate = useCallback((vibrate) => {
    setSettings((oldState) => ({ ...oldState, vibrate: Boolean(vibrate) }));
  }, []);

  const setDistinctSounds = useCallback((distinctSounds) => {
    setSettings((oldState) => ({
      ...oldState,
      distinctSounds: Boolean(distinctSounds),
    }));
  }, []);

  // Ex.: setDuration("focus", 50) -> foco de 50 minutos
  const setDuration = useCallback((typeId, minutes) => {
    setSettings((oldState) =>
      normalizeSettings({
        ...oldState,
        durations: {
          ...oldState.durations,
          [typeId]: resolveValue(minutes, oldState.durations[typeId]),
        },
      }),
    );
  }, []);

  const setLongBreakInterval = useCallback((longBreakInterval) => {
    setSettings((oldState) =>
      normalizeSettings({
        ...oldState,
        longBreakInterval: resolveValue(
          longBreakInterval,
          oldState.longBreakInterval,
        ),
      }),
    );
  }, []);

  const setDailyFocusGoal = useCallback((dailyFocusGoal) => {
    setSettings((oldState) =>
      normalizeSettings({
        ...oldState,
        dailyFocusGoal: resolveValue(dailyFocusGoal, oldState.dailyFocusGoal),
      }),
    );
  }, []);

  // Restaura as configurações de um backup (normalizadas, como qualquer valor salvo)
  const replaceSettings = useCallback((raw) => {
    setSettings((oldState) =>
      normalizeSettings({
        ...oldState,
        ...raw,
        hasSeenWelcome: oldState.hasSeenWelcome || raw?.hasSeenWelcome === true,
      }),
    );
  }, []);

  const value = useMemo(
    () => ({
      settings,
      isLoaded,
      replaceSettings,
      setAutoStartCycles,
      setVibrate,
      setDistinctSounds,
      markWelcomeSeen,
      setDuration,
      setLongBreakInterval,
      setDailyFocusGoal,
    }),
    [
      settings,
      isLoaded,
      replaceSettings,
      setAutoStartCycles,
      setVibrate,
      setDistinctSounds,
      markWelcomeSeen,
      setDuration,
      setLongBreakInterval,
      setDailyFocusGoal,
    ],
  );

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}
