import { act, fireEvent, render } from "@testing-library/react-native";
import { SettingsProvider } from "../context/SettingsProvider";
import useSettingsContext from "../context/useSettingsContext";
import { Stepper } from "./index";

jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
}));

function FocusDuration() {
  const { settings, setDuration } = useSettingsContext();
  return (
    <Stepper
      value={settings.durations.focus}
      onChange={(minutes) => setDuration("focus", minutes)}
      min={1}
      max={90}
      suffix=" min"
      label="foco"
    />
  );
}

const setup = () =>
  render(
    <SettingsProvider>
      <FocusDuration />
    </SettingsProvider>,
  );

// Vários toques antes de a tela redesenhar (celular lento, dedo rápido)
const pressFast = (button, times) =>
  act(async () => {
    for (let i = 0; i < times; i += 1) {
      fireEvent.press(button);
    }
  });

describe("Stepper", () => {
  it("não perde toques rápidos", async () => {
    const { getByLabelText, findByText } = await setup();
    await findByText("25 min");

    await pressFast(getByLabelText("Diminuir foco"), 3);
    expect(await findByText("22 min")).toBeTruthy();

    await pressFast(getByLabelText("Aumentar foco"), 5);
    expect(await findByText("27 min")).toBeTruthy();
  });

  it("para no limite mesmo com toques a mais", async () => {
    const { getByLabelText, findByText } = await setup();
    await findByText("25 min");

    await pressFast(getByLabelText("Diminuir foco"), 40);
    expect(await findByText("1 min")).toBeTruthy();
  });
});
