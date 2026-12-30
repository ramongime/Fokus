import { render } from "@testing-library/react-native";
import { Platform } from "react-native";
import { pomodoro } from "../constants/pomodoro";
import useSettingsContext from "../components/context/useSettingsContext";
import useTimerContext from "../components/context/useTimerContext";
import FokusWidget from "./FokusWidget";
import WidgetSync from "./WidgetSync";

jest.mock("./FokusWidget", () => ({
  updateSnapshot: jest.fn(),
  updateTimeline: jest.fn(),
}));
jest.mock("../components/context/useTimerContext", () => jest.fn());
jest.mock("../components/context/useSettingsContext", () => jest.fn());

const [focus] = pomodoro;
const history = {};
const settings = {
  longBreakInterval: 4,
  dailyFocusGoal: 8,
  durations: { focus: 25, short: 5, long: 15 },
};

const mockTimer = (overrides) =>
  useTimerContext.mockReturnValue({
    isLoaded: true,
    timerType: focus,
    seconds: 1500,
    timerRunning: false,
    timerPaused: false,
    todayCount: 5,
    seriesCount: 5,
    segments: null,
    history,
    ...overrides,
  });

describe("WidgetSync", () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 10, 25, 22, 0));
    useSettingsContext.mockReturnValue({ settings, isLoaded: true });
  });

  afterEach(() => {
    Platform.OS = originalOS;
    jest.useRealTimers();
  });

  it("agenda no iOS a virada do dia com o contador zerado", async () => {
    Platform.OS = "ios";
    mockTimer();
    await render(<WidgetSync />);

    const timeline = FokusWidget.updateTimeline.mock.calls.at(-1)[0];
    expect(timeline.map((entry) => entry.props.focusCount)).toEqual([5, 0]);
    expect(timeline.map((entry) => entry.props.focusDay)).toEqual([
      "2026-11-25",
      "2026-11-26",
    ]);
    expect(FokusWidget.updateSnapshot).toHaveBeenCalledWith(
      expect.objectContaining({ focusCount: 5, focusDay: "2026-11-25" }),
    );
    expect(timeline[1].date.getTime()).toBe(new Date(2026, 10, 26).getTime());
  });

  it("não duplica entrada na timeline iOS quando um segmento termina exatamente à meia-noite", async () => {
    Platform.OS = "ios";
    const midnight = new Date(2026, 10, 26).getTime();
    const segments = [
      {
        typeId: "focus",
        startTime: midnight - 25 * 60 * 1000,
        endTime: midnight,
      },
    ];
    mockTimer({ timerRunning: true, seconds: 25 * 60, segments });
    await render(<WidgetSync />);

    const timeline = FokusWidget.updateTimeline.mock.calls.at(-1)[0];
    const midnightEntries = timeline.filter(
      (e) => e.date.getTime() === midnight,
    );
    expect(midnightEntries).toHaveLength(1);
    expect(midnightEntries[0].props.focusCount).toBe(0);
  });

  // No iOS os itens vão para o UserDefaults do App Group: um null não é valor de
  // plist e a gravação inteira falha em silêncio, deixando o widget congelado
  it.each([
    ["pausado", {}],
    [
      "rodando, com o item depois do plano",
      {
        timerRunning: true,
        segments: [
          {
            typeId: "focus",
            endTime: new Date(2026, 10, 25, 22, 25).getTime(),
          },
        ],
      },
    ],
  ])("não manda null ao widget no iOS (%s)", async (_, overrides) => {
    Platform.OS = "ios";
    mockTimer(overrides);
    await render(<WidgetSync />);

    const sent = [
      FokusWidget.updateSnapshot.mock.calls.at(-1)[0],
      ...FokusWidget.updateTimeline.mock.calls.at(-1)[0].map((e) => e.props),
    ];
    for (const props of sent) {
      expect(Object.values(props)).not.toContain(null);
      expect(Object.values(props)).not.toContain(undefined);
    }
  });

  it("avisa o widget quando o timer está pausado", async () => {
    Platform.OS = "android";
    mockTimer({ timerPaused: true, seconds: 600 });
    await render(<WidgetSync />);

    expect(FokusWidget.updateSnapshot).toHaveBeenCalledWith(
      expect.objectContaining({ timerPaused: true, timerText: "10:00" }),
    );
  });

  it("não atualiza o widget a cada segundo enquanto o timer roda", async () => {
    Platform.OS = "android";
    const segments = [
      { typeId: "focus", endTime: Date.now() + 20 * 60 * 1000 + 30 * 1000 },
    ];
    mockTimer({ timerRunning: true, seconds: 1230, segments });
    const { rerender } = await render(<WidgetSync />);
    expect(FokusWidget.updateSnapshot).toHaveBeenCalledTimes(1);

    mockTimer({ timerRunning: true, seconds: 1229, segments });
    await rerender(<WidgetSync />);
    expect(FokusWidget.updateSnapshot).toHaveBeenCalledTimes(1);

    mockTimer({ timerRunning: true, seconds: 1200, segments });
    await rerender(<WidgetSync />);
    expect(FokusWidget.updateSnapshot).toHaveBeenCalledTimes(2);
  });

  it("não publica snapshot nem timeline antes de TimerProvider hidratar", async () => {
    Platform.OS = "ios";
    mockTimer({ isLoaded: false });
    await render(<WidgetSync />);

    expect(FokusWidget.updateSnapshot).not.toHaveBeenCalled();
    expect(FokusWidget.updateTimeline).not.toHaveBeenCalled();
  });
});
