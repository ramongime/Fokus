import AsyncStorage from "@react-native-async-storage/async-storage";
import { renderHook, waitFor } from "@testing-library/react-native";
import { usePersistedStorage } from "./usePersistedStorage";

jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn(),
  setItem: jest.fn(() => Promise.resolve()),
}));

describe("usePersistedStorage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("hidrata o JSON salvo e só libera gravações depois de isLoaded", async () => {
    AsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify({ ok: true }));
    const onHydrate = jest.fn();

    const { result } = await renderHook(() =>
      usePersistedStorage({
        storageKey: "test-key",
        onHydrate,
        valueToSave: { ok: true },
        parseErrorMessage: "Parse erro",
        loadErrorMessage: "Load erro",
        saveErrorMessage: "Save erro",
      }),
    );

    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    expect(onHydrate).toHaveBeenCalledWith({ ok: true });
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      "test-key",
      JSON.stringify({ ok: true }),
    );
  });

  it("libera isLoaded e bloqueia escrita quando getItem falha", async () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    AsyncStorage.getItem.mockRejectedValueOnce(new Error("read failed"));

    const { result } = await renderHook(() =>
      usePersistedStorage({
        storageKey: "test-key",
        onHydrate: jest.fn(),
        valueToSave: { a: 1 },
        parseErrorMessage: "Parse erro",
        loadErrorMessage: "Load erro",
        saveErrorMessage: "Save erro",
      }),
    );

    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    expect(warnSpy).toHaveBeenCalledWith("Load erro", expect.any(Error));
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it("avisa no console e libera isLoaded quando o JSON salvo está inválido", async () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    AsyncStorage.getItem.mockResolvedValueOnce("{broken");
    const onHydrate = jest.fn();

    const { result } = await renderHook(() =>
      usePersistedStorage({
        storageKey: "test-key",
        onHydrate,
        valueToSave: { fallback: true },
        parseErrorMessage: "Parse erro",
        loadErrorMessage: "Load erro",
        saveErrorMessage: "Save erro",
      }),
    );

    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    expect(onHydrate).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledWith("Parse erro", expect.any(Error));
    warnSpy.mockRestore();
  });
});
