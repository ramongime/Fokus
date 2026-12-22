import { Gauge, HStack, Spacer, Text, VStack, ZStack } from "@expo/ui/swift-ui";
import {
  containerBackground,
  font,
  foregroundColor,
  gaugeStyle,
  lineLimit,
  minimumScaleFactor,
  multilineTextAlignment,
} from "@expo/ui/swift-ui/modifiers";
import { createWidget } from "expo-widgets";

const FokusWidget = (props, environment) => {
  "widget";

  // O contador é do dia `focusDay`. Se o widget for desenhado num dia depois desse
  // (atualização periódica do sistema, sem o app aberto), os focos de hoje são 0.
  // Tudo aqui dentro: o layout do widget roda isolado, sem imports.
  const now = new Date();
  const pad = (value) => (value < 10 ? `0${value}` : `${value}`);
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const focusCount =
    props.focusDay && props.focusDay !== today ? 0 : props.focusCount;
  const goalText = `${focusCount}/${props.dailyGoal}`;
  const status = props.timerRunning
    ? "Em andamento"
    : props.timerPaused
      ? "Pausado"
      : "Pronto";

  // Contagem ao vivo só com o fim no futuro: desenhado depois dele (o iOS pode
  // redesenhar mais tarde), o intervalo agora > fim fica inválido e o SwiftUI
  // não mostra nada; aí vale o texto fixo do item
  const hasLiveTimer = props.timerRunning && props.timerEndTime > now.getTime();

  // Uma linha por texto, encolhendo se faltar espaço, em vez de cortar com "…"
  const fit = [lineLimit(1), minimumScaleFactor(0.6)];

  // O relógio: contagem ao vivo rodando, texto fixo parado. A contagem ocupa a
  // largura toda, por isso o alinhamento explícito
  const clock = (size, align) =>
    hasLiveTimer ? (
      <Text
        timerInterval={{ lower: now, upper: new Date(props.timerEndTime) }}
        countsDown
        modifiers={[
          multilineTextAlignment(align),
          font({ size, weight: "bold" }),
          foregroundColor("#FFFFFF"),
          ...fit,
        ]}
      />
    ) : (
      <Text
        modifiers={[
          font({ size, weight: "bold" }),
          foregroundColor("#FFFFFF"),
          ...fit,
        ]}
      >
        {props.timerText}
      </Text>
    );

  const family = environment?.widgetFamily;

  // Tela bloqueada, em linha: uma frase só (o sistema aceita um único texto)
  if (family === "accessoryInline") {
    if (props.timerRunning && props.timerEndTime > now.getTime()) {
      const end = new Date(props.timerEndTime);
      return (
        <Text>
          {`${props.typeLabel} até ${pad(end.getHours())}:${pad(end.getMinutes())}`}
        </Text>
      );
    }
    return <Text>{`Fokus · ${goalText} focos hoje`}</Text>;
  }

  // Tela bloqueada, redondo: a meta do dia como anel e os focos no meio. O número
  // vai por cima num ZStack: o rótulo do próprio Gauge (slot) não aparece no widget
  if (family === "accessoryCircular") {
    return (
      <ZStack>
        <Gauge
          value={Math.min(focusCount, props.dailyGoal)}
          min={0}
          max={Math.max(props.dailyGoal, 1)}
          modifiers={[gaugeStyle("circularCapacity")]}
        />
        <VStack spacing={0}>
          <Text modifiers={[font({ size: 18, weight: "bold" }), ...fit]}>
            {`${focusCount}`}
          </Text>
          <Text modifiers={[font({ size: 9 }), ...fit]}>focos</Text>
        </VStack>
      </ZStack>
    );
  }

  // Tela bloqueada, retangular: três linhas, alinhadas à esquerda
  if (family === "accessoryRectangular") {
    return (
      <VStack alignment="leading" spacing={1}>
        <Text modifiers={[font({ size: 13, weight: "semibold" }), ...fit]}>
          {`${props.typeLabel} · ${status}`}
        </Text>
        {clock(24, "leading")}
        <Text modifiers={[font({ size: 12 }), ...fit]}>
          {`Hoje: ${goalText} focos`}
        </Text>
      </VStack>
    );
  }

  // O fundo vai no container do widget: com background + cornerRadius na VStack,
  // o iOS desenhava o quadro escuro menor, dentro do fundo branco do sistema,
  // e os textos saíam cortados ("Hoje: 4/4 foc…"). As margens são do sistema.
  const background = containerBackground("#021123", "widget");
  const brand = (
    <Text
      modifiers={[
        font({ size: 11, weight: "bold" }),
        foregroundColor("#00F4BF"),
        ...fit,
      ]}
    >
      FOKUS
    </Text>
  );
  const typeLabel = (
    <Text
      modifiers={[
        font({ size: 14, weight: "semibold" }),
        foregroundColor("#FFFFFF"),
        ...fit,
      ]}
    >
      {props.typeLabel}
    </Text>
  );
  const statusText = (
    <Text modifiers={[font({ size: 12 }), foregroundColor("#98A0A8"), ...fit]}>
      {status}
    </Text>
  );
  const goal = (
    <Text modifiers={[font({ size: 12 }), foregroundColor("#00F4BF"), ...fit]}>
      {`Hoje: ${goalText} focos`}
    </Text>
  );

  // Médio: relógio grande à esquerda, situação e meta à direita
  if (family === "systemMedium") {
    return (
      <HStack spacing={12} modifiers={[background]}>
        <VStack alignment="leading" spacing={4}>
          {brand}
          {typeLabel}
          {clock(40, "leading")}
        </VStack>
        <Spacer />
        <VStack alignment="trailing" spacing={6}>
          {statusText}
          {goal}
        </VStack>
      </HStack>
    );
  }

  return (
    <VStack spacing={5} modifiers={[background]}>
      {brand}
      {typeLabel}
      {clock(30, "center")}
      {statusText}
      {goal}
    </VStack>
  );
};

export default createWidget("FokusWidget", FokusWidget, {
  typeLabel: "Foco",
  timerText: "25:00",
  timerEndTime: 0,
  timerRunning: false,
  timerPaused: false,
  focusCount: 0,
  focusDay: "",
  dailyGoal: 4,
});
