import { getDocumentAsync } from "expo-document-picker";
import { MAX_BACKUP_LENGTH } from "../components/context/backupLogic";

const createTooLargeError = () =>
  Object.assign(new Error("Backup file too large"), {
    userMessage: "Arquivo grande demais para um backup do Fokus.",
  });

// Na web, baixa o backup como arquivo .json
export const share = async ({ fileName, json }) => {
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
};

// Na web o seletor devolve o File do navegador; lê o texto direto dele
export const pick = async () => {
  const result = await getDocumentAsync({
    type: ["application/json", "text/plain", ".json", ".txt"],
    multiple: false,
  });
  if (result.canceled || !result.assets?.length) {
    return null;
  }
  const asset = result.assets[0];
  if (
    (asset.size != null && asset.size > MAX_BACKUP_LENGTH) ||
    (asset.file?.size != null && asset.file.size > MAX_BACKUP_LENGTH)
  ) {
    throw createTooLargeError();
  }
  if (asset.file) {
    return asset.file.text();
  }
  const response = await fetch(asset.uri);
  if (!response.ok) {
    throw new Error(`Failed to read backup file: ${response.status}`);
  }
  const blob = await response.blob();
  if (blob.size > MAX_BACKUP_LENGTH) {
    throw createTooLargeError();
  }
  return blob.text();
};
