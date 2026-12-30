import { StyleSheet, Text, View } from "react-native";
import { formatMinutes } from "../context/historyLogic";
import { colors, fontSizes, radii } from "../../constants/theme";

export const TaskBreakdownCard = ({ subtitle, rows }) => {
  const maxTaskMinutes = Math.max(1, ...rows.map((row) => row.minutes));

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Por tarefa</Text>
      <Text style={styles.cardSubtitle}>{subtitle}</Text>
      <View style={styles.taskList}>
        {rows.map((row) => (
          <View
            key={row.id}
            style={styles.taskRow}
            accessible
            accessibilityLabel={`${row.label}: ${row.count} ${row.count === 1 ? "foco" : "focos"}, ${formatMinutes(row.minutes)}`}
          >
            <View style={styles.taskRowHeader}>
              <Text
                style={[
                  styles.taskLabel,
                  row.id === "none" || row.id === "deleted"
                    ? styles.taskLabelMuted
                    : null,
                ]}
                numberOfLines={1}
              >
                {row.label}
              </Text>
              <Text style={styles.taskValue}>
                {row.count} {row.count === 1 ? "foco" : "focos"} ·{" "}
                {formatMinutes(row.minutes)}
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.taskFill,
                  {
                    width: `${Math.max(4, (row.minutes / maxTaskMinutes) * 100)}%`,
                  },
                ]}
              />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceTranslucent,
    borderColor: colors.surface,
    borderWidth: 1,
    borderRadius: radii.md,
    padding: 12,
    gap: 8,
  },
  cardTitle: {
    color: colors.text,
    fontSize: fontSizes.sm,
    fontWeight: "bold",
  },
  cardSubtitle: {
    color: colors.muted,
    fontSize: 11,
  },
  taskList: {
    gap: 12,
    marginTop: 12,
  },
  taskRow: {
    gap: 4,
  },
  taskRowHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  taskLabel: {
    flex: 1,
    color: colors.text,
    fontSize: fontSizes.sm,
  },
  taskLabelMuted: {
    color: colors.muted,
  },
  taskValue: {
    color: colors.muted,
    fontSize: fontSizes.sm,
  },
  progressTrack: {
    height: 6,
    width: "100%",
    borderRadius: 3,
    overflow: "hidden",
    backgroundColor: colors.surface,
    marginTop: 3,
  },
  taskFill: {
    height: "100%",
    backgroundColor: colors.primary,
    borderRadius: 3,
  },
});
