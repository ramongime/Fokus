import { getDocumentAsync } from "expo-document-picker";
import { File } from "expo-file-system";
import { Share } from "react-native";
import { MAX_BACKUP_LENGTH } from "../components/context/backupLogic";
import { pick, share } from "./backupStorage";

const mockText = jest.fn(() => Promise.resolve('{"app":"fokus"}'));
const mockDelete = jest.fn();
let mockFileSize = 20;

jest.mock("expo-document-picker", () => ({ getDocumentAsync: jest.fn() }));
jest.mock("expo-file-system", () => ({
  File: jest.fn().mockImplementation(() => ({
    text: mockText,
    delete: mockDelete,
    get size() {
      return mockFileSize;
    },
  })),
}));

describe("backupStorage (nativo)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFileSize = 20;
  });

  it("lê o texto do arquivo escolhido e limpa a cópia em cache", async () => {
    getDocumentAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: "file:///cache/backup.json", size: 20 }],
    });

    await expect(pick()).resolves.toBe('{"app":"fokus"}');
    expect(getDocumentAsync).toHaveBeenCalledWith(
      expect.objectContaining({ copyToCacheDirectory: true, multiple: false }),
    );
    expect(File).toHaveBeenCalledWith("file:///cache/backup.json");
    expect(mockText).toHaveBeenCalledTimes(1);
    expect(mockDelete).toHaveBeenCalledTimes(1);
  });

  it("devolve null quando a pessoa cancela", async () => {
    getDocumentAsync.mockResolvedValueOnce({ canceled: true, assets: null });
    await expect(pick()).resolves.toBeNull();
    expect(File).not.toHaveBeenCalled();
  });

  it("recusa arquivo grande demais sem ler e remove o arquivo do cache", async () => {
    getDocumentAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: "file:///x.json", size: MAX_BACKUP_LENGTH + 1 }],
    });
    await expect(pick()).rejects.toMatchObject({
      userMessage: "Arquivo grande demais para um backup do Fokus.",
    });
    expect(mockText).not.toHaveBeenCalled();
    expect(mockDelete).toHaveBeenCalledTimes(1);
  });

  // Alguns provedores (content:// no Android, iCloud) não informam o tamanho no seletor
  it("recusa arquivo grande sem size no seletor usando o tamanho do arquivo", async () => {
    mockFileSize = MAX_BACKUP_LENGTH + 1;
    getDocumentAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: "file:///cache/huge.json" }],
    });
    await expect(pick()).rejects.toMatchObject({
      userMessage: "Arquivo grande demais para um backup do Fokus.",
    });
    expect(mockText).not.toHaveBeenCalled();
    expect(mockDelete).toHaveBeenCalledTimes(1);
  });

  it("recusa arquivo grande mesmo quando o seletor informa size 0 ou menor que o arquivo copiado", async () => {
    for (const reportedSize of [0, 10]) {
      jest.clearAllMocks();
      mockFileSize = MAX_BACKUP_LENGTH + 1;
      getDocumentAsync.mockResolvedValueOnce({
        canceled: false,
        assets: [{ uri: "file:///cache/spoofed.json", size: reportedSize }],
      });
      await expect(pick()).rejects.toMatchObject({
        userMessage: "Arquivo grande demais para um backup do Fokus.",
      });
      expect(mockText).not.toHaveBeenCalled();
      expect(mockDelete).toHaveBeenCalledTimes(1);
    }
  });

  it("compartilha o backup via Share e indica se o usuário cancelou", async () => {
    const shareSpy = jest
      .spyOn(Share, "share")
      .mockResolvedValueOnce({ action: Share.sharedAction })
      .mockResolvedValueOnce({ action: Share.dismissedAction });

    await expect(
      share({ fileName: "fokus-backup.json", json: '{"app":"fokus"}' }),
    ).resolves.toBe(true);
    await expect(
      share({ fileName: "fokus-backup.json", json: '{"app":"fokus"}' }),
    ).resolves.toBe(false);
    expect(shareSpy).toHaveBeenCalledWith({
      title: "fokus-backup.json",
      message: '{"app":"fokus"}',
    });
    shareSpy.mockRestore();
  });
});
