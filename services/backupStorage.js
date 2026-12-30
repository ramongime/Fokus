import { getDocumentAsync } from "expo-document-picker";
import { File } from "expo-file-system";
import { Share } from "react-native";
import { MAX_BACKUP_LENGTH } from "../components/context/backupLogic";

const createTooLargeError = () =>
  Object.assign(new Error("Backup file too large"), {
    userMessage: "Arquivo grande demais para um backup do Fokus.",
  });

// No celular, abre a folha de compartilhar com o texto do backup (salvar em Arquivos,
// mandar por e-mail, mensagem para si mesmo...). Devolve false se o usuário cancelou.
export const share = async ({ fileName, json }) => {
  const result = await Share.share({ title: fileName, message: json });
  return result?.action !== Share.dismissedAction;
};

// Abre o seletor de arquivos do sistema e devolve o texto do arquivo escolhido, ou null
// se a pessoa cancelou. Aceita qualquer tipo: um backup salvo pela folha de compartilhar
// pode ter virado .txt, e o conteúdo é validado depois por parseBackup.
export const pick = async () => {
  const result = await getDocumentAsync({
    type: "*/*",
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled || !result.assets?.length) {
    return null;
  }
  const asset = result.assets[0];
  const file = new File(asset.uri);
  try {
    // Confere os dois tamanhos: alguns provedores informam 0 ou um valor menor que o arquivo copiado
    if (
      (asset.size != null && asset.size > MAX_BACKUP_LENGTH) ||
      (file.size != null && file.size > MAX_BACKUP_LENGTH)
    ) {
      throw createTooLargeError();
    }
    return await file.text();
  } finally {
    try {
      file.delete();
    } catch {
      // Limpeza best-effort do arquivo temporário copiado para cache pelo DocumentPicker
    }
  }
};
