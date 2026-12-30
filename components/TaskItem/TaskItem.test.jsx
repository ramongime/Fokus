import { fireEvent, render } from "@testing-library/react-native";
import { Platform } from "react-native";
import TaskItem from "./index";

// O gesto de deslizar depende do Reanimated nativo, que não roda no Jest
jest.mock(
  "react-native-gesture-handler/ReanimatedSwipeable",
  () =>
    ({ children }) =>
      children,
);

const setup = async () => {
  const handlers = {
    onToggleComplete: jest.fn(),
    onPressEdit: jest.fn(),
    onPressDelete: jest.fn(),
  };
  const utils = await render(
    <TaskItem id="42" text="Ler 10 páginas" pomodoros={2} {...handlers} />,
  );
  return { ...utils, ...handlers };
};

describe("TaskItem", () => {
  it("edits when the row text is tapped, without inline icons", async () => {
    const { getByText, getByLabelText, onPressEdit } = await setup();

    expect(getByText("2 focos")).toBeTruthy();
    await fireEvent.press(getByText("Ler 10 páginas"));
    expect(onPressEdit).toHaveBeenCalledWith("42");
    expect(getByLabelText('Editar "Ler 10 páginas"')).toBeTruthy();
  });

  it("offers delete as an accessibility action for screen readers", async () => {
    const { getByLabelText, onPressDelete } = await setup();

    await fireEvent(
      getByLabelText('Editar "Ler 10 páginas"'),
      "accessibilityAction",
      {
        nativeEvent: { actionName: "delete" },
      },
    );
    expect(onPressDelete).toHaveBeenCalledWith("42");
  });

  describe("na web", () => {
    const originalOS = Platform.OS;
    beforeEach(() => {
      Platform.OS = "web";
    });
    afterEach(() => {
      Platform.OS = originalOS;
    });

    // O navegador dispara click ao soltar o mouse depois de arrastar
    it("arrastar para revelar Excluir não abre a edição nem conclui", async () => {
      const { getByLabelText, onPressEdit, onToggleComplete } = await setup();
      const text = getByLabelText('Editar "Ler 10 páginas"');
      const check = getByLabelText('Concluir "Ler 10 páginas"');

      const at = (pageX) => ({ nativeEvent: { pageX } });
      for (const target of [text, check]) {
        await fireEvent(target, "pointerDown", at(541));
        await fireEvent.press(target, at(355));
      }
      expect(onPressEdit).not.toHaveBeenCalled();
      expect(onToggleComplete).not.toHaveBeenCalled();

      // Toque de verdade (com um tremor de poucos pixels) e teclado continuam funcionando
      await fireEvent(text, "pointerDown", at(541));
      await fireEvent.press(text, at(544));
      expect(onPressEdit).toHaveBeenCalledTimes(1);
      // Teclado e leitor de tela: sem pointerdown antes
      await fireEvent.press(text, at(0));
      expect(onPressEdit).toHaveBeenCalledTimes(2);

      // Arrasto sem clique seguido de ativação por teclado (pageX: 0) não deve ficar bloqueado
      await fireEvent(text, "pointerDown", at(541));
      await fireEvent(text, "pointerCancel");
      await fireEvent.press(text, at(0));
      expect(onPressEdit).toHaveBeenCalledTimes(3);

      // Mesmo se o navegador não emitir pointerCancel antes do teclado (pageX: 0)
      await fireEvent(text, "pointerDown", at(541));
      await fireEvent.press(text, at(0));
      expect(onPressEdit).toHaveBeenCalledTimes(4);
    });
  });

  it("toggles completion from the check", async () => {
    const { getByLabelText, onToggleComplete } = await setup();

    await fireEvent.press(getByLabelText('Concluir "Ler 10 páginas"'));
    expect(onToggleComplete).toHaveBeenCalledWith("42");
  });
});
