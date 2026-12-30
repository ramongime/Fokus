import { AppState, Vibration } from "react-native";
import { DEFAULT_SETTINGS } from "../constants/settings";
import {
  cancelCycleAlarms,
  playCycleSound,
  prepareCycleSounds,
  releaseCycleSounds,
  scheduleCycleAlarms,
} from "./audioService";
import {
  cancelTimerNotifications,
  dismissOngoingNotification,
  scheduleTimerNotifications,
  showOngoingNotification,
  VIBRATION_PATTERN,
} from "../components/context/timerNotifications";
import {
  cancelCycleAlerts,
  dismissOngoingAlert,
  notifyForegroundCompletion,
  releaseCycleAlerts,
  rescheduleRemainingCycleAlerts,
  scheduleCycleAlerts,
  updateOngoingAlert,
} from "./cycleAlerts";

jest.mock("./audioService", () => ({
  prepareCycleSounds: jest.fn(() => Promise.resolve()),
  playCycleSound: jest.fn(() => Promise.resolve()),
  scheduleCycleAlarms: jest.fn(() => Promise.resolve()),
  cancelCycleAlarms: jest.fn(() => Promise.resolve()),
  releaseCycleSounds: jest.fn(),
}));

jest.mock("../components/context/timerNotifications", () => ({
  scheduleTimerNotifications: jest.fn(() => Promise.resolve(["id-1"])),
  cancelTimerNotifications: jest.fn(() => Promise.resolve()),
  showOngoingNotification: jest.fn(() => Promise.resolve()),
  dismissOngoingNotification: jest.fn(() => Promise.resolve()),
  VIBRATION_PATTERN: [0, 400, 200, 400],
}));

describe("cycleAlerts", () => {
  const originalAppState = AppState.currentState;
  const plan = [
    { typeId: "focus", startTime: 1000, endTime: 1_501_000 },
    { typeId: "short", startTime: 1_501_000, endTime: 1_801_000 },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    AppState.currentState = "active";
  });

  afterEach(() => {
    AppState.currentState = originalAppState;
  });

  it("prepara áudio e agenda alarmes + notificação contínua ao iniciar", async () => {
    await scheduleCycleAlerts({
      plan,
      settings: DEFAULT_SETTINGS,
      task: { description: "Ler" },
      isStillActive: () => true,
      isStopped: () => false,
    });

    expect(prepareCycleSounds).toHaveBeenCalledTimes(1);
    expect(scheduleCycleAlarms).toHaveBeenCalledTimes(1);
    expect(showOngoingNotification).toHaveBeenCalledWith({
      typeLabel: "Foco",
      endTime: 1_501_000,
    });
    expect(scheduleTimerNotifications).toHaveBeenCalledTimes(1);
    expect(cancelTimerNotifications).not.toHaveBeenCalled();
  });

  it("reagenda o restante do plano sem derrubar a notificação contínua", async () => {
    const ids = await rescheduleRemainingCycleAlerts({
      plan,
      settings: DEFAULT_SETTINGS,
      task: { description: "Nova tarefa" },
      isStillActive: () => true,
      isStopped: () => false,
    });

    expect(cancelCycleAlarms).toHaveBeenCalledTimes(1);
    expect(cancelTimerNotifications).toHaveBeenCalledWith(undefined, {
      dismissOngoing: false,
    });
    expect(scheduleTimerNotifications).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          body: expect.stringContaining("Nova tarefa"),
        }),
      ]),
      expect.any(Object),
    );
    expect(ids).toEqual(["id-1"]);
  });

  it("desfaz o agendamento quando o plano foi substituído ou parado no meio", async () => {
    await scheduleCycleAlerts({
      plan,
      settings: DEFAULT_SETTINGS,
      task: null,
      isStillActive: () => false,
      isStopped: () => true,
    });
    expect(cancelCycleAlarms).toHaveBeenCalledTimes(1);
    expect(cancelTimerNotifications).toHaveBeenCalledWith(["id-1"], undefined);

    jest.clearAllMocks();
    await scheduleCycleAlerts({
      plan,
      settings: DEFAULT_SETTINGS,
      task: null,
      isStillActive: () => false,
      isStopped: () => false,
    });
    expect(cancelCycleAlarms).not.toHaveBeenCalled();
    expect(cancelTimerNotifications).toHaveBeenCalledWith(["id-1"], {
      dismissOngoing: false,
    });
  });

  it("dispara som e vibração só quando o app está ativo e dentro da janela", () => {
    const vibrateSpy = jest
      .spyOn(Vibration, "vibrate")
      .mockImplementation(() => {});
    const finishedSegments = [{ typeId: "focus", endTime: 10_000 }];

    notifyForegroundCompletion({
      finishedSegments,
      now: 11_000,
      settings: DEFAULT_SETTINGS,
    });
    expect(vibrateSpy).toHaveBeenCalledWith(VIBRATION_PATTERN);
    expect(playCycleSound).toHaveBeenCalledWith("focus", {
      distinctSounds: DEFAULT_SETTINGS.distinctSounds,
    });

    jest.clearAllMocks();
    notifyForegroundCompletion({
      finishedSegments,
      now: 11_000,
      settings: DEFAULT_SETTINGS,
      appActive: false,
    });
    expect(vibrateSpy).not.toHaveBeenCalled();
    expect(playCycleSound).not.toHaveBeenCalled();
    vibrateSpy.mockRestore();
  });

  it("encaminha cancelamento, atualização, descarte e liberação", () => {
    cancelCycleAlerts();
    expect(cancelCycleAlarms).toHaveBeenCalledTimes(1);
    expect(cancelTimerNotifications).toHaveBeenCalledTimes(1);

    updateOngoingAlert({ typeId: "short", endTime: 5000 });
    expect(showOngoingNotification).toHaveBeenCalledWith({
      typeLabel: "Pausa curta",
      endTime: 5000,
    });

    dismissOngoingAlert();
    expect(dismissOngoingNotification).toHaveBeenCalledTimes(1);

    releaseCycleAlerts();
    expect(releaseCycleSounds).toHaveBeenCalledTimes(1);
  });
});
