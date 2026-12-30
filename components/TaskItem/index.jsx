import { memo, useRef } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Swipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import { IconCheck, IconTrash } from "../Icons";
import { colors, fontSizes } from "../../constants/theme";

// Quanto o ponteiro pode andar (px) e ainda contar como toque
const DRAG_TOLERANCE = 10;

// Linha de tarefa sem cartão e sem ícones fixos:
// tocar no texto edita, deslizar para a esquerda revela "Excluir".
// Os callbacks recebem o `id` da tarefa: assim a lista passa funções estáveis e o
// memo evita redesenhar todas as linhas quando só uma muda (ou ao digitar no campo).
const TaskItem = memo(function TaskItem({
  id,
  completed,
  text,
  pomodoros,
  onToggleComplete,
  onPressEdit,
  onPressDelete,
}) {
  const swipeRef = useRef(null);
  // Na web, soltar o mouse depois de arrastar a linha também gera um clique, que
  // abriria a edição. Compara onde o ponteiro desceu e onde soltou. Tem que ser o
  // pointerdown: o onPressIn da web atrasa 50 ms e, num arrasto rápido, chega só no fim.
  // No iOS e no Android o próprio gesto cancela o toque.
  const pointerStartX = useRef(null);
  const markPointerStart = (event) => {
    pointerStartX.current = event.nativeEvent.pageX;
  };
  const clearPointerStart = () => {
    pointerStartX.current = null;
  };
  const unlessDragged = (action) => (event) => {
    const startX = pointerStartX.current;
    pointerStartX.current = null;
    const endX = event?.nativeEvent?.pageX;
    const isKeyboardActivation = event?.nativeEvent?.detail === 0 || endX === 0;
    const dragged =
      Platform.OS === "web" &&
      startX != null &&
      !isKeyboardActivation &&
      typeof endX === "number" &&
      Math.abs(endX - startX) > DRAG_TOLERANCE;
    if (!dragged) action(id);
  };

  // Fecha a linha antes de perguntar: se a exclusão for cancelada, ela não fica aberta
  const handleSwipeDelete = () => {
    swipeRef.current?.close();
    onPressDelete(id);
  };

  const renderDeleteAction = () => (
    <Pressable
      style={styles.deleteAction}
      onPress={handleSwipeDelete}
      accessibilityRole="button"
      accessibilityLabel={`Excluir "${text}"`}
    >
      <IconTrash color={colors.text} />
      <Text style={styles.deleteText}>Excluir</Text>
    </Pressable>
  );

  return (
    <Swipeable
      ref={swipeRef}
      renderRightActions={renderDeleteAction}
      rightThreshold={40}
      overshootRight={false}
      // Mantém a ação "Excluir" recortada dentro da linha durante o gesto
      containerStyle={styles.swipeContainer}
    >
      <View
        style={styles.row}
        onPointerDown={markPointerStart}
        onPointerCancel={clearPointerStart}
      >
        <Pressable
          onPress={unlessDragged(onToggleComplete)}
          hitSlop={8}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: !!completed }}
          accessibilityLabel={`Concluir "${text}"`}
        >
          <IconCheck checked={completed} />
        </Pressable>
        <Pressable
          style={styles.content}
          onPress={unlessDragged(onPressEdit)}
          accessibilityRole="button"
          accessibilityLabel={`Editar "${text}"`}
          accessibilityHint="Deslize para a esquerda para excluir"
          // Leitores de tela não deslizam: a exclusão também fica como ação
          accessibilityActions={[{ name: "delete", label: "Excluir" }]}
          onAccessibilityAction={(event) => {
            if (event.nativeEvent.actionName === "delete") onPressDelete(id);
          }}
        >
          <Text style={[styles.text, completed && styles.textCompleted]}>
            {text}
          </Text>
          {pomodoros > 0 && (
            <Text style={styles.pomodoros}>
              {pomodoros} {pomodoros === 1 ? "foco" : "focos"}
            </Text>
          )}
        </Pressable>
      </View>
    </Swipeable>
  );
});

const styles = StyleSheet.create({
  swipeContainer: {
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    gap: 14,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    gap: 2,
  },
  text: {
    color: colors.text,
    fontSize: fontSizes.md,
  },
  textCompleted: {
    color: colors.muted,
    textDecorationLine: "line-through",
  },
  pomodoros: {
    color: colors.muted,
    fontSize: fontSizes.sm,
  },
  deleteAction: {
    width: 88,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: colors.danger,
  },
  deleteText: {
    color: colors.text,
    fontSize: fontSizes.sm,
    fontWeight: "bold",
  },
});

export default TaskItem;
