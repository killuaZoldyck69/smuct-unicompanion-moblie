import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { BUS_UI_THEME, fontFamily } from "@/features/bus/bus-theme";
import { BusPressable } from "@/features/bus/components/bus-pressable";

interface BusDriverBarProps {
  driverName: string | null;
  driverPhone: string | null;
  dialablePhone: string | null;
  onCallDriver: (phone: string) => void;
  onCopyPhone: (phone: string) => void;
}

const ACTION_HIT_SLOP = { top: 4, bottom: 4, left: 4, right: 4 } as const;

export const BusDriverBar = React.memo(function BusDriverBar({
  driverName,
  driverPhone,
  dialablePhone,
  onCallDriver,
  onCopyPhone,
}: BusDriverBarProps) {
  return (
    <View style={styles.driverBar}>
      <View style={styles.driverInfoCol}>
        <View style={styles.driverAvatar}>
          <Feather name="user" size={14} color={colors.navyDeep} />
        </View>
        <View style={styles.driverTextCol}>
          <Text style={styles.driverName} numberOfLines={1}>
            {driverName || "Transport Contact"}
          </Text>
          {driverPhone ? (
            <Text style={styles.driverPhone} numberOfLines={1}>
              {driverPhone}
            </Text>
          ) : null}
        </View>
      </View>

      {dialablePhone ? (
        <View style={styles.driverActionsRow}>
          <BusPressable
            containerStyle={styles.driverCallClip}
            style={styles.driverActionBtn}
            onPress={() => onCallDriver(dialablePhone)}
            hitSlop={ACTION_HIT_SLOP}
            rippleColor={colors.semantic.emerald.border}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Call ${driverName || "driver"} at ${dialablePhone}`}
          >
            <Feather
              name="phone"
              size={13}
              color={colors.semantic.emerald.darker}
            />
            <Text style={styles.driverCallText} maxFontSizeMultiplier={1.2}>
              Call
            </Text>
          </BusPressable>

          <BusPressable
            containerStyle={styles.driverCopyClip}
            style={styles.driverActionBtn}
            onPress={() => onCopyPhone(dialablePhone)}
            hitSlop={ACTION_HIT_SLOP}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Copy phone number ${dialablePhone}`}
          >
            <Feather name="copy" size={13} color={colors.slate700} />
            <Text style={styles.driverCopyText} maxFontSizeMultiplier={1.2}>
              Copy
            </Text>
          </BusPressable>
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  driverBar: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.slate50,
    borderRadius: 14,
    padding: 10,
    marginTop: 12,
    gap: 10,
  },
  driverInfoCol: {
    flexDirection: "row",
    alignItems: "center",
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 168,
    gap: 10,
  },
  driverAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.coolTint,
    alignItems: "center",
    justifyContent: "center",
  },
  driverTextCol: {
    flex: 1,
    minWidth: 0,
  },
  driverName: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.onSurface,
  },
  driverPhone: {
    fontFamily,
    fontSize: 11,
    color: colors.slate600,
    fontVariant: ["tabular-nums"],
    marginTop: 1,
  },
  driverActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginLeft: "auto",
  },
  driverCallClip: {
    borderRadius: BUS_UI_THEME.pillRadius,
    backgroundColor: colors.semantic.emerald.soft,
  },
  driverCopyClip: {
    borderRadius: BUS_UI_THEME.pillRadius,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  driverActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    minHeight: 40,
  },
  driverCallText: {
    fontFamily,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "800",
    color: colors.semantic.emerald.darker,
    includeFontPadding: false,
  },
  driverCopyText: {
    fontFamily,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "700",
    color: colors.slate700,
    includeFontPadding: false,
  },
});
