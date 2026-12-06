import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";
import { BENTO_COLORS, fontFamily, getCategoryConfig } from "../constants";

interface EventStatusBannersProps {
  isOffline: boolean;
  showCachedRefreshError: boolean;
  onRetryRefresh: () => void;
  debouncedSearch: string;
  selectedCategory: string;
  onClearSearch: () => void;
  onClearCategory: () => void;
}

export const EventStatusBanners = React.memo(function EventStatusBanners({
  isOffline,
  showCachedRefreshError,
  onRetryRefresh,
  debouncedSearch,
  selectedCategory,
  onClearSearch,
  onClearCategory,
}: EventStatusBannersProps) {
  return (
    <>
      {isOffline && (
        <View style={styles.offlineBanner}>
          <Feather
            name="wifi-off"
            size={14}
            color={BENTO_COLORS.amberText}
            style={{ marginRight: 8 }}
          />
          <Text style={styles.offlineBannerText}>
            You&apos;re offline. Showing cached campus events.
          </Text>
        </View>
      )}

      {showCachedRefreshError && !isOffline && (
        <View style={styles.refreshErrorBanner}>
          <Feather
            name="alert-triangle"
            size={14}
            color={BENTO_COLORS.redText}
            style={{ marginRight: 8 }}
          />
          <Text style={styles.refreshErrorText}>
            Could not refresh campus events.
          </Text>
          <TouchableOpacity
            onPress={onRetryRefresh}
            hitSlop={{ top: 6, bottom: 6, left: 8, right: 8 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Retry refreshing events"
          >
            <Text style={styles.refreshRetryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {(debouncedSearch.length > 0 || selectedCategory !== "ALL") && (
        <View style={styles.activeFiltersRow}>
          {debouncedSearch.length > 0 && (
            <View style={styles.activeSearchBadgeRow}>
              <Text
                style={styles.activeSearchBadgeText}
                numberOfLines={1}
                maxFontSizeMultiplier={1.25}
              >
                &ldquo;{debouncedSearch}&rdquo;
              </Text>
              <TouchableOpacity
                onPress={onClearSearch}
                style={styles.clearSearchChip}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Clear search filter"
              >
                <Feather name="x" size={12} color={BENTO_COLORS.white} />
              </TouchableOpacity>
            </View>
          )}

          {selectedCategory !== "ALL" && (
            <View style={styles.activeCategoryBadgeRow}>
              <Text
                style={styles.activeCategoryBadgeText}
                numberOfLines={1}
                maxFontSizeMultiplier={1.25}
              >
                Category: {getCategoryConfig(selectedCategory).label}
              </Text>
              <TouchableOpacity
                onPress={onClearCategory}
                style={styles.clearCategoryChip}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Clear category filter"
              >
                <Feather name="x" size={12} color={BENTO_COLORS.white} />
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
    </>
  );
});

const styles = StyleSheet.create({
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO_COLORS.amberTint,
    borderWidth: 1,
    borderColor: BENTO_COLORS.amberBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 8,
  },
  offlineBannerText: {
    flex: 1,
    fontFamily,
    fontSize: 12.5,
    fontWeight: "600",
    color: BENTO_COLORS.amberText,
  },
  refreshErrorBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO_COLORS.redTint,
    borderWidth: 1,
    borderColor: BENTO_COLORS.redBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 8,
  },
  refreshErrorText: {
    flex: 1,
    fontFamily,
    fontSize: 12.5,
    fontWeight: "600",
    color: BENTO_COLORS.redText,
  },
  refreshRetryText: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "800",
    color: BENTO_COLORS.deepNavy,
  },
  activeFiltersRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  activeSearchBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO_COLORS.blueTint,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BENTO_COLORS.blueAlpha20,
    maxWidth: "100%",
  },
  activeSearchBadgeText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: BENTO_COLORS.blueAccent,
    flexShrink: 1,
  },
  clearSearchChip: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: BENTO_COLORS.blueAccent,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 6,
  },
  activeCategoryBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO_COLORS.amberTint,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BENTO_COLORS.amberBorder,
  },
  activeCategoryBadgeText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: BENTO_COLORS.amberText,
  },
  clearCategoryChip: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: BENTO_COLORS.amberText,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 6,
  },
});
