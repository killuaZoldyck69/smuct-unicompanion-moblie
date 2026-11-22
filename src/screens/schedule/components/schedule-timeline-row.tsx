import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { BENTO_COLORS, ClassRoutineItem, fontFamily } from "../constants";
import { calculateClassInterval, isRoutineItemLiveNow } from "../utils";
import { ClassRoutineCard } from "./class-routine-card";
import { LiveNodeBeepRing } from "./live-beep-indicator";

interface ScheduleTimelineRowProps {
  item: ClassRoutineItem;
  index: number;
  dayItems: ClassRoutineItem[];
  isToday: boolean;
  nextClassId?: string;
  now: Date;
  onOpenNotice: (item: ClassRoutineItem) => void;
}

export const ScheduleTimelineRow = React.memo(function ScheduleTimelineRow({
  item,
  index,
  dayItems,
  isToday,
  nextClassId,
  now,
  onOpenNotice,
}: ScheduleTimelineRowProps) {
  const totalInDay = dayItems.length;
  const isFirst = index === 0;
  const isLast = index === totalInDay - 1;
  const sequenceNumber = index + 1;
  const nextItem = !isLast ? dayItems[index + 1] : null;
  const intervalInfo = nextItem
    ? calculateClassInterval(item, nextItem)
    : null;

  const isLive = isToday && isRoutineItemLiveNow(item, now);
  const isNext = !isLive && isToday && item.id === nextClassId;
  const isCancelled = item.activeNotice?.type === "CANCELLED";

  return (
    <View style={styles.itemWrapper}>
      <View style={styles.row}>
        <View style={styles.rail}>
          <View
            style={[
              styles.line,
              isFirst && styles.lineFirst,
              isLast && totalInDay > 1 && styles.lineLast,
              totalInDay === 1 && styles.lineSingle,
            ]}
          />

          <View
            style={[
              styles.node,
              isLive && styles.streamlineNodeLive,
              isNext && styles.streamlineNodeNext,
              isCancelled && styles.nodeCancelled,
            ]}
          >
            {isLive && <LiveNodeBeepRing size={24} />}
            <Text
              style={[styles.nodeText, isCancelled && styles.nodeTextCancelled]}
              maxFontSizeMultiplier={1.2}
            >
              {sequenceNumber}
            </Text>
          </View>
        </View>

        <View style={styles.cardContent}>
          <ClassRoutineCard
            item={item}
            isToday={isToday}
            isLast={isLast}
            isLive={isLive}
            nextClassId={nextClassId}
            sequenceNumber={sequenceNumber}
            totalInDay={totalInDay}
            onOpenNotice={onOpenNotice}
          />
        </View>
      </View>

      {!isLast && (
        <View style={styles.connectorRow}>
          <View style={styles.rail}>
            <View style={styles.connectorLine} />
            <View
              style={[
                styles.connectorDot,
                intervalInfo?.isBackToBack && styles.connectorDotBackToBack,
              ]}
            />
          </View>

          <View style={styles.breakWrap}>
            <View
              style={[
                styles.breakPill,
                intervalInfo?.isBackToBack && styles.breakPillBackToBack,
                intervalInfo?.isOverlap && styles.breakPillOverlap,
              ]}
            >
              <View
                style={[
                  styles.breakIconCircle,
                  intervalInfo?.isBackToBack &&
                    styles.breakIconCircleBackToBack,
                  intervalInfo?.isOverlap && styles.breakIconCircleOverlap,
                ]}
              >
                <Feather
                  name={
                    intervalInfo?.isBackToBack
                      ? "zap"
                      : intervalInfo?.isOverlap
                        ? "alert-circle"
                        : "coffee"
                  }
                  size={11}
                  color={
                    intervalInfo?.isBackToBack
                      ? colors.semantic.emerald.accent
                      : intervalInfo?.isOverlap
                        ? colors.semantic.red.deep
                        : colors.semantic.violet.accent
                  }
                />
              </View>

              <Text
                style={[
                  styles.breakDurationText,
                  intervalInfo?.isBackToBack &&
                    styles.breakDurationTextBackToBack,
                  intervalInfo?.isOverlap && styles.breakDurationTextOverlap,
                ]}
                maxFontSizeMultiplier={1.2}
              >
                {intervalInfo?.label || "Next Class"}
              </Text>

              {intervalInfo?.timeSpan && (
                <>
                  <View style={styles.breakSeparatorDot} />
                  <Text
                    style={styles.breakTimeSpanText}
                    maxFontSizeMultiplier={1.2}
                  >
                    {intervalInfo.timeSpan}
                  </Text>
                </>
              )}
            </View>
          </View>
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  itemWrapper: {
    position: "relative",
  },
  row: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  rail: {
    width: 26,
    alignItems: "center",
    position: "relative",
  },
  line: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: colors.slate300,
    left: 12,
  },
  lineFirst: {
    top: 14,
  },
  lineLast: {
    bottom: undefined,
    height: 26,
  },
  lineSingle: {
    display: "none",
  },
  node: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: BENTO_COLORS.deepNavy,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 14,
    zIndex: 2,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  streamlineNodeLive: {
    backgroundColor: colors.semantic.red.deep,
    borderWidth: 2,
    borderColor: colors.semantic.red.border,
  },
  streamlineNodeNext: {
    backgroundColor: colors.semantic.sky.deep,
    borderWidth: 2,
    borderColor: colors.semantic.sky.border,
  },
  nodeCancelled: {
    backgroundColor: colors.semantic.red.tint,
    borderWidth: 1.5,
    borderColor: colors.semantic.red.light,
  },
  nodeText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    color: colors.white,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
  },
  nodeTextCancelled: {
    color: colors.semantic.red.deep,
  },
  cardContent: {
    flex: 1,
    marginLeft: 8,
  },
  connectorRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 6,
    minHeight: 32,
  },
  connectorLine: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: colors.slate300,
    left: 12,
  },
  connectorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.slate400,
    borderWidth: 1.5,
    borderColor: colors.white,
    zIndex: 2,
  },
  connectorDotBackToBack: {
    backgroundColor: colors.semantic.emerald.accent,
  },
  breakWrap: {
    flex: 1,
    marginLeft: 8,
    justifyContent: "center",
  },
  breakPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    flexWrap: "wrap",
    maxWidth: "100%",
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    rowGap: 2,
    columnGap: 5,
  },
  breakPillBackToBack: {
    backgroundColor: colors.semantic.emerald.softTint,
    borderColor: colors.semantic.emerald.mintBorder,
  },
  breakPillOverlap: {
    backgroundColor: colors.semantic.red.tint,
    borderColor: colors.semantic.red.border,
  },
  breakIconCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.semantic.violet.soft,
    alignItems: "center",
    justifyContent: "center",
  },
  breakIconCircleBackToBack: {
    backgroundColor: colors.semantic.emerald.soft,
  },
  breakIconCircleOverlap: {
    backgroundColor: colors.semantic.red.softBorder,
  },
  breakDurationText: {
    fontFamily,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "800",
    color: colors.semantic.violet.deep,
    includeFontPadding: false,
  },
  breakDurationTextBackToBack: {
    color: colors.semantic.emerald.darker,
  },
  breakDurationTextOverlap: {
    color: colors.semantic.red.deep,
  },
  breakSeparatorDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: colors.slate400,
  },
  breakTimeSpanText: {
    fontFamily,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: "600",
    color: colors.slate500,
    fontVariant: ["tabular-nums"],
    flexShrink: 1,
    includeFontPadding: false,
  },
});
