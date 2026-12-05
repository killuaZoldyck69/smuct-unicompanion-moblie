import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";
import { NOTICE_COLORS, fontFamily } from "../constants";
import { NoticeCategoryKey } from "../types";

interface NoticeStatusBannersProps {
  isOffline: boolean;
  showCachedRefreshError: boolean;
  onRetryRefresh: () => void;
  selectedCategory: NoticeCategoryKey;
  activeCategoryLabel: string;
  totalNoticeCount: number;
  onClearCategory: () => void;
}

export const NoticeStatusBanners = React.memo(function NoticeStatusBanners({
  isOffline,
  showCachedRefreshError,
  onRetryRefresh,
  selectedCategory,
  activeCategoryLabel,
  totalNoticeCount,
  onClearCategory,
}: NoticeStatusBannersProps) {
  return (
    <>
      {isOffline && (
        <View style={styles.offlineBanner}>
          <Feather
            name="wifi-off"
            size={14}
            color={NOTICE_COLORS.amberText}
            style={{ marginRight: 8 }}
          />
          <Text style={styles.offlineBannerText}>
            You&apos;re offline. Showing cached notices.
          </Text>
        </View>
      )}

      {showCachedRefreshError && !isOffline && (
        <View style={styles.refreshErrorBanner}>
          <Feather
            name="alert-triangle"
            size={14}
            color={NOTICE_COLORS.redText}
            style={{ marginRight: 8 }}
          />
          <Text style={styles.refreshErrorText}>
            Could not refresh notices.
          </Text>
          <TouchableOpacity
            onPress={onRetryRefresh}
            hitSlop={{ top: 6, bottom: 6, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Retry refreshing notices"
          >
            <Text style={styles.refreshRetryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {selectedCategory !== "ALL" && (
        <View style={styles.activeFilterRow}>
          <View style={styles.activeFilterPill}>
            <Text
              style={styles.activeFilterPillText}
              maxFontSizeMultiplier={1.25}
            >
              Category: {activeCategoryLabel} ({totalNoticeCount})
            </Text>
            <TouchableOpacity
              onPress={onClearCategory}
              style={styles.clearFilterChip}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Clear category filter"
              activeOpacity={0.7}
            >
              <Feather name="x" size={13} color={NOTICE_COLORS.white} />
            </TouchableOpacity>
          </View>
        </View>
      )}
    </>
  );
});

const styles = StyleSheet.create({
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: NOTICE_COLORS.amberTint,
    borderWidth: 1,
    borderColor: NOTICE_COLORS.amberBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 12,
  },
  offlineBannerText: {
    flex: 1,
    fontFamily,
    fontSize: 12.5,
    fontWeight: "600",
    color: NOTICE_COLORS.amberText,
  },
  refreshErrorBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: NOTICE_COLORS.redTint,
    borderWidth: 1,
    borderColor: NOTICE_COLORS.redBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 12,
  },
  refreshErrorText: {
    flex: 1,
    fontFamily,
    fontSize: 12.5,
    fontWeight: "600",
    color: NOTICE_COLORS.redText,
  },
  refreshRetryText: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "800",
    color: NOTICE_COLORS.deepNavy,
  },
  activeFilterRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  activeFilterPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: NOTICE_COLORS.deepNavy,
    paddingVertical: 6,
    paddingLeft: 12,
    paddingRight: 6,
    borderRadius: NOTICE_COLORS.pillRadius,
  },
  activeFilterPillText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: NOTICE_COLORS.white,
    marginRight: 6,
  },
  clearFilterChip: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: NOTICE_COLORS.whiteAlpha20,
    alignItems: "center",
    justifyContent: "center",
  },
});
