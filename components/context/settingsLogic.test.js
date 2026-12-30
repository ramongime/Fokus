import { DEFAULT_SETTINGS } from "../../constants/settings";
import { normalizeSettings } from "./settingsLogic";

describe("normalizeSettings", () => {
  it("usa os padrões quando não há nada salvo ou o payload é inválido", () => {
    expect(normalizeSettings()).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings("invalid")).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings([])).toEqual(DEFAULT_SETTINGS);
    expect(
      normalizeSettings({ durations: null, longBreakInterval: Infinity }),
    ).toEqual(DEFAULT_SETTINGS);
  });

  it("mantém valores válidos e corrige os inválidos", () => {
    expect(
      normalizeSettings({
        autoStartCycles: false,
        vibrate: "sim",
        distinctSounds: false,
        longBreakInterval: 99,
        dailyFocusGoal: 99,
        durations: { focus: 50, short: 0, long: "abc", extra: 3 },
      }),
    ).toEqual({
      autoStartCycles: false,
      vibrate: true,
      distinctSounds: false,
      hasSeenWelcome: false,
      longBreakInterval: 8,
      dailyFocusGoal: 12,
      durations: { focus: 50, short: 5, long: 15 },
    });
  });
});
