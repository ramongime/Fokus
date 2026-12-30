import { getDocumentAsync } from "expo-document-picker";
import { MAX_BACKUP_LENGTH } from "../components/context/backupLogic";
import { pick, share } from "./backupStorage.web";

jest.mock("expo-document-picker", () => ({ getDocumentAsync: jest.fn() }));

describe("backupStorage.web", () => {
  const originalFetch = globalThis.fetch;
  const originalDocument = globalThis.document;
  const originalURL = globalThis.URL;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    globalThis.document = originalDocument;
    globalThis.URL = originalURL;
    jest.useRealTimers();
  });

  it("devolve null quando a escolha do arquivo é cancelada", async () => {
    getDocumentAsync.mockResolvedValueOnce({ canceled: true, assets: [] });
    await expect(pick()).resolves.toBeNull();
  });

  it("lê o texto diretamente do File do navegador", async () => {
    const fileText = jest.fn(() => Promise.resolve('{"app":"fokus"}'));
    getDocumentAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [{ size: 15, file: { size: 15, text: fileText } }],
    });

    await expect(pick()).resolves.toBe('{"app":"fokus"}');
    expect(fileText).toHaveBeenCalledTimes(1);
  });

  it("recusa arquivo grande informado em asset.size ou asset.file.size", async () => {
    const fileText = jest.fn(() => Promise.resolve("ignored"));
    getDocumentAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [
        { size: MAX_BACKUP_LENGTH + 1, file: { size: 10, text: fileText } },
      ],
    });
    await expect(pick()).rejects.toMatchObject({
      userMessage: "Arquivo grande demais para um backup do Fokus.",
    });

    getDocumentAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [
        { size: 0, file: { size: MAX_BACKUP_LENGTH + 1, text: fileText } },
      ],
    });
    await expect(pick()).rejects.toMatchObject({
      userMessage: "Arquivo grande demais para um backup do Fokus.",
    });
    expect(fileText).not.toHaveBeenCalled();
  });

  it("valida response.ok e blob.size no fallback fetch(asset.uri)", async () => {
    getDocumentAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: "blob:http://localhost/missing" }],
    });
    globalThis.fetch = jest.fn().mockResolvedValueOnce({
      ok: false,
      status: 404,
    });
    await expect(pick()).rejects.toThrow("Failed to read backup file: 404");

    const blobText = jest.fn(() => Promise.resolve("too big"));
    getDocumentAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: "blob:http://localhost/huge" }],
    });
    globalThis.fetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      blob: jest.fn().mockResolvedValueOnce({
        size: MAX_BACKUP_LENGTH + 1,
        text: blobText,
      }),
    });
    await expect(pick()).rejects.toMatchObject({
      userMessage: "Arquivo grande demais para um backup do Fokus.",
    });
    expect(blobText).not.toHaveBeenCalled();

    const validText = jest.fn(() => Promise.resolve('{"app":"fokus"}'));
    getDocumentAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: "blob:http://localhost/ok" }],
    });
    globalThis.fetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      blob: jest.fn().mockResolvedValueOnce({
        size: 15,
        text: validText,
      }),
    });
    await expect(pick()).resolves.toBe('{"app":"fokus"}');
  });

  it("baixa o arquivo JSON e agenda a revogação do ObjectURL no share", async () => {
    jest.useFakeTimers();
    const click = jest.fn();
    const remove = jest.fn();
    const link = { href: "", download: "", click, remove };
    const appendChild = jest.fn();
    const createObjectURL = jest.fn(() => "blob:http://localhost/backup");
    const revokeObjectURL = jest.fn();

    globalThis.document = {
      createElement: jest.fn(() => link),
      body: { appendChild },
    };
    globalThis.URL = { createObjectURL, revokeObjectURL };

    await expect(
      share({ fileName: "fokus-backup.json", json: '{"app":"fokus"}' }),
    ).resolves.toBe(true);
    expect(appendChild).toHaveBeenCalledWith(link);
    expect(link.download).toBe("fokus-backup.json");
    expect(click).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(1000);
    expect(revokeObjectURL).toHaveBeenCalledWith(
      "blob:http://localhost/backup",
    );
  });
});
