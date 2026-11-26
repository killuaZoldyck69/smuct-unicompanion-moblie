import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { CGPA_THEME, fontFamily } from "../constants";

interface AutoFillBannerProps {
  isOffline: boolean;
  isAutoFilling: boolean;
  onAutoFill: () => void;
  onClearAll: () => void;
}

export const AutoFillBanner = React.memo(function AutoFillBanner({
  isOffline,
  isAutoFilling,
  onAutoFill,
  onClearAll,
}: AutoFillBannerProps) {
  return (
    <>
      {isOffline && (
        <View style={styles.offlineBanner} accessibilityRole="alert">
          <Feather
            name="wifi-off"
            size={15}
            color={CGPA_THEME.amberDarkText}
          />
          <Text maxFontSizeMultiplier={1.25} style={styles.offlineBannerText}>
            Offline mode — manual calculation works, auto-fill requires internet.
          </Text>
        </View>
      )}

      <View style={styles.autoFillBanner}>
        <Pressable
          style={({ pressed }) => [
            styles.autoFillLeftCol,
            pressed && !isAutoFilling && styles.pressed,
          ]}
          android_ripple={{ color: CGPA_THEME.ripple, borderless: false }}
          onPress={onAutoFill}
          disabled={isAutoFilling}
          accessible={true}
          accessibilityRole="button"
          accessibilityState={{
            busy: isAutoFilling,
            disabled: isAutoFilling,
          }}
          accessibilityLabel="Auto-fill enrolled courses from your hubs"
        >
          {isAutoFilling ? (
            <ActivityIndicator
              size="small"
              color={CGPA_THEME.indigoSolid}
              style={styles.autoFillIcon}
            />
          ) : (
            <Feather
              name="zap"
              size={20}
              color={CGPA_THEME.indigoSolid}
              style={styles.autoFillIcon}
            />
          )}
          <View style={styles.autoFillTextCol}>
            <Text maxFontSizeMultiplier={1.25} style={styles.autoFillTitle}>
              Auto-fill My Courses
            </Text>
            <Text
              maxFontSizeMultiplier={1.25}
              numberOfLines={2}
              style={styles.autoFillSubtitle}
            >
              Load courses from your active hubs
            </Text>
          </View>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.clearBtn,
            pressed && styles.pressed,
          ]}
          hitSlop={4}
          android_ripple={{ color: CGPA_THEME.ripple, borderless: false }}
          onPress={onClearAll}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Clear all courses"
        >
          <Feather name="trash-2" size={14} color={CGPA_THEME.subtleText} />
          <Text maxFontSizeMultiplier={1.25} style={styles.clearBtnText}>
            Clear
          </Text>
        </Pressable>
      </View>
    </>
  );
});

const styles = StyleSheet.create({
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: CGPA_THEME.amberTint,
    borderColor: CGPA_THEME.amberBorder,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12,
  },
  offlineBannerText: {
    flex: 1,
    fontFamily,
    fontSize: 12.5,
    fontWeight: "600",
    color: CGPA_THEME.amberDarkText,
    lineHeight: 17,
  },
  autoFillBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: CGPA_THEME.indigoTint,
    borderRadius: CGPA_THEME.innerCardRadius,
    borderWidth: 1,
    borderColor: CGPA_THEME.indigoBorder,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 16,
    gap: 8,
  },
  autoFillLeftCol: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    paddingRight: 6,
    borderRadius: 12,
    overflow: "hidden",
  },
  autoFillIcon: {
    marginRight: 10,
  },
  autoFillTextCol: {
    flex: 1,
    minWidth: 0,
  },
  autoFillTitle: {
    fontFamily,
    fontSize: 14,
    fontWeight: "800",
    color: CGPA_THEME.indigoDark,
    includeFontPadding: false,
  },
  autoFillSubtitle: {
    fontFamily,
    fontSize: 11.5,
    color: CGPA_THEME.subtleText,
    marginTop: 2,
    lineHeight: 15,
  },
  clearBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: CGPA_THEME.white,
    minHeight: 44,
    paddingHorizontal: 13,
    borderRadius: CGPA_THEME.pillRadius,
    borderWidth: 1,
    borderColor: CGPA_THEME.borderColor,
    overflow: "hidden",
  },
  clearBtnText: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "700",
    color: CGPA_THEME.subtleText,
    includeFontPadding: false,
  },
  pressed: {
    opacity: 0.82,
  },
});
