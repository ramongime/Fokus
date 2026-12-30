import { useEffect } from "react";
import { Platform } from "react-native";
import useSettingsContext from "../components/context/useSettingsContext";
import useTimerContext from "../components/context/useTimerContext";
import FokusWidget from "./FokusWidget";
import { buildWidgetSnapshot, buildWidgetTimeline } from "./widgetLogic";

export default function WidgetSync() {
  const { settings, isLoaded: settingsLoaded } = useSettingsContext();
  const {
    isLoaded: timerLoaded,
    timerType,
    seconds,
    timerRunning,
    timerPaused,
    todayCount,
    seriesCount,
    segments,
    history,
  } = useTimerContext();
  const minutesRemaining = Math.ceil(seconds / 60);
  // Rodando, o widget mostra só minutos: arredonda para o efeito não rodar (e não
  // atualizar o widget nativo) a cada segundo, apenas quando o minuto muda
  const displaySeconds = timerRunning ? minutesRemaining * 60 : seconds;

  useEffect(() => {
    if (!settingsLoaded || !timerLoaded) {
      return;
    }

    const now = Date.now();
    try {
      const p = FokusWidget.updateSnapshot(
        buildWidgetSnapshot({
          settings,
          timerType,
          displaySeconds,
          timerRunning,
          timerPaused,
          todayCount,
          segments,
          now,
        }),
      );
      if (p && typeof p.catch === "function") {
        p.catch((e) =>
          console.warn("FokusWidget updateSnapshot async error:", e),
        );
      }
    } catch (e) {
      console.warn("FokusWidget updateSnapshot error:", e);
    }

    if (
      Platform.OS !== "ios" ||
      typeof FokusWidget.updateTimeline !== "function"
    ) {
      return;
    }

    const timeline = buildWidgetTimeline({
      settings,
      timerType,
      displaySeconds,
      minutesRemaining,
      timerRunning,
      timerPaused,
      todayCount,
      seriesCount,
      segments,
      history,
      now,
    });
    if (!timeline) {
      return;
    }

    try {
      const p = FokusWidget.updateTimeline(timeline);
      if (p && typeof p.catch === "function") {
        p.catch((e) =>
          console.warn("FokusWidget updateTimeline async error:", e),
        );
      }
    } catch (e) {
      console.warn("FokusWidget updateTimeline error:", e);
    }
  }, [
    settingsLoaded,
    timerLoaded,
    settings,
    timerType,
    displaySeconds,
    minutesRemaining,
    timerRunning,
    timerPaused,
    todayCount,
    seriesCount,
    segments,
    history,
  ]);

  return null;
}
