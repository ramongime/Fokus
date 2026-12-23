import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { DEFAULT_SETTINGS } from "../../constants/settings";
import { normalizeSettings } from "./timerLogic";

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
  const [isLoaded, setIsLoaded] = useState(false);

  // Carrega as configurações salvas ao abrir o app
  useEffect(() => {
    const getData = async () => {
      try {
        const jsonValue = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
        if (jsonValue != null) {
          try {
            setSettings(normalizeSettings(JSON.parse(jsonValue)));
          } catch (parseError) {
            console.warn(
              "Configurações salvas inválidas, usando padrão",
              parseError,
            );
          }
        }
        setIsLoaded(true);
      } catch (e) {
        // Sem isLoaded, nada é gravado e as configurações salvas não são sobrescritas
        console.warn("Erro ao carregar configurações", e);
      }
    };
    getData();
  }, []);

  // Salva a cada mudança, mas só depois de carregar (para não gravar os padrões por cima)
  useEffect(() => {
    if (!isLoaded) {
      return;
    }
    AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings)).catch(
      (e) => console.warn("Erro ao salvar configurações", e),
    );
  }, [settings, isLoaded]);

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
    setSettings((oldState) => normalizeSettings({ ...oldState, ...raw }));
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
