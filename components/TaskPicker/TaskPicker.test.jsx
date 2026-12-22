import { fireEvent, render } from "@testing-library/react-native";
import { TaskPicker } from ".";

const renderOpen = async (props) => {
  const view = await render(
    <TaskPicker
      tasks={[]}
      currentTask={null}
      onSelect={jest.fn()}
      {...props}
    />,
  );
  await fireEvent.press(view.getByLabelText("Escolher uma tarefa para o foco"));
  return view;
};

describe("TaskPicker", () => {
  // Digitando rápido, o Return chega antes do último onChangeText virar estado
  it("cria a tarefa com o texto do campo no Return", async () => {
    const onCreate = jest.fn();
    const { getByLabelText } = await renderOpen({ onCreate });
    const input = getByLabelText("Nova tarefa");

    await fireEvent.changeText(input, "Estudar ing");
    await fireEvent(input, "submitEditing", {
      nativeEvent: { text: "Estudar ingles" },
    });

    expect(onCreate).toHaveBeenCalledWith("Estudar ingles");
  });

  it("cria pelo botão + com o rascunho digitado", async () => {
    const onCreate = jest.fn();
    const { getByLabelText } = await renderOpen({ onCreate });

    await fireEvent.changeText(getByLabelText("Nova tarefa"), " Revisar PR ");
    await fireEvent.press(getByLabelText("Criar tarefa e focar nela"));

    expect(onCreate).toHaveBeenCalledWith("Revisar PR");
  });
});
