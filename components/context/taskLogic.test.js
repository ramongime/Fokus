import {
  MAX_TASK_POMODOROS,
  MAX_TASKS,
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

  it("descarta ids '.' e '..' que causam travessia de rota", () => {
    const result = normalizeStoredTasks([
      { id: ".", description: "Ponto" },
      { id: "..", description: "Dois pontos" },
      { id: "ok", description: "Válida" },
    ]);
    expect(result).toEqual([{ id: "ok", description: "Válida" }]);
  });

  it("limita a quantidade total de tarefas a MAX_TASKS", () => {
    const oversized = Array.from({ length: MAX_TASKS + 25 }, (_, i) => ({
      id: `task-${i}`,
      description: `Tarefa ${i}`,
    }));
    const result = normalizeStoredTasks(oversized);
    expect(result).toHaveLength(MAX_TASKS);
    expect(result[0].id).toBe("task-0");
    expect(result[MAX_TASKS - 1].id).toBe(`task-${MAX_TASKS - 1}`);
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

  it("não ultrapassa MAX_TASKS ao mesclar backups", () => {
    const current = Array.from({ length: MAX_TASKS }, (_, i) => ({
      id: `cur-${i}`,
      description: `Atual ${i}`,
    }));
    const incoming = [{ id: "nova", description: "Nova" }];
    expect(mergeTasks(current, incoming)).toHaveLength(MAX_TASKS);
    expect(
      mergeTasks(current, incoming).some((task) => task.id === "nova"),
    ).toBe(false);
  });
});
