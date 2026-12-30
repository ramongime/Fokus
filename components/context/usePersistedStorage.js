/*
 * Barreira compartilhada de hidratação e persistência no AsyncStorage.
 * `isLoaded` fica true quando a leitura termina (sucesso, JSON inválido ou falha),
 * para a UI não travar. Gravações só acontecem depois de uma leitura bem-sucedida:
 * se `getItem` falhar, os valores padrão em memória não sobrescrevem o disco.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState } from "react";

export function usePersistedStorage({
  storageKey,
  onHydrate,
  valueToSave,
  parseErrorMessage,
  loadErrorMessage,
  saveErrorMessage,
}) {
  const [isLoaded, setIsLoaded] = useState(false);
  const onHydrateRef = useRef(onHydrate);
  const canPersistRef = useRef(false);

  useEffect(() => {
    onHydrateRef.current = onHydrate;
  }, [onHydrate]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const jsonValue = await AsyncStorage.getItem(storageKey);
        if (cancelled) {
          return;
        }
        if (jsonValue != null) {
          try {
            const parsed = JSON.parse(jsonValue);
            onHydrateRef.current(parsed);
          } catch (parseError) {
            console.warn(parseErrorMessage, parseError);
          }
        }
        canPersistRef.current = true;
        setIsLoaded(true);
      } catch (e) {
        console.warn(loadErrorMessage, e);
        if (!cancelled) {
          canPersistRef.current = false;
          setIsLoaded(true);
        }
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [storageKey, parseErrorMessage, loadErrorMessage]);

  useEffect(() => {
    if (!isLoaded || !canPersistRef.current) {
      return;
    }
    AsyncStorage.setItem(storageKey, JSON.stringify(valueToSave)).catch((e) =>
      console.warn(saveErrorMessage, e),
    );
  }, [storageKey, valueToSave, isLoaded, saveErrorMessage]);

  return { isLoaded };
}
