import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fontSizes, radii } from "../../constants/theme";

// `onChange` recebe uma função do valor atual, como no setState: com o valor da tela,
// dois toques antes de ela redesenhar mandariam o mesmo número e um se perderia
export const Stepper = ({ value, onChange, min, max, suffix = "", label }) => {
  return (
    <View style={styles.container}>
      <Pressable
        style={[styles.button, value <= min && styles.disabled]}
        disabled={value <= min}
        onPress={() => onChange((current) => Math.max(min, current - 1))}
        accessibilityRole="button"
        accessibilityLabel={label ? `Diminuir ${label}` : "Diminuir"}
        accessibilityState={{ disabled: value <= min }}
      >
        <Text style={styles.buttonText}>−</Text>
      </Pressable>
      <Text style={styles.value}>
        {value}
        {suffix}
      </Text>
      <Pressable
        style={[styles.button, value >= max && styles.disabled]}
        disabled={value >= max}
        onPress={() => onChange((current) => Math.min(max, current + 1))}
        accessibilityRole="button"
        accessibilityLabel={label ? `Aumentar ${label}` : "Aumentar"}
        accessibilityState={{ disabled: value >= max }}
      >
        <Text style={styles.buttonText}>+</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  button: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: colors.text,
    fontSize: fontSizes.md,
    fontWeight: "bold",
  },
  value: {
    color: colors.text,
    fontSize: fontSizes.md,
    minWidth: 64,
    textAlign: "center",
  },
});
