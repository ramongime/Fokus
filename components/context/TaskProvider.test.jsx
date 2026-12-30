import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { MAX_TASK_POMODOROS, MAX_TASKS } from "./taskLogic";
import { TasksProvider } from "./TaskProvider";
import useTaskContext from "./useTaskContext";

jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn(),
  setItem: jest.fn(() => Promise.resolve()),
}));

describe("TasksProvider & useTaskContext", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("throws descriptive error when useTaskContext is used outside TasksProvider", async () => {
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

    await expect(renderHook(() => useTaskContext())).rejects.toThrow(
      "Tentando acessar o contexto fora do TasksProvider",
    );

    errorSpy.mockRestore();
  });

  it("hydrates with empty tasks list when AsyncStorage is empty", async () => {
    AsyncStorage.getItem.mockResolvedValueOnce(null);

    const { result } = await renderHook(() => useTaskContext(), {
      wrapper: ({ children }) => <TasksProvider>{children}</TasksProvider>,
    });

    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    expect(result.current.tasks).toEqual([]);
    expect(AsyncStorage.getItem).toHaveBeenCalledWith("fokus-tasks");
  });

  it("hydrates tasks and coerces legacy numeric IDs to strings", async () => {
    const legacyTasks = [
      { id: 101, description: "Legacy Task 1", completed: false },
      { id: "202", description: "String Task 2", pomodoros: 3 },
    ];
    AsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify(legacyTasks));

    const { result } = await renderHook(() => useTaskContext(), {
      wrapper: ({ children }) => <TasksProvider>{children}</TasksProvider>,
    });

    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    expect(result.current.tasks).toHaveLength(2);
    expect(result.current.tasks[0].id).toBe("101");
    expect(result.current.tasks[1].id).toBe("202");
  });

  it("truncates task descriptions to 120 chars on hydration from storage", async () => {
    const storedTasks = [
      { id: "1", description: "d".repeat(150) },
      { id: "2", description: null },
    ];
    AsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify(storedTasks));

    const { result } = await renderHook(() => useTaskContext(), {
      wrapper: ({ children }) => <TasksProvider>{children}</TasksProvider>,
    });

    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    expect(result.current.tasks).toHaveLength(2);
    expect(result.current.tasks[0].description).toBe("d".repeat(120));
    expect(result.current.tasks[1].description).toBe("");
  });

  it("filters malformed entries and non-array payloads on hydration", async () => {
    AsyncStorage.getItem.mockResolvedValueOnce(
      JSON.stringify([
        null,
        "invalid",
        { description: "Sem id" },
        { id: 7, description: "Válida" },
      ]),
    );

    const { result } = await renderHook(() => useTaskContext(), {
      wrapper: ({ children }) => <TasksProvider>{children}</TasksProvider>,
    });

    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    expect(result.current.tasks).toEqual([{ id: "7", description: "Válida" }]);
  });

  it("libera isLoaded e impede sobrescrever o disco quando a leitura falha", async () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    AsyncStorage.getItem.mockRejectedValueOnce(new Error("Storage corrupted"));

    const { result } = await renderHook(() => useTaskContext(), {
      wrapper: ({ children }) => <TasksProvider>{children}</TasksProvider>,
    });

    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledWith(
      "Erro ao carregar tarefas",
      expect.any(Error),
    );
    warnSpy.mockRestore();
  });

  it("respects the storage mount barrier and persists task changes to AsyncStorage", async () => {
    AsyncStorage.getItem.mockResolvedValueOnce(null);

    const { result } = await renderHook(() => useTaskContext(), {
      wrapper: ({ children }) => <TasksProvider>{children}</TasksProvider>,
    });

    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    AsyncStorage.setItem.mockClear();

    await act(() => {
      result.current.addTask("Nova tarefa de teste");
    });

    await waitFor(() => {
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        "fokus-tasks",
        expect.stringContaining("Nova tarefa de teste"),
      );
    });

    expect(result.current.tasks).toHaveLength(1);
    expect(result.current.tasks[0].description).toBe("Nova tarefa de teste");
    expect(typeof result.current.tasks[0].id).toBe("string");
  });

  it("recusa addTask quando a lista já atingiu MAX_TASKS", async () => {
    const stored = Array.from({ length: MAX_TASKS }, (_, i) => ({
      id: `t-${i}`,
      description: `Tarefa ${i}`,
    }));
    AsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify(stored));

    const { result } = await renderHook(() => useTaskContext(), {
      wrapper: ({ children }) => <TasksProvider>{children}</TasksProvider>,
    });

    await waitFor(() => {
      expect(result.current.tasks).toHaveLength(MAX_TASKS);
    });

    let newId = "sentinel";
    await act(() => {
      newId = result.current.addTask("Além do teto");
    });
    expect(newId).toBeNull();
    expect(result.current.tasks).toHaveLength(MAX_TASKS);
  });

  it("returns the new task id from addTask so callers can link it", async () => {
    AsyncStorage.getItem.mockResolvedValueOnce(null);

    const { result } = await renderHook(() => useTaskContext(), {
      wrapper: ({ children }) => <TasksProvider>{children}</TasksProvider>,
    });

    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    let newId;
    await act(() => {
      newId = result.current.addTask("Tarefa criada pelo foco");
    });

    expect(typeof newId).toBe("string");
    expect(result.current.tasks[0].id).toBe(newId);
  });

  it("trims task descriptions and rejects whitespace-only tasks", async () => {
    AsyncStorage.getItem.mockResolvedValueOnce(null);

    const { result } = await renderHook(() => useTaskContext(), {
      wrapper: ({ children }) => <TasksProvider>{children}</TasksProvider>,
    });

    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    let res;
    await act(() => {
      res = result.current.addTask("   ");
    });
    expect(res).toBeNull();
    expect(result.current.tasks).toHaveLength(0);

    await act(() => {
      result.current.addTask("  Tarefa com espaços  ");
    });
    expect(result.current.tasks[0].description).toBe("Tarefa com espaços");
  });

  it("handles toggleTaskCompleted correctly", async () => {
    const initialTasks = [
      { id: "1", description: "Task 1", completed: false },
      { id: "2", description: "Task 2", completed: true },
    ];
    AsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify(initialTasks));

    const { result } = await renderHook(() => useTaskContext(), {
      wrapper: ({ children }) => <TasksProvider>{children}</TasksProvider>,
    });

    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    await act(() => {
      result.current.toggleTaskCompleted("1");
    });
    expect(result.current.tasks.find((t) => t.id === "1")?.completed).toBe(
      true,
    );
    expect(result.current.tasks.find((t) => t.id === "2")?.completed).toBe(
      true,
    );

    await act(() => {
      result.current.toggleTaskCompleted("1");
    });
    expect(result.current.tasks.find((t) => t.id === "1")?.completed).toBe(
      false,
    );
  });

  it("handles updateTask and deleteTask correctly", async () => {
    const initialTasks = [
      { id: "10", description: "Original title" },
      { id: "20", description: "To be deleted" },
    ];
    AsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify(initialTasks));

    const { result } = await renderHook(() => useTaskContext(), {
      wrapper: ({ children }) => <TasksProvider>{children}</TasksProvider>,
    });

    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    await act(() => {
      result.current.updateTask("10", "Updated title");
    });
    expect(result.current.tasks.find((t) => t.id === "10")?.description).toBe(
      "Updated title",
    );

    await act(() => {
      result.current.deleteTask("20");
    });
    expect(result.current.tasks).toHaveLength(1);
    expect(result.current.tasks.find((t) => t.id === "20")).toBeUndefined();
  });

  it("handles addPomodorosToTask correctly including undefined initial count", async () => {
    const initialTasks = [
      { id: "task-a", description: "Sem pomodoros ainda" },
      { id: "task-b", description: "Com 2 pomodoros", pomodoros: 2 },
    ];
    AsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify(initialTasks));

    const { result } = await renderHook(() => useTaskContext(), {
      wrapper: ({ children }) => <TasksProvider>{children}</TasksProvider>,
    });

    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    await act(() => {
      result.current.addPomodorosToTask("task-a", 1);
    });
    expect(result.current.tasks.find((t) => t.id === "task-a")?.pomodoros).toBe(
      1,
    );

    await act(() => {
      result.current.addPomodorosToTask("task-b", 3);
    });
    expect(result.current.tasks.find((t) => t.id === "task-b")?.pomodoros).toBe(
      5,
    );

    await act(() => {
      result.current.addPomodorosToTask("task-b", MAX_TASK_POMODOROS);
    });
    expect(result.current.tasks.find((t) => t.id === "task-b")?.pomodoros).toBe(
      MAX_TASK_POMODOROS,
    );
  });

  it("logs warning if AsyncStorage.setItem fails during storage write", async () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    AsyncStorage.getItem.mockResolvedValueOnce(null);
    AsyncStorage.setItem.mockRejectedValue(new Error("Write error"));

    const { result } = await renderHook(() => useTaskContext(), {
      wrapper: ({ children }) => <TasksProvider>{children}</TasksProvider>,
    });

    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    await act(() => {
      result.current.addTask("Falha ao salvar");
    });

    await waitFor(() => {
      expect(warnSpy).toHaveBeenCalledWith(
        "Erro ao salvar tarefas",
        expect.any(Error),
      );
    });

    warnSpy.mockRestore();
  });

  it("truncates task descriptions to 120 characters on addTask and updateTask", async () => {
    AsyncStorage.getItem.mockResolvedValueOnce(null);

    const { result } = await renderHook(() => useTaskContext(), {
      wrapper: ({ children }) => <TasksProvider>{children}</TasksProvider>,
    });

    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    const longDesc = "a".repeat(150);
    let id;
    await act(() => {
      id = result.current.addTask(longDesc);
    });
    expect(result.current.tasks[0].description).toHaveLength(120);
    expect(result.current.tasks[0].description).toBe("a".repeat(120));

    const updateLong = "b".repeat(150);
    await act(() => {
      result.current.updateTask(id, updateLong);
    });
    expect(result.current.tasks[0].description).toHaveLength(120);
    expect(result.current.tasks[0].description).toBe("b".repeat(120));
  });

  it("generates unique string IDs when addTask is called multiple times in the same millisecond", async () => {
    AsyncStorage.getItem.mockResolvedValueOnce(null);
    const nowSpy = jest.spyOn(Date, "now").mockReturnValue(1700000000000);

    try {
      const { result } = await renderHook(() => useTaskContext(), {
        wrapper: ({ children }) => <TasksProvider>{children}</TasksProvider>,
      });

      await waitFor(() => {
        expect(result.current.isLoaded).toBe(true);
      });

      let id1;
      let id2;
      await act(() => {
        id1 = result.current.addTask("Primeira");
        id2 = result.current.addTask("Segunda");
      });

      expect(id1).not.toBe(id2);
      expect(result.current.tasks).toHaveLength(2);
    } finally {
      nowSpy.mockRestore();
    }
  });

  it("deduplicates IDs, sanitizes pomodoros, and recovers from malformed JSON", async () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    AsyncStorage.getItem.mockResolvedValueOnce(
      JSON.stringify([
        { id: "1", description: "Original", pomodoros: "bad", completed: 1 },
        { id: 1, description: "Duplicada" },
        { id: "   ", description: "ID vazio" },
      ]),
    );

    const { result } = await renderHook(() => useTaskContext(), {
      wrapper: ({ children }) => <TasksProvider>{children}</TasksProvider>,
    });

    await waitFor(() => {
      expect(result.current.isLoaded).toBe(true);
    });

    expect(result.current.tasks).toEqual([
      { id: "1", description: "Original", completed: true, pomodoros: 0 },
    ]);

    await act(() => {
      result.current.addPomodorosToTask("1", 2);
    });
    expect(result.current.tasks[0].pomodoros).toBe(2);

    AsyncStorage.getItem.mockResolvedValueOnce("{corrupted");
    const { result: recovered } = await renderHook(() => useTaskContext(), {
      wrapper: ({ children }) => <TasksProvider>{children}</TasksProvider>,
    });

    await waitFor(() => {
      expect(recovered.current.isLoaded).toBe(true);
    });
    expect(recovered.current.tasks).toEqual([]);
    warnSpy.mockRestore();
  });

  it("importa tarefas de um backup sem perder as atuais e sem repetir ids", async () => {
    AsyncStorage.getItem.mockResolvedValue(
      JSON.stringify([{ id: "1", description: "Atual", pomodoros: 4 }]),
    );
    const { result } = await renderHook(() => useTaskContext(), {
      wrapper: ({ children }) => <TasksProvider>{children}</TasksProvider>,
    });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));

    await act(() => {
      result.current.importTasks([
        { id: "1", description: "Atual", pomodoros: 1 },
        { id: "5000", description: "Do backup" },
      ]);
    });

    expect(result.current.tasks).toEqual([
      { id: "1", description: "Atual", pomodoros: 4 },
      { id: "5000", description: "Do backup" },
    ]);
    let newId;
    await act(() => {
      newId = result.current.addTask("Nova");
    });
    expect(Number(newId)).toBeGreaterThan(5000);
  });
});
