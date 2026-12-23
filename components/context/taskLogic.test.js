import {
  MAX_TASK_POMODOROS,
  mergeTasks,
  normalizeStoredTasks,
} from "./taskLogic";
import { MAX_TASK_ID_LENGTH } from "./historyLogic";

describe("normalizeStoredTasks", () => {
  it("descarta ids vazios, duplicados ou maiores que MAX_TASK_ID_LENGTH", () => {
    const validMaxId = "a".repeat(MAX_TASK_ID_LENGTH);
    const tooLongId = "b".repeat(MAX_TASK_ID_LENGTH + 1);
    const result = normalizeStoredTasks([
      { id: validMaxId, description: "Válida" },
      { id: tooLongId, description: "Id longo demais" },
      { id: "   ", description: "Em branco" },
    ]);
    expect(result).toEqual([{ id: validMaxId, description: "Válida" }]);
  });
});

describe("normalizeStoredTasks com contador absurdo", () => {
  // Um backup editado podia trazer 1e308 focos, e a lista mostrava "1e+308 focos"
  it("limita o total de focos da tarefa", () => {
    const [task] = normalizeStoredTasks([
      { id: "1", description: "a", pomodoros: 1e308 },
    ]);
    expect(task.pomodoros).toBe(MAX_TASK_POMODOROS);
  });
});

describe("mergeTasks", () => {
  it("soma as novas e atualiza as de mesmo id sem perder focos", () => {
    const current = [
      { id: "1", description: "Ler", pomodoros: 5 },
      { id: "2", description: "Correr" },
    ];
    const incoming = [
      { id: "1", description: "Ler livro", pomodoros: 3, completed: true },
      { id: "3", description: "Nova" },
    ];
    expect(mergeTasks(current, incoming)).toEqual([
      { id: "1", description: "Ler livro", pomodoros: 5, completed: true },
      { id: "2", description: "Correr" },
      { id: "3", description: "Nova" },
    ]);
  });
});
