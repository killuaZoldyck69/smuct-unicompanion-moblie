import React, { memo, useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { fontFamily, titleFontFamily } from "@/theme/typography";
import { SYSTEM_MONITOR_THEME } from "../constants";

interface MonitorHeaderProps {
  topInset: number;
  isRefreshing: boolean;
  isOffline: boolean;
  onRefresh: () => void;
}

export const MonitorHeader = memo(function MonitorHeader({
  topInset,
  isRefreshing,
  isOffline,
  onRefresh,
}: MonitorHeaderProps) {
  const spinValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!isRefreshing) {
      spinValue.setValue(0);
      return;
    }

    const animation = Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    animation.start();

    return () => {
      animation.stop();
      spinValue.setValue(0);
    };
  }, [isRefreshing, spinValue]);

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <View
      style={[
        styles.header,
        { paddingTop: Math.max(topInset + 8, 16) },
      ]}
    >
      <View style={styles.headerTitleWrap}>
        <Text style={styles.headerTitle}>System Monitor</Text>
        <Text style={styles.headerSubtitle}>
          Server telemetry & cluster health
        </Text>
      </View>

      <View style={styles.headerActions}>
        <TouchableOpacity
          style={[
            styles.refreshIconBtn,
            isOffline && styles.refreshIconBtnDisabled,
          ]}
          onPress={onRefresh}
          disabled={isRefreshing || isOffline}
          activeOpacity={0.7}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Refresh system diagnostics"
          accessibilityState={{ disabled: isRefreshing || isOffline }}
        >
          <Animated.View style={{ transform: [{ rotate: spin }] }}>
            <Feather
              name="refresh-cw"
              size={18}
              color={
                isOffline
                  ? SYSTEM_MONITOR_THEME.slateMuted
                  : isRefreshing
                    ? SYSTEM_MONITOR_THEME.indigoAccent
                    : SYSTEM_MONITOR_THEME.navy
              }
            />
          </Animated.View>
        </TouchableOpacity>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 12,
    backgroundColor: SYSTEM_MONITOR_THEME.canvas,
    borderBottomWidth: 1,
    borderBottomColor: SYSTEM_MONITOR_THEME.headerBorder,
  },
  headerTitleWrap: {
    flex: 1,
    paddingRight: 12,
  },
  headerTitle: {
    fontFamily: titleFontFamily,
    fontSize: 24,
    fontWeight: "800",
    color: SYSTEM_MONITOR_THEME.navy,
    letterSpacing: -0.4,
    lineHeight: 30,
  },
  headerSubtitle: {
    fontFamily,
    fontSize: 13,
    fontWeight: "500",
    color: SYSTEM_MONITOR_THEME.slate,
    marginTop: 4,
    lineHeight: 18,
    letterSpacing: -0.1,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  refreshIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: SYSTEM_MONITOR_THEME.card,
    borderWidth: 1,
    borderColor: SYSTEM_MONITOR_THEME.border,
    ...SYSTEM_MONITOR_THEME.primaryShadow,
  },
  refreshIconBtnDisabled: {
    opacity: 0.65,
  },
});
