import { pomodoro } from "../constants/pomodoro";
import { buildWidgetSnapshot, buildWidgetTimeline } from "./widgetLogic";

const [focus] = pomodoro;
const settings = {
  longBreakInterval: 4,
  dailyFocusGoal: 8,
  durations: { focus: 25, short: 5, long: 15 },
};
const NOW = new Date(2026, 10, 25, 22, 0).getTime();

describe("widgetLogic", () => {
  it("monta snapshot parado sem null/undefined e com focusDay atual", () => {
    const snapshot = buildWidgetSnapshot({
      settings,
      timerType: focus,
      displaySeconds: 600,
      timerRunning: false,
      timerPaused: true,
      todayCount: 5,
      segments: null,
      now: NOW,
    });
    expect(snapshot).toEqual({
      typeLabel: "Foco",
      timerText: "10:00",
      timerEndTime: 0,
      timerRunning: false,
      timerPaused: true,
      focusCount: 5,
      dailyGoal: 8,
      focusDay: "2026-11-25",
    });
  });

  it("retorna null na timeline quando o plano em andamento já esgotou todos os segmentos", () => {
    const timeline = buildWidgetTimeline({
      settings,
      timerType: focus,
      displaySeconds: 0,
      minutesRemaining: 0,
      timerRunning: true,
      timerPaused: false,
      todayCount: 2,
      seriesCount: 2,
      segments: [{ typeId: "focus", endTime: NOW - 1000 }],
      history: {},
      now: NOW,
    });
    expect(timeline).toBeNull();
  });

  it("projeta segmentos restantes, próximo ciclo pela série e zera à meia-noite", () => {
    const segments = [
      {
        typeId: "focus",
        startTime: NOW,
        endTime: NOW + 25 * 60 * 1000,
      },
    ];
    const timeline = buildWidgetTimeline({
      settings,
      timerType: focus,
      displaySeconds: 25 * 60,
      minutesRemaining: 25,
      timerRunning: true,
      timerPaused: false,
      todayCount: 1,
      seriesCount: 3,
      segments,
      history: { "2026-11-25": { count: 1, minutes: 25 } },
      now: NOW,
    });
    expect(timeline.map((e) => e.props.typeLabel)).toEqual([
      "Foco",
      "Pausa longa",
      "Pausa longa",
    ]);
    expect(timeline.map((e) => e.props.focusCount)).toEqual([1, 2, 0]);
    expect(timeline.map((e) => e.props.focusDay)).toEqual([
      "2026-11-25",
      "2026-11-25",
      "2026-11-26",
    ]);
    for (const entry of timeline) {
      expect(Object.values(entry.props)).not.toContain(null);
      expect(Object.values(entry.props)).not.toContain(undefined);
    }
  });
});
