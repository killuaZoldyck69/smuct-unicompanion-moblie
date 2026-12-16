import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { BUS_UI_THEME, fontFamily } from "../bus-theme";
import type { BusDirection } from "../types";

interface BusDirectionBadgeProps {
  direction: BusDirection;
}

export const BusDirectionBadge = React.memo(function BusDirectionBadge({
  direction,
}: BusDirectionBadgeProps) {
  const isToCampus = direction === "TO_CAMPUS";

  return (
    <View
      style={[
        styles.badge,
        isToCampus ? styles.toCampusBg : styles.fromCampusBg,
      ]}
    >
      <Feather
        name={isToCampus ? "arrow-up-right" : "arrow-down-left"}
        size={11}
        color={
          isToCampus
            ? colors.semantic.emerald.darker
            : colors.semantic.blue.darker
        }
      />
      <Text
        style={[
          styles.label,
          isToCampus ? styles.toCampusText : styles.fromCampusText,
        ]}
        maxFontSizeMultiplier={1.2}
      >
        {isToCampus ? "To Campus" : "From Campus"}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BUS_UI_THEME.pillRadius,
    gap: 4,
  },
  toCampusBg: {
    backgroundColor: colors.semantic.emerald.tint,
  },
  fromCampusBg: {
    backgroundColor: colors.semantic.blue.tint,
  },
  label: {
    fontFamily,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "800",
    includeFontPadding: false,
  },
  toCampusText: {
    color: colors.semantic.emerald.darker,
  },
  fromCampusText: {
    color: colors.semantic.blue.darker,
  },
});
