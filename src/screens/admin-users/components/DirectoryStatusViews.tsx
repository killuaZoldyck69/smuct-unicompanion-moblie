import React from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";

import { colors } from "@/theme/colors";
import { THEME, fontFamily, titleFontFamily } from "../constants";

interface DirectoryStatusBannersProps {
  isOffline: boolean;
  isError: boolean;
  hasUsers: boolean;
  onRetry: () => void;
}

export const DirectoryStatusBanners = React.memo(
  ({
    isOffline,
    isError,
    hasUsers,
    onRetry,
  }: DirectoryStatusBannersProps) => {
    if (!isOffline && !(isError && hasUsers)) {
      return null;
    }

    return (
      <>
        {isOffline && (
          <View style={styles.offlineBanner}>
            <Feather
              name="wifi-off"
              size={14}
              color={colors.semantic.amber.darkText}
            />
            <Text style={styles.offlineBannerText}>
              You are offline. Showing cached data; edits require an internet
              connection.
            </Text>
          </View>
        )}

        {isError && hasUsers && (
          <View style={styles.refreshErrorBanner}>
            <Feather
              name="alert-circle"
              size={14}
              color={colors.semantic.red.darkText}
            />
            <Text style={styles.refreshErrorBannerText}>
              Failed to refresh directory list.
            </Text>
            <TouchableOpacity
              onPress={onRetry}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Retry refreshing directory list"
            >
              <Text
                style={[
                  styles.retryInlineBtnText,
                  { color: colors.semantic.red.darkText },
                ]}
              >
                Retry
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </>
    );
  },
);

interface DirectoryEmptyOrErrorStateProps {
  isError: boolean;
  isOffline: boolean;
  hasSearchOrFilters: boolean;
  isStudentTab: boolean;
  primaryThemeColor: string;
  tabBarClearance: number;
  onRetry: () => void;
  onResetFilters: () => void;
}

export const DirectoryEmptyOrErrorState = React.memo(
  ({
    isError,
    isOffline,
    hasSearchOrFilters,
    isStudentTab,
    primaryThemeColor,
    tabBarClearance,
    onRetry,
    onResetFilters,
  }: DirectoryEmptyOrErrorStateProps) => {
    if (isError) {
      return (
        <View style={[styles.centerBox, { paddingBottom: tabBarClearance }]}>
          <View style={styles.errorIconCircle}>
            <Feather
              name={isOffline ? "wifi-off" : "alert-circle"}
              size={34}
              color={colors.semantic.red.darkText}
            />
          </View>
          <Text style={styles.emptyTitle}>
            {isOffline ? "You Are Offline" : "Unable to Load Directory"}
          </Text>
          <Text style={styles.emptySubtitle}>
            {isOffline
              ? "Connect to the internet to fetch the latest user records."
              : "Something went wrong while loading members. Please try again."}
          </Text>
          <TouchableOpacity
            style={[
              styles.resetFiltersBtn,
              { backgroundColor: primaryThemeColor },
            ]}
            onPress={onRetry}
            accessibilityRole="button"
            accessibilityLabel="Retry loading directory"
          >
            <Text style={styles.resetFiltersBtnText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={[styles.centerBox, { paddingBottom: tabBarClearance }]}>
        <View style={styles.emptyIconCircle}>
          <Feather name="users" size={36} color={THEME.textMuted} />
        </View>
        <Text style={styles.emptyTitle}>No Members Found</Text>
        <Text style={styles.emptySubtitle}>
          {hasSearchOrFilters
            ? "Try adjusting your search query or department filter."
            : `No ${isStudentTab ? "students" : "teachers"} registered yet.`}
        </Text>
        {hasSearchOrFilters && (
          <TouchableOpacity
            style={[
              styles.resetFiltersBtn,
              { backgroundColor: primaryThemeColor },
            ]}
            onPress={onResetFilters}
            accessibilityRole="button"
            accessibilityLabel="Clear all filters and search"
          >
            <Text style={styles.resetFiltersBtnText}>Clear Filters</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  },
);

interface DirectoryListFooterProps {
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
  usersCount: number;
  hasNextPage: boolean;
  isStudentTab: boolean;
  primaryThemeColor: string;
  onRetryNextPage: () => void;
}

export const DirectoryListFooter = React.memo(
  ({
    isFetchingNextPage,
    isFetchNextPageError,
    usersCount,
    hasNextPage,
    isStudentTab,
    primaryThemeColor,
    onRetryNextPage,
  }: DirectoryListFooterProps) => {
    if (isFetchingNextPage) {
      return (
        <View style={styles.listFooterLoading}>
          <ActivityIndicator size="small" color={primaryThemeColor} />
          <Text style={styles.listFooterLoadingText}>
            Loading more members...
          </Text>
        </View>
      );
    }
    if (isFetchNextPageError && usersCount > 0) {
      return (
        <View style={styles.listFooterError}>
          <Text style={styles.listFooterErrorText}>
            Could not load more members.
          </Text>
          <TouchableOpacity
            style={styles.retryInlineBtn}
            onPress={onRetryNextPage}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Retry loading more members"
          >
            <Text
              style={[styles.retryInlineBtnText, { color: primaryThemeColor }]}
            >
              Retry
            </Text>
          </TouchableOpacity>
        </View>
      );
    }
    if (usersCount > 0 && !hasNextPage) {
      return (
        <View style={styles.listFooterEnd}>
          <Text style={styles.listFooterEndText}>
            Showing all {usersCount} {isStudentTab ? "students" : "teachers"}
          </Text>
        </View>
      );
    }
    return null;
  },
);

const styles = StyleSheet.create({
  centerBox: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 30,
    marginTop: 40,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  errorIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.semantic.red.softBorder,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontFamily: titleFontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: THEME.textPrimary,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontFamily,
    fontSize: 13,
    color: THEME.textSecondary,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 20,
  },
  resetFiltersBtn: {
    minHeight: 44,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  resetFiltersBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  listFooterLoading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
    gap: 8,
  },
  listFooterLoadingText: {
    fontFamily,
    fontSize: 13,
    color: THEME.textSecondary,
    fontWeight: "500",
  },
  listFooterEnd: {
    alignItems: "center",
    paddingVertical: 20,
  },
  listFooterEndText: {
    fontFamily,
    fontSize: 12,
    color: THEME.textMuted,
    fontWeight: "600",
  },
  listFooterError: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    gap: 10,
  },
  listFooterErrorText: {
    fontFamily,
    fontSize: 13,
    color: THEME.textSecondary,
    fontWeight: "500",
  },
  retryInlineBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  retryInlineBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.semantic.amber.soft,
    gap: 8,
  },
  offlineBannerText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    color: colors.semantic.amber.darkText,
    fontWeight: "600",
  },
  refreshErrorBanner: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.semantic.red.softBorder,
    gap: 8,
  },
  refreshErrorBannerText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    color: colors.semantic.red.darkText,
    fontWeight: "600",
  },
});
