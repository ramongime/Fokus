import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  MAX_TASK_POMODOROS,
  MAX_TASKS,
  mergeTasks,
  normalizeStoredTasks,
} from "./taskLogic";
import { usePersistedStorage } from "./usePersistedStorage";

export const TaskContext = createContext();

const TASKS_STORAGE_KEY = "fokus-tasks";

export function TasksProvider({ children }) {
  const [tasks, setTasks] = useState([]);
  const lastIdRef = useRef(0);
  const tasksRef = useRef(tasks);

  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  const hydrateTasks = useCallback((parsed) => {
    const loadedData = Array.isArray(parsed) ? parsed : [];
    // Tarefas antigas foram salvas com id numérico
    const normalized = normalizeStoredTasks(loadedData);
    for (const task of normalized) {
      const numericId = Number(task.id);
      if (Number.isFinite(numericId) && numericId > lastIdRef.current) {
        lastIdRef.current = numericId;
      }
    }
    setTasks(normalized);
  }, []);

  const { isLoaded } = usePersistedStorage({
    storageKey: TASKS_STORAGE_KEY,
    onHydrate: hydrateTasks,
    valueToSave: tasks,
    parseErrorMessage: "Tarefas salvas inválidas, iniciando vazio",
    loadErrorMessage: "Erro ao carregar tarefas",
    saveErrorMessage: "Erro ao salvar tarefas",
  });

  // Devolve o id para quem cria já poder vincular a tarefa (ex.: ao foco atual)
  const addTask = useCallback((description) => {
    const clean = description?.trim().slice(0, 120);
    if (!clean) return null;
    if (tasksRef.current.length >= MAX_TASKS) {
      return null;
    }
    const candidate = Math.max(Date.now(), lastIdRef.current + 1);
    lastIdRef.current = candidate;
    const id = String(candidate);
    setTasks((oldState) => {
      if (oldState.length >= MAX_TASKS) {
        return oldState;
      }
      return [
        ...oldState,
        {
          description: clean,
          id,
        },
      ];
    });
    return id;
  }, []);

  const toggleTaskCompleted = useCallback((id) => {
    setTasks((oldState) =>
      oldState.map((t) =>
        t.id === id ? { ...t, completed: !t.completed } : t,
      ),
    );
  }, []);

  const updateTask = useCallback((id, description) => {
    const clean = description?.trim().slice(0, 120);
    if (!clean) return;
    setTasks((oldState) =>
      oldState.map((t) => (t.id === id ? { ...t, description: clean } : t)),
    );
  }, []);

  const addPomodorosToTask = useCallback((id, amount) => {
    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
      return;
    }
    setTasks((oldState) =>
      oldState.map((t) =>
        t.id === id
          ? {
              ...t,
              pomodoros: Math.min(
                (typeof t.pomodoros === "number" &&
                Number.isFinite(t.pomodoros) &&
                t.pomodoros >= 0
                  ? t.pomodoros
                  : 0) + amount,
                MAX_TASK_POMODOROS,
              ),
            }
          : t,
      ),
    );
  }, []);

  const deleteTask = useCallback((id) => {
    setTasks((oldState) => oldState.filter((t) => t.id !== id));
  }, []);

  // Restaura tarefas de um backup, somando às atuais (ver mergeTasks)
  const importTasks = useCallback((rawList) => {
    const incoming = normalizeStoredTasks(
      Array.isArray(rawList) ? rawList : [],
    );
    for (const task of incoming) {
      const numericId = Number(task.id);
      if (Number.isFinite(numericId) && numericId > lastIdRef.current) {
        lastIdRef.current = numericId;
      }
    }
    setTasks((oldTasks) => mergeTasks(oldTasks, incoming));
    return incoming.length;
  }, []);

  const value = useMemo(
    () => ({
      tasks,
      isLoaded,
      importTasks,
      addTask,
      toggleTaskCompleted,
      updateTask,
      deleteTask,
      addPomodorosToTask,
    }),
    [
      tasks,
      isLoaded,
      importTasks,
      addTask,
      toggleTaskCompleted,
      updateTask,
      deleteTask,
      addPomodorosToTask,
    ],
  );

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}
