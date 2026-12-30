/*
 * Coordena os alertas de ciclo (áudio em primeiro plano, vibração, notificações
 * agendadas no SO e notificação contínua do Android) fora do TimerProvider.
 */
import { AppState, Vibration } from "react-native";
import {
  getForegroundAlertSegment,
  getSegmentNotification,
  getTypeById,
  shouldVibrateInApp,
} from "../components/context/timerLogic";
import {
  cancelTimerNotifications,
  dismissOngoingNotification,
  scheduleTimerNotifications,
  showOngoingNotification,
  VIBRATION_PATTERN,
} from "../components/context/timerNotifications";
import {
  cancelCycleAlarms,
  playCycleSound,
  prepareCycleSounds,
  releaseCycleSounds,
  scheduleCycleAlarms,
} from "./audioService";

export const scheduleCycleAlerts = async ({
  plan,
  settings,
  task,
  isStillActive,
  isStopped,
}) => {
  // Prepara os sons no gesto do usuário (desbloqueia AudioContext na web e pré-carrega no nativo)
  prepareCycleSounds();
  const plannedNotifications = plan.map((segment, index) => ({
    ...getSegmentNotification(plan, index, settings, task),
    typeId: segment.typeId,
    date: segment.endTime,
  }));
  const audioAlarmsPromise = scheduleCycleAlarms(plannedNotifications, {
    distinctSounds: settings.distinctSounds,
  });
  const ongoingPromise = showOngoingNotification({
    typeLabel: getTypeById(plan[0].typeId).display,
    endTime: plan[0].endTime,
  });

  const ids = await scheduleTimerNotifications(plannedNotifications, {
    vibrate: settings.vibrate,
    distinctSounds: settings.distinctSounds,
  });
  // Pausou ou trocou de modo enquanto as notificações eram agendadas
  if (!isStillActive()) {
    await Promise.all([ongoingPromise, audioAlarmsPromise]);
    const stopped = isStopped();
    if (stopped) {
      await cancelCycleAlarms();
    }
    await cancelTimerNotifications(
      ids,
      stopped ? undefined : { dismissOngoing: false },
    );
    return [];
  }
  return ids;
};

export const cancelCycleAlerts = () => {
  cancelCycleAlarms();
  cancelTimerNotifications();
};

// Troca a tarefa (ou outro dado do aviso) no meio do ciclo: cancela os alarmes
// já agendados sem derrubar a notificação contínua e agenda o restante do plano.
export const rescheduleRemainingCycleAlerts = async (options) => {
  cancelCycleAlarms();
  await cancelTimerNotifications(undefined, { dismissOngoing: false });
  if (!options.isStillActive()) {
    return [];
  }
  return scheduleCycleAlerts(options);
};

export const notifyForegroundCompletion = ({
  finishedSegments,
  now,
  settings,
  appActive = AppState.currentState === "active",
}) => {
  if (shouldVibrateInApp({ finishedSegments, now, settings, appActive })) {
    Vibration.vibrate(VIBRATION_PATTERN);
  }
  const alertSegment = getForegroundAlertSegment({
    finishedSegments,
    now,
    appActive,
  });
  if (alertSegment) {
    playCycleSound(alertSegment.typeId, {
      distinctSounds: settings.distinctSounds,
    });
  }
};

export const updateOngoingAlert = ({ typeId, endTime }) => {
  showOngoingNotification({
    typeLabel: getTypeById(typeId).display,
    endTime,
  });
};

export const dismissOngoingAlert = () => {
  dismissOngoingNotification();
};

export const releaseCycleAlerts = () => {
  releaseCycleSounds();
};
