/*
 * Projeção pura do estado do timer para os widgets nativos (Android e iOS).
 * O `now` sempre vem de quem chama, sem React nem efeitos colaterais.
 *
 * Sem ciclo em andamento o `timerEndTime` é sempre 0 (nunca null/undefined), porque no
 * iOS os itens da timeline vão para o UserDefaults do App Group (formato plist).
 */
import {
  getNextDayStart,
  getTodayCount,
  todayKey,
} from "../components/context/historyLogic";
import {
  countFinishedSegments,
  formatSeconds,
  getDurationSeconds,
  getNextTypeId,
  getTypeById,
} from "../components/context/timerLogic";

const makeWidgetProps = ({
  segment,
  timerType,
  focusCount,
  timerText,
  timerRunning,
  timerPaused,
  dailyGoal,
}) => ({
  typeLabel: getTypeById(segment?.typeId ?? timerType.id).display,
  timerText,
  timerEndTime: segment?.endTime ?? 0,
  timerRunning,
  timerPaused,
  focusCount,
  dailyGoal,
});

const projectedCountFor = (history, timestamp, completedSegments) =>
  getTodayCount(history, timestamp) +
  completedSegments.filter(
    (segment) =>
      segment.typeId === "focus" &&
      todayKey(segment.endTime) === todayKey(timestamp),
  ).length;

export const buildWidgetSnapshot = ({
  settings,
  timerType,
  displaySeconds,
  timerRunning,
  timerPaused,
  todayCount,
  segments,
  now,
}) => {
  const currentIndex = timerRunning
    ? countFinishedSegments(segments ?? [], now)
    : 0;
  const currentSegment = timerRunning ? segments?.[currentIndex] : null;
  return {
    ...makeWidgetProps({
      segment: currentSegment,
      timerType,
      focusCount: todayCount,
      timerText: formatSeconds(displaySeconds),
      timerRunning,
      timerPaused,
      dailyGoal: settings.dailyFocusGoal,
    }),
    // O widget compara com a data de hoje e mostra 0 se o dia já virou (Android
    // atualiza o widget sozinho a cada 30 min, sem o app aberto)
    focusDay: todayKey(now),
  };
};

// Linha do tempo do widget no iOS: um item por ciclo planejado e um à meia-noite,
// para o "Hoje: X focos" zerar no dia novo mesmo com o app fechado.
export const buildWidgetTimeline = ({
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
}) => {
  const currentIndex = timerRunning
    ? countFinishedSegments(segments ?? [], now)
    : 0;
  let timeline;

  if (timerRunning && segments) {
    const remainingSegments = segments.slice(currentIndex);
    if (remainingSegments.length === 0) {
      return null;
    }
    timeline = remainingSegments.map((segment, index) => {
      const date =
        index === 0
          ? new Date(now)
          : new Date(
              segment.startTime ??
                segment.endTime -
                  getDurationSeconds(segment.typeId, settings) * 1000,
            );
      const timerText = formatSeconds(
        index === 0
          ? minutesRemaining * 60
          : segment.startTime != null
            ? Math.round((segment.endTime - segment.startTime) / 1000)
            : getDurationSeconds(segment.typeId, settings),
      );
      return {
        date,
        props: makeWidgetProps({
          segment,
          timerType,
          focusCount: projectedCountFor(
            history,
            date.getTime(),
            remainingSegments.slice(0, index),
          ),
          timerText,
          timerRunning,
          timerPaused,
          dailyGoal: settings.dailyFocusGoal,
        }),
      };
    });

    const finalSegment = segments[segments.length - 1];
    const countAfterPlan = projectedCountFor(
      history,
      finalSegment.endTime,
      remainingSegments,
    );
    // A pausa depois do plano segue a série (que pode ter começado ontem)
    const seriesAfterPlan =
      seriesCount +
      remainingSegments.filter((segment) => segment.typeId === "focus").length;
    const nextTypeId = getNextTypeId(
      finalSegment.typeId,
      seriesAfterPlan,
      settings,
    );

    timeline.push({
      date: new Date(finalSegment.endTime),
      props: {
        ...makeWidgetProps({
          segment: null,
          timerType,
          focusCount: countAfterPlan,
          timerText: formatSeconds(getDurationSeconds(nextTypeId, settings)),
          timerRunning: false,
          timerPaused: false,
          dailyGoal: settings.dailyFocusGoal,
        }),
        typeLabel: getTypeById(nextTypeId).display,
      },
    });
  } else {
    timeline = [
      {
        date: new Date(now),
        props: makeWidgetProps({
          segment: null,
          timerType,
          focusCount: todayCount,
          timerText: formatSeconds(displaySeconds),
          timerRunning,
          timerPaused,
          dailyGoal: settings.dailyFocusGoal,
        }),
      },
    ];
  }

  // À meia-noite nenhum foco do dia novo terminou ainda: o contador é zero
  const midnight = getNextDayStart(now);
  const activeAtMidnight = timeline.filter(
    (entry) => entry.date.getTime() <= midnight,
  );
  const entryAtMidnight = activeAtMidnight[activeAtMidnight.length - 1];
  if (entryAtMidnight) {
    const midnightEntry = {
      date: new Date(midnight),
      props: { ...entryAtMidnight.props, focusCount: 0 },
    };
    const midnightIndex = timeline.findIndex(
      (entry) => entry.date.getTime() === midnight,
    );
    if (midnightIndex >= 0) {
      timeline[midnightIndex] = midnightEntry;
    } else {
      timeline.push(midnightEntry);
      timeline.sort((a, b) => a.date.getTime() - b.date.getTime());
    }
  }

  return timeline.map((entry) => ({
    ...entry,
    props: { ...entry.props, focusDay: todayKey(entry.date.getTime()) },
  }));
};
