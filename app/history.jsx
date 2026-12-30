import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  formatMinutes,
  getMonth,
  getOldestHistoryMonthKey,
  getStreak,
  getWeek,
  summarizeMonth,
  summarizeTasks,
  summarizeWeek,
} from "../components/context/historyLogic";
import useSettingsContext from "../components/context/useSettingsContext";
import useTaskContext from "../components/context/useTaskContext";
import useTimerSummaryContext from "../components/context/useTimerSummaryContext";
import { MonthCalendar } from "../components/MonthCalendar";
import { StatTile } from "../components/StatTile";
import { TaskBreakdownCard } from "../components/TaskBreakdownCard";
import { WeekChart } from "../components/WeekChart";
import { colors, fontSizes, radii } from "../constants/theme";

export default function History() {
  const params = useLocalSearchParams();
  const { history, clock: now } = useTimerSummaryContext();
  const { settings } = useSettingsContext();
  const { tasks } = useTaskContext();
  const [prevParamView, setPrevParamView] = useState(params?.view);
  const [view, setView] = useState(params?.view === "month" ? "month" : "week");
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedKey, setSelectedKey] = useState(null);

  if (params?.view !== prevParamView) {
    setPrevParamView(params?.view);
    if (params?.view === "month" || params?.view === "week") {
      setView(params.view);
      if (params.view === "month") {
        setMonthOffset(0);
      }
    }
  }

  useEffect(() => {
    if (params?.view === "month" || params?.view === "week") {
      router?.setParams?.({ view: undefined });
    }
  }, [params?.view]);

  const week = useMemo(() => getWeek(history, now), [history, now]);
  const weekTotal = useMemo(() => summarizeWeek(week), [week]);
  const month = useMemo(
    () => getMonth(history, now, monthOffset),
    [history, now, monthOffset],
  );
  const monthTotal = useMemo(() => summarizeMonth(month), [month]);
  // Tempo por tarefa no período da aba aberta (semana ou mês exibido)
  const taskRows = useMemo(() => {
    const keys =
      view === "month"
        ? month.days.filter((day) => !day.empty).map((day) => day.key)
        : week.map((day) => day.key);
    return summarizeTasks(history, keys, tasks);
  }, [history, view, month, week, tasks]);
  const streak = useMemo(() => getStreak(history, now), [history, now]);
  const oldestMonthKey = useMemo(() => getOldestHistoryMonthKey(now), [now]);
  const selectedWeekDay =
    week.find((day) => day.key === selectedKey) ?? week[6];
  const selectedDay =
    month.days.find((day) => day.key === selectedKey) ??
    month.days.find((day) => day.isToday) ??
    month.days.find((day) => !day.empty && !day.isFuture);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.inner}>
      <Text style={styles.title}>Histórico</Text>

      <View style={styles.tabs} accessibilityRole="tablist">
        <Pressable
          style={[styles.tab, view === "week" && styles.tabSelected]}
          onPress={() => setView("week")}
          accessibilityRole="tab"
          accessibilityState={{ selected: view === "week" }}
        >
          <Text
            style={[styles.tabText, view === "week" && styles.tabTextSelected]}
          >
            Semana
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tab, view === "month" && styles.tabSelected]}
          onPress={() => setView("month")}
          accessibilityRole="tab"
          accessibilityState={{ selected: view === "month" }}
        >
          <Text
            style={[styles.tabText, view === "month" && styles.tabTextSelected]}
          >
            Mês e metas
          </Text>
        </Pressable>
      </View>

      <View style={styles.tiles}>
        <StatTile
          label={view === "month" ? "Focos no mês" : "Focos na semana"}
          value={view === "month" ? monthTotal.count : weekTotal.count}
        />
        <StatTile
          label="Tempo focado"
          value={formatMinutes(
            view === "month" ? monthTotal.minutes : weekTotal.minutes,
          )}
        />
        <StatTile
          label="Sequência"
          value={`${streak} ${streak === 1 ? "dia" : "dias"}`}
        />
      </View>

      {view === "week" ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Focos por dia</Text>
          <Text style={styles.cardSubtitle}>Últimos 7 dias</Text>
          <WeekChart
            days={week}
            selectedKey={selectedWeekDay.key}
            onSelect={setSelectedKey}
          />
          <View style={styles.detail}>
            <Text style={styles.detailDay}>
              {selectedWeekDay.isToday ? "Hoje" : selectedWeekDay.weekday},{" "}
              {selectedWeekDay.dateLabel}
            </Text>
            <Text style={styles.detailValue}>
              {selectedWeekDay.count}{" "}
              {selectedWeekDay.count === 1 ? "foco" : "focos"} ·{" "}
              {formatMinutes(selectedWeekDay.minutes)}
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.card}>
          <MonthCalendar
            month={month}
            selectedDay={selectedDay}
            selectedKey={selectedKey}
            goal={settings.dailyFocusGoal}
            disablePrevious={month.key <= oldestMonthKey}
            disableNext={monthOffset >= 0}
            onPreviousMonth={() => {
              setMonthOffset((offset) => offset - 1);
              setSelectedKey(null);
            }}
            onNextMonth={() => {
              setMonthOffset((offset) => offset + 1);
              setSelectedKey(null);
            }}
            onSelectDay={setSelectedKey}
          />
        </View>
      )}

      {taskRows.length > 0 ? (
        <TaskBreakdownCard
          subtitle={view === "month" ? "No mês exibido" : "Nos últimos 7 dias"}
          rows={taskRows}
        />
      ) : null}

      {(view === "month" ? monthTotal.count : weekTotal.count) === 0 ? (
        <Text style={styles.empty}>
          Complete um foco para começar seu histórico. 🍅
        </Text>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  inner: {
    alignSelf: "center",
    width: "90%",
    maxWidth: 480,
    gap: 12,
    paddingBottom: 24,
  },
  title: {
    color: colors.text,
    fontSize: fontSizes.lg,
    fontWeight: "bold",
    marginTop: 8,
  },
  tabs: {
    flexDirection: "row",
    alignSelf: "center",
    backgroundColor: colors.surface,
    borderRadius: radii.sm,
    padding: 3,
  },
  tab: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: radii.sm,
  },
  tabSelected: {
    backgroundColor: colors.primary,
  },
  tabText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "600",
  },
  tabTextSelected: {
    color: colors.background,
  },
  tiles: {
    flexDirection: "row",
    gap: 8,
  },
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
  detail: {
    marginTop: 10,
    alignItems: "center",
    gap: 2,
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
  empty: {
    color: colors.muted,
    fontSize: fontSizes.md,
    textAlign: "center",
  },
});
