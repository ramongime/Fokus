import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AppState } from "react-native";
import { DEFAULT_SETTINGS } from "../../constants/settings";
import {
  cancelCycleAlerts,
  dismissOngoingAlert,
  notifyForegroundCompletion,
  releaseCycleAlerts,
  rescheduleRemainingCycleAlerts,
  scheduleCycleAlerts,
  updateOngoingAlert,
} from "../../services/cycleAlerts";
import {
  addFocusSessions,
  getTodayCount,
  historyFromLegacyStats,
  MAX_TASK_ID_LENGTH,
  mergeHistory,
  normalizeHistory,
} from "./historyLogic";
import {
  addFocusToSeries,
  buildPlan,
  countFinishedSegments,
  getDurationSeconds,
  getElapsedMs,
  getNextTypeId,
  getRemainingSeconds,
  getSegmentMinutes,
  getSeriesCount,
  getTypeById,
  normalizeElapsedMs,
  normalizeSavedSegments,
  normalizeSeries,
} from "./timerLogic";
import { usePersistedStorage } from "./usePersistedStorage";
import useSettingsContext from "./useSettingsContext";
import useTaskContext from "./useTaskContext";

/*
 * Estado do timer Pomodoro.
 *
 * Em vez de um contador que diminui a cada segundo, o timer guarda o horário em que cada
 * ciclo termina (`segments`). O tempo na tela é sempre "término - agora". Assim, se o
 * celular bloquear e o JavaScript ficar congelado, ao voltar o valor já está certo.
 *
 * Fluxo:
 *   play   -> buildPlan monta os ciclos e scheduleCycleAlerts agenda os avisos
 *   tick   -> descobre em qual ciclo estamos, contabiliza os que terminaram e atualiza a tela
 *   pausa  -> guarda o tempo restante e cancela os alertas
 *   fim    -> para no próximo modo sugerido (pausa curta, longa ou foco)
 */
export const TimerContext = createContext();
// O tempo restante muda a cada segundo; fica num contexto separado para que só quem
// mostra o relógio (tela do timer) renderize a cada segundo, e não o menu ou o histórico
export const TimerSecondsContext = createContext(null);

const TIMER_STORAGE_KEY = "fokus-timer";

const normalizeTaskId = (rawId) => {
  if (rawId == null) {
    return null;
  }
  const id = String(rawId).trim();
  return id !== "" && id.length <= MAX_TASK_ID_LENGTH ? id : null;
};

export function TimerProvider({ children }) {
  const { settings, isLoaded: settingsLoaded } = useSettingsContext();
  const { tasks, isLoaded: tasksLoaded, addPomodorosToTask } = useTaskContext();

  const [typeId, setTypeId] = useState("focus");
  // Tempo restante de um ciclo pausado no meio; null = duração cheia do modo
  const [pausedSeconds, setPausedSeconds] = useState(null);
  // Quanto o ciclo pausado já rodou (ms), para o histórico contar o foco inteiro
  const [pausedElapsedMs, setPausedElapsedMs] = useState(0);
  // Ciclos planejados enquanto o timer roda: [{ typeId, endTime }]; null = parado
  const [segments, setSegments] = useState(null);
  // Quantos ciclos do plano já terminaram e foram contabilizados
  const [processed, setProcessed] = useState(0);
  const [liveSeconds, setLiveSeconds] = useState(0);
  // Focos por dia: { "2026-09-26": { count, minutes } }
  const [history, setHistory] = useState({});
  // Série de focos até a pausa longa: { count, lastEndTime }; atravessa a meia-noite
  // se você está focando nela. null = ainda não registrada (usa os focos de hoje)
  const [series, setSeries] = useState(null);
  const [currentTaskId, setCurrentTaskId] = useState(null);
  // Atualizado a cada minuto para o contador do dia virar à meia-noite
  const [clock, setClock] = useState(() => Date.now());

  // Cópias em ref para o tick ler o valor mais recente sem esperar um novo render.
  // Evita contar o mesmo ciclo duas vezes se dois ticks rodarem seguidos e evita
  // recriar o setInterval durante o ciclo quando history ou currentTaskId mudam.
  const segmentsRef = useRef(null);
  const processedRef = useRef(0);
  const historyRef = useRef(history);
  const seriesRef = useRef(series);
  const settingsRef = useRef(settings);
  const currentTaskIdRef = useRef(currentTaskId);
  const ongoingEndTimeRef = useRef(null);
  const appStateRef = useRef(AppState.currentState);
  const osAlertsArmedRef = useRef(false);
  const scheduledTaskKeyRef = useRef(null);

  // Atualiza o plano e o state juntos, para ref e state nunca ficarem diferentes
  const updateRun = useCallback((newSegments, newProcessed) => {
    segmentsRef.current = newSegments;
    processedRef.current = newProcessed;
    setSegments(newSegments);
    setProcessed(newProcessed);
  }, []);

  const hydrateTimer = useCallback(
    (saved) => {
      if (!saved || typeof saved !== "object" || Array.isArray(saved)) {
        return;
      }
      // timerTypeId, seconds e endTime vêm da versão anterior do timer
      const savedTypeId = getTypeById(saved.typeId ?? saved.timerTypeId).id;
      setTypeId(savedTypeId);
      const rawPaused = saved.pausedSeconds ?? saved.seconds;
      setPausedSeconds(
        typeof rawPaused === "number" &&
          Number.isFinite(rawPaused) &&
          rawPaused >= 0
          ? rawPaused
          : null,
      );
      setPausedElapsedMs(normalizeElapsedMs(saved.pausedElapsedMs));
      // `stats` é o contador só de hoje da versão anterior
      const initialHistory =
        saved.history &&
        typeof saved.history === "object" &&
        !Array.isArray(saved.history)
          ? normalizeHistory(saved.history)
          : historyFromLegacyStats(
              saved.stats,
              DEFAULT_SETTINGS.durations.focus,
            );
      historyRef.current = initialHistory;
      setHistory(initialHistory);
      const savedSeries = normalizeSeries(saved.series);
      seriesRef.current = savedSeries;
      setSeries(savedSeries);
      const normalizedTaskId = normalizeTaskId(saved.currentTaskId);
      currentTaskIdRef.current = normalizedTaskId;
      setCurrentTaskId(normalizedTaskId);
      const validSegments = normalizeSavedSegments(saved.segments);
      if (validSegments) {
        const savedProcessed =
          Number.isInteger(saved.processed) && saved.processed >= 0
            ? Math.min(saved.processed, validSegments.length)
            : 0;
        updateRun(validSegments, savedProcessed);
      } else if (
        typeof saved.endTime === "number" &&
        Number.isFinite(saved.endTime)
      ) {
        updateRun([{ typeId: savedTypeId, endTime: saved.endTime }], 0);
      }
    },
    [updateRun],
  );

  // Valores derivados: calculados a cada render, não guardados
  const timerRunning = segments != null;
  // Parado no meio de um ciclo (o play continua de onde parou)
  const timerPaused = !timerRunning && pausedSeconds != null;
  const timerType = getTypeById(typeId);
  const seconds = timerRunning
    ? liveSeconds
    : (pausedSeconds ?? getDurationSeconds(typeId, settings));
  const todayCount = getTodayCount(history, clock);
  const seriesCount = getSeriesCount(series, todayCount, clock);
  const currentTask = tasks.find((t) => t.id === currentTaskId) ?? null;
  const currentTaskAlertKey = currentTask
    ? `${currentTask.id}\0${currentTask.description}`
    : currentTaskId;

  // `usePersistedStorage` só grava depois de `isLoaded`, então `settingsLoaded && tasksLoaded`
  // já equivale a `ready` no momento da escrita, evitando estado espelhado ou efeito extra.
  const persistedTaskIdForSave =
    settingsLoaded && tasksLoaded && currentTaskId != null && !currentTask
      ? null
      : currentTaskId;

  // Salva sempre que algo relevante muda (o tempo ao vivo não precisa ser salvo)
  const valueToSave = useMemo(
    () => ({
      typeId,
      pausedSeconds,
      pausedElapsedMs,
      segments,
      processed,
      history,
      series,
      currentTaskId: persistedTaskIdForSave,
    }),
    [
      typeId,
      pausedSeconds,
      pausedElapsedMs,
      segments,
      processed,
      history,
      series,
      persistedTaskIdForSave,
    ],
  );

  const { isLoaded } = usePersistedStorage({
    storageKey: TIMER_STORAGE_KEY,
    onHydrate: hydrateTimer,
    valueToSave,
    parseErrorMessage: "Estado do timer inválido, usando padrão",
    loadErrorMessage: "Erro ao carregar o timer",
    saveErrorMessage: "Erro ao salvar o timer",
  });

  // Só processa ciclos depois de tudo carregado, senão os pomodoros somados numa tarefa
  // seriam sobrescritos quando a lista de tarefas terminasse de carregar
  const ready = isLoaded && settingsLoaded && tasksLoaded;
  const persistedTaskId =
    ready && currentTaskId != null && !currentTask ? null : currentTaskId;

  useEffect(() => {
    historyRef.current = history;
    settingsRef.current = settings;
    currentTaskIdRef.current = persistedTaskId;
  }, [history, settings, persistedTaskId]);

  // Força um render por minuto e ao voltar para o app, para o "focos hoje" virar o dia
  useEffect(() => {
    const updateClock = () => setClock(Date.now());
    const intervalId = setInterval(updateClock, 60 * 1000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        updateClock();
      }
    });
    return () => {
      clearInterval(intervalId);
      subscription?.remove();
    };
  }, []);

  // Libera os players de áudio ao desmontar o provider
  useEffect(() => {
    return () => {
      releaseCycleAlerts();
    };
  }, []);

  const reconcileFinished = useCallback(
    (plan, finished, now) => {
      const currentSettings = settingsRef.current;
      const currentHistory = historyRef.current;
      if (finished <= processedRef.current) {
        return getSeriesCount(
          seriesRef.current,
          getTodayCount(currentHistory, now),
          now,
        );
      }

      const finishedSegments = plan.slice(processedRef.current, finished);
      const focusSegments = finishedSegments.filter(
        (s) => s.typeId === "focus",
      );
      const focusDone = focusSegments.length;
      // No desbloqueio o AppState já está "active", mas o SO já avisou se havia
      // notificação agendada. Na web o stub devolve [] e o alerta em primeiro plano segue.
      const currentlyActive = AppState.currentState === "active";
      const skipBecauseOsAlreadyAlerted =
        currentlyActive &&
        appStateRef.current !== "active" &&
        osAlertsArmedRef.current;
      notifyForegroundCompletion({
        finishedSegments,
        now,
        settings: currentSettings,
        appActive: currentlyActive && !skipBecauseOsAlreadyAlerted,
      });
      processedRef.current = finished;
      setProcessed(finished);

      let nextHistory = currentHistory;
      let nextSeries = seriesRef.current;
      if (focusDone > 0) {
        for (const segment of focusSegments) {
          nextSeries = addFocusToSeries(
            nextSeries,
            getTodayCount(currentHistory, segment.endTime),
            segment.endTime,
          );
        }
        seriesRef.current = nextSeries;
        setSeries(nextSeries);
        nextHistory = addFocusSessions(
          currentHistory,
          focusSegments.map((s) => ({
            endTime: s.endTime,
            minutes: getSegmentMinutes(s, currentSettings),
            taskId: currentTaskIdRef.current,
          })),
          now,
        );
        historyRef.current = nextHistory;
        setHistory(nextHistory);
        setClock(now);
        const taskId = currentTaskIdRef.current;
        if (taskId) {
          addPomodorosToTask(taskId, focusDone);
        }
      }
      const lastFinished = finishedSegments[finishedSegments.length - 1];
      const countAt = lastFinished?.endTime ?? now;
      return getSeriesCount(
        nextSeries,
        getTodayCount(nextHistory, countAt),
        countAt,
      );
    },
    [addPomodorosToTask],
  );

  const finishPlan = useCallback(
    (plan, count) => {
      const last = plan[plan.length - 1];
      ongoingEndTimeRef.current = null;
      osAlertsArmedRef.current = false;
      scheduledTaskKeyRef.current = null;
      updateRun(null, 0);
      setTypeId(getNextTypeId(last.typeId, count, settingsRef.current));
      setPausedSeconds(null);
      setPausedElapsedMs(0);
    },
    [updateRun],
  );

  // O tempo vem do horário de término de cada ciclo, então continua certo mesmo
  // que o JS fique parado com a tela bloqueada ou o app fechado
  useEffect(() => {
    if (!ready || segments == null) {
      return;
    }

    // Roda 4x por segundo e sempre que o app volta para primeiro plano
    const tick = () => {
      const plan = segmentsRef.current;
      if (plan == null) {
        return;
      }
      const now = Date.now();
      const finished = countFinishedSegments(plan, now);
      const count = reconcileFinished(plan, finished, now);

      if (finished >= plan.length) {
        // Acabou o que foi planejado: para no próximo modo sugerido
        finishPlan(plan, count);
        dismissOngoingAlert();
        return;
      }

      // Ainda há ciclo em andamento: mostra o modo e o tempo restante dele
      const current = plan[finished];
      setTypeId(current.typeId);
      setLiveSeconds(getRemainingSeconds(current.endTime, now));
      if (ongoingEndTimeRef.current !== current.endTime) {
        ongoingEndTimeRef.current = current.endTime;
        updateOngoingAlert({
          typeId: current.typeId,
          endTime: current.endTime,
        });
      }
    };

    appStateRef.current = AppState.currentState;
    tick();
    const intervalId = setInterval(tick, 250);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        // Reconcilia antes de marcar ativo, para o tick saber que o ciclo
        // terminou enquanto o app estava em segundo plano
        tick();
        appStateRef.current = "active";
        return;
      }
      appStateRef.current = state;
    });

    return () => {
      clearInterval(intervalId);
      subscription?.remove();
    };
  }, [ready, segments, reconcileFinished, finishPlan]);

  // Play: planeja os ciclos a partir do tempo atual e agenda notificações e alarmes de áudio
  const startTimer = useCallback(async () => {
    if (!ready) {
      return;
    }
    const now = Date.now();
    const currentSettings = settingsRef.current;
    // Parado, o tempo na tela é o pausado ou a duração cheia. Calculado aqui (e não
    // lido de `seconds`) para o toggleTimer não mudar a cada segundo do timer
    const startSeconds =
      pausedSeconds ?? getDurationSeconds(typeId, currentSettings);
    const plan = buildPlan({
      typeId,
      seconds: startSeconds,
      elapsedMs: pausedSeconds != null ? pausedElapsedMs : 0,
      now,
      focusCount: getSeriesCount(
        seriesRef.current,
        getTodayCount(historyRef.current, now),
        now,
      ),
      settings: currentSettings,
    });
    setClock(now);
    updateRun(plan, 0);
    setLiveSeconds(startSeconds);
    ongoingEndTimeRef.current = plan[0].endTime;
    scheduledTaskKeyRef.current = currentTaskAlertKey;
    const ids = await scheduleCycleAlerts({
      plan,
      settings: currentSettings,
      task: currentTask,
      isStillActive: () => segmentsRef.current === plan,
      isStopped: () => segmentsRef.current == null,
    });
    if (segmentsRef.current === plan) {
      osAlertsArmedRef.current = Array.isArray(ids) && ids.length > 0;
    }
  }, [
    ready,
    typeId,
    pausedSeconds,
    pausedElapsedMs,
    currentTask,
    currentTaskAlertKey,
    updateRun,
  ]);

  // Pausa: guarda quanto faltava no ciclo atual e cancela os avisos
  const pauseTimer = useCallback(() => {
    const plan = segmentsRef.current;
    if (plan == null) {
      return;
    }
    const now = Date.now();
    const finished = countFinishedSegments(plan, now);
    const count = reconcileFinished(plan, finished, now);
    ongoingEndTimeRef.current = null;
    if (finished >= plan.length) {
      finishPlan(plan, count);
    } else {
      const current = plan[finished];
      setTypeId(current.typeId);
      setPausedSeconds(getRemainingSeconds(current.endTime, now));
      setPausedElapsedMs(getElapsedMs(current, now));
      updateRun(null, 0);
    }
    osAlertsArmedRef.current = false;
    scheduledTaskKeyRef.current = null;
    cancelCycleAlerts();
  }, [reconcileFinished, finishPlan, updateRun]);

  const toggleTimer = useCallback(() => {
    if (timerRunning) {
      pauseTimer();
      return;
    }
    startTimer();
  }, [timerRunning, pauseTimer, startTimer]);

  // Trocar de modo manualmente sempre para o timer e começa com a duração cheia
  const toggleTimerType = useCallback(
    (newTimerType) => {
      if (!ready) {
        return;
      }
      ongoingEndTimeRef.current = null;
      osAlertsArmedRef.current = false;
      scheduledTaskKeyRef.current = null;
      if (timerRunning) {
        cancelCycleAlerts();
      }
      updateRun(null, 0);
      setTypeId(newTimerType.id);
      setPausedSeconds(null);
      setPausedElapsedMs(0);
    },
    [ready, timerRunning, updateRun],
  );

  // Restaura o histórico de um backup, somando ao atual (ver mergeHistory)
  const importHistory = useCallback((raw) => {
    const merged = mergeHistory(
      historyRef.current,
      normalizeHistory(raw),
      Date.now(),
    );
    historyRef.current = merged;
    setHistory(merged);
    // Reconcilia a série com o histórico restaurado para não desencontrar `seriesCount` e `todayCount`
    seriesRef.current = null;
    setSeries(null);
  }, []);

  const selectCurrentTaskId = useCallback((id) => {
    const normalized = normalizeTaskId(id);
    currentTaskIdRef.current = normalized;
    setCurrentTaskId(normalized);
  }, []);

  // Se a tarefa do foco muda no meio do ciclo, o aviso agendado precisa citar a nova
  useEffect(() => {
    if (!ready || segments == null) {
      return;
    }
    if (scheduledTaskKeyRef.current === currentTaskAlertKey) {
      return;
    }
    scheduledTaskKeyRef.current = currentTaskAlertKey;
    const plan = segmentsRef.current;
    if (plan == null) {
      return;
    }
    const remaining = plan.slice(countFinishedSegments(plan, Date.now()));
    if (remaining.length === 0) {
      return;
    }
    void rescheduleRemainingCycleAlerts({
      plan: remaining,
      settings: settingsRef.current,
      task: currentTask,
      isStillActive: () => segmentsRef.current === plan,
      isStopped: () => segmentsRef.current == null,
    }).then((ids) => {
      if (segmentsRef.current === plan) {
        osAlertsArmedRef.current = Array.isArray(ids) && ids.length > 0;
      }
    });
  }, [ready, segments, currentTask, currentTaskAlertKey]);

  const value = useMemo(
    () => ({
      isLoaded,
      timerType,
      timerRunning,
      timerPaused,
      todayCount,
      seriesCount,
      segments,
      history,
      clock,
      currentTask,
      setCurrentTaskId: selectCurrentTaskId,
      importHistory,
      toggleTimer,
      toggleTimerType,
    }),
    [
      isLoaded,
      timerType,
      timerRunning,
      timerPaused,
      todayCount,
      seriesCount,
      segments,
      history,
      clock,
      currentTask,
      selectCurrentTaskId,
      importHistory,
      toggleTimer,
      toggleTimerType,
    ],
  );

  return (
    <TimerContext.Provider value={value}>
      <TimerSecondsContext.Provider value={seconds}>
        {children}
      </TimerSecondsContext.Provider>
    </TimerContext.Provider>
  );
}
