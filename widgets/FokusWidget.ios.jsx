import { Text, VStack } from "@expo/ui/swift-ui";
import {
  containerBackground,
  font,
  foregroundColor,
  lineLimit,
  minimumScaleFactor,
  multilineTextAlignment,
} from "@expo/ui/swift-ui/modifiers";
import { createWidget } from "expo-widgets";

const FokusWidget = (props) => {
  "widget";

  // O contador é do dia `focusDay`. Se o widget for desenhado num dia depois desse
  // (atualização periódica do sistema, sem o app aberto), os focos de hoje são 0.
  // Tudo aqui dentro: o layout do widget roda isolado, sem imports.
  const now = new Date();
  const pad = (value) => (value < 10 ? `0${value}` : `${value}`);
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const focusCount =
    props.focusDay && props.focusDay !== today ? 0 : props.focusCount;

  // Contagem ao vivo só com o fim no futuro: desenhado depois dele (o iOS pode
  // redesenhar mais tarde), o intervalo agora > fim fica inválido e o SwiftUI
  // não mostra nada; aí vale o texto fixo do item
  const hasLiveTimer = props.timerRunning && props.timerEndTime > now.getTime();

  // Uma linha por texto, encolhendo se faltar espaço, em vez de cortar com "…"
  const fit = [lineLimit(1), minimumScaleFactor(0.6)];

  // O fundo vai no container do widget: com background + cornerRadius na VStack,
  // o iOS desenhava o quadro escuro menor, dentro do fundo branco do sistema,
  // e os textos saíam cortados ("Hoje: 4/4 foc…"). As margens são do sistema.
  return (
    <VStack spacing={5} modifiers={[containerBackground("#021123", "widget")]}>
      <Text
        modifiers={[
          font({ size: 11, weight: "bold" }),
          foregroundColor("#00F4BF"),
          ...fit,
        ]}
      >
        FOKUS
      </Text>
      <Text
        modifiers={[
          font({ size: 14, weight: "semibold" }),
          foregroundColor("#FFFFFF"),
          ...fit,
        ]}
      >
        {props.typeLabel}
      </Text>
      {hasLiveTimer ? (
        <Text
          timerInterval={{
            lower: new Date(),
            upper: new Date(props.timerEndTime),
          }}
          countsDown
          // A contagem ocupa a largura toda: sem isto os dígitos ficam à esquerda
          modifiers={[
            multilineTextAlignment("center"),
            font({ size: 30, weight: "bold" }),
            foregroundColor("#FFFFFF"),
          ]}
        />
      ) : (
        <Text
          modifiers={[
            font({ size: 30, weight: "bold" }),
            foregroundColor("#FFFFFF"),
          ]}
        >
          {props.timerText}
        </Text>
      )}
      <Text
        modifiers={[font({ size: 12 }), foregroundColor("#98A0A8"), ...fit]}
      >
        {props.timerRunning ? "Em andamento" : "Pausado"}
      </Text>
      <Text
        modifiers={[font({ size: 12 }), foregroundColor("#00F4BF"), ...fit]}
      >
        Hoje: {focusCount}/{props.dailyGoal} focos
      </Text>
    </VStack>
  );
};

export default createWidget("FokusWidget", FokusWidget, {
  typeLabel: "Foco",
  timerText: "25:00",
  timerEndTime: 0,
  timerRunning: false,
  focusCount: 0,
  focusDay: "",
  dailyGoal: 4,
});
