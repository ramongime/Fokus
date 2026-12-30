import { Pressable, StyleSheet, Text, View } from "react-native";
import { formatMinutes } from "../context/historyLogic";
import { colors, fontSizes } from "../../constants/theme";

export const MonthCalendar = ({
  month,
  selectedDay,
  selectedKey,
  goal,
  disablePrevious,
  disableNext,
  onPreviousMonth,
  onNextMonth,
  onSelectDay,
}) => {
  const goalPercent = selectedDay
    ? Math.min((selectedDay.count / goal) * 100, 100)
    : 0;

  return (
    <>
      <View style={styles.monthHeader}>
        <Pressable
          style={styles.monthArrow}
          onPress={onPreviousMonth}
          disabled={disablePrevious}
          accessibilityRole="button"
          accessibilityLabel="Mês anterior"
          accessibilityState={{ disabled: disablePrevious }}
        >
          <Text
            style={[styles.monthArrowText, disablePrevious && styles.disabled]}
          >
            ‹
          </Text>
        </Pressable>
        <View style={styles.monthHeading}>
          <Text style={styles.monthTitle}>{month.title}</Text>
        </View>
        <Pressable
          style={styles.monthArrow}
          onPress={onNextMonth}
          disabled={disableNext}
          accessibilityRole="button"
          accessibilityLabel="Próximo mês"
          accessibilityState={{ disabled: disableNext }}
        >
          <Text style={[styles.monthArrowText, disableNext && styles.disabled]}>
            ›
          </Text>
        </Pressable>
      </View>

      <View style={styles.calendar}>
        <View style={styles.calendarRow}>
          {month.weekdays.map((weekday) => (
            <Text key={weekday} style={styles.weekday}>
              {weekday}
            </Text>
          ))}
        </View>
        {Array.from({ length: month.days.length / 7 }, (_, weekIndex) => (
          <View key={`week-${weekIndex}`} style={styles.calendarRow}>
            {month.days.slice(weekIndex * 7, weekIndex * 7 + 7).map((day) => {
              if (day.empty) {
                return <View key={day.key} style={styles.dayCell} />;
              }

              const selected = day.key === (selectedDay?.key ?? selectedKey);
              const reachedGoal = day.count >= goal;
              return (
                <Pressable
                  key={day.key}
                  style={styles.dayCell}
                  onPress={() => onSelectDay(day.key)}
                  disabled={day.isFuture}
                  accessibilityRole="button"
                  accessibilityState={{
                    selected,
                    disabled: day.isFuture,
                  }}
                  accessibilityLabel={`${day.dayNumber}: ${day.count} ${day.count === 1 ? "foco" : "focos"}${reachedGoal ? ", meta atingida" : ""}`}
                >
                  <View
                    style={[
                      styles.dayBubble,
                      day.count > 0 && styles.dayWithFocus,
                      reachedGoal && styles.dayGoalReached,
                      selected && styles.daySelected,
                      day.isFuture && styles.dayFuture,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayNumber,
                        day.count > 0 && styles.dayNumberWithFocus,
                        selected && styles.dayNumberSelected,
                      ]}
                    >
                      {day.dayNumber}
                    </Text>
                  </View>
                  <Text style={styles.dayCount}>
                    {day.count > 0 ? day.count : " "}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <View style={styles.legend}>
        <View style={[styles.legendDot, styles.dayWithFocus]} />
        <Text style={styles.legendText}>focos realizados</Text>
        <View style={[styles.legendDot, styles.dayGoalReached]} />
        <Text style={styles.legendText}>meta atingida</Text>
      </View>

      {selectedDay ? (
        <View style={styles.goalDetails}>
          <Text style={styles.detailDay}>
            {selectedDay.isToday ? "Hoje" : selectedDay.dateLabel}
          </Text>
          <Text style={styles.detailValue}>
            {selectedDay.count} {selectedDay.count === 1 ? "foco" : "focos"} ·{" "}
            {formatMinutes(selectedDay.minutes)}
          </Text>
          <View
            style={styles.progressTrack}
            accessibilityRole="progressbar"
            accessibilityLabel={`${selectedDay.count} de ${goal} focos da meta diária`}
            accessibilityValue={{
              min: 0,
              max: goal,
              now: Math.min(selectedDay.count, goal),
            }}
          >
            <View style={[styles.progressFill, { width: `${goalPercent}%` }]} />
          </View>
          <Text style={styles.goalText}>
            {selectedDay.count >= goal
              ? `Meta diária atingida · ${selectedDay.count}/${goal} focos`
              : `Meta diária · ${selectedDay.count}/${goal} focos`}
          </Text>
        </View>
      ) : null}
    </>
  );
};

const styles = StyleSheet.create({
  monthHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  monthHeading: {
    alignItems: "center",
    gap: 2,
  },
  monthTitle: {
    color: colors.text,
    fontSize: fontSizes.sm,
    fontWeight: "bold",
    textTransform: "capitalize",
  },
  monthArrow: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  monthArrowText: {
    color: colors.text,
    fontSize: 26,
    lineHeight: 28,
  },
  disabled: {
    opacity: 0.3,
  },
  calendar: {
    gap: 2,
  },
  calendarRow: {
    flexDirection: "row",
  },
  weekday: {
    flex: 1,
    textAlign: "center",
    color: colors.muted,
    fontSize: 10,
    paddingVertical: 2,
  },
  dayCell: {
    flex: 1,
    aspectRatio: 1.05,
    alignItems: "center",
    justifyContent: "center",
  },
  dayBubble: {
    width: 28,
    height: 28,
    maxWidth: "90%",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  dayWithFocus: {
    backgroundColor: colors.surface,
  },
  dayGoalReached: {
    backgroundColor: colors.successDark,
  },
  daySelected: {
    borderColor: colors.primary,
    borderWidth: 1,
  },
  dayFuture: {
    opacity: 0.25,
  },
  dayNumber: {
    color: colors.muted,
    fontSize: 11,
  },
  dayNumberWithFocus: {
    color: colors.text,
  },
  dayNumberSelected: {
    fontWeight: "bold",
  },
  dayCount: {
    position: "absolute",
    bottom: -1,
    color: colors.success,
    fontSize: 8,
    lineHeight: 10,
  },
  legend: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 2,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    color: colors.muted,
    fontSize: 10,
    marginRight: 6,
  },
  goalDetails: {
    alignItems: "center",
    gap: 3,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: colors.surface,
  },
  detailDay: {
    color: colors.muted,
    fontSize: 12,
    textTransform: "capitalize",
  },
  detailValue: {
    color: colors.text,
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
  progressFill: {
    height: "100%",
    backgroundColor: colors.success,
    borderRadius: 3,
  },
  goalText: {
    color: colors.muted,
    fontSize: 11,
  },
});
