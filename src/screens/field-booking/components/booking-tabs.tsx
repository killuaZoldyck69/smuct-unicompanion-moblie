import React, { memo } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { FIELD_THEME } from "../constants";
import type { TabType } from "../types";

interface BookingTabsProps {
  activeTab: TabType;
  onSelectTab: (tab: TabType) => void;
  isAdmin?: boolean;
  pendingRequestsCount?: number;
  myBookingsCount?: number;
  scheduleCount?: number;
}

function formatBadgeCount(count: number): string {
  return count > 99 ? "99+" : String(count);
}

export const BookingTabs = memo(function BookingTabs({
  activeTab,
  onSelectTab,
  isAdmin = false,
  pendingRequestsCount,
  myBookingsCount,
  scheduleCount,
}: BookingTabsProps) {
  const isRequests = activeTab === "REQUESTS";
  const isSchedule = activeTab === "SCHEDULE";
  const isMyBookings = activeTab === "MY_BOOKINGS";

  if (isAdmin) {
    return (
      <View style={styles.container}>
        <View style={styles.segmentedTrack} accessibilityRole="tablist">
          <TouchableOpacity
            style={[styles.segment, isRequests && styles.segmentActive]}
            onPress={() => onSelectTab("REQUESTS")}
            activeOpacity={0.8}
            accessible={true}
            accessibilityRole="tab"
            accessibilityLabel={`All Requests tab${
              typeof pendingRequestsCount === "number"
                ? `, ${pendingRequestsCount} pending`
                : ""
            }`}
            accessibilityState={{ selected: isRequests }}
          >
            <Feather
              name="inbox"
              size={13.5}
              color={isRequests ? FIELD_THEME.navy : FIELD_THEME.slate}
              style={styles.tabIcon}
            />
            <Text
              style={[
                styles.segmentText,
                isRequests && styles.segmentTextActive,
              ]}
              numberOfLines={1}
            >
              Requests
            </Text>
            {typeof pendingRequestsCount === "number" &&
              pendingRequestsCount > 0 && (
                <View style={[styles.countBadge, styles.countBadgePending]}>
                  <Text style={styles.countTextPending}>
                    {formatBadgeCount(pendingRequestsCount)}
                  </Text>
                </View>
              )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.segment, isSchedule && styles.segmentActive]}
            onPress={() => onSelectTab("SCHEDULE")}
            activeOpacity={0.8}
            accessible={true}
            accessibilityRole="tab"
            accessibilityLabel={`Public Schedule tab${
              typeof scheduleCount === "number" ? `, ${scheduleCount} slots` : ""
            }`}
            accessibilityState={{ selected: isSchedule }}
          >
            <Feather
              name="globe"
              size={13.5}
              color={isSchedule ? FIELD_THEME.navy : FIELD_THEME.slate}
              style={styles.tabIcon}
            />
            <Text
              style={[
                styles.segmentText,
                isSchedule && styles.segmentTextActive,
              ]}
              numberOfLines={1}
            >
              Schedule
            </Text>
            {typeof scheduleCount === "number" && scheduleCount > 0 && (
              <View
                style={[
                  styles.countBadge,
                  isSchedule
                    ? styles.countBadgeActive
                    : styles.countBadgeInactive,
                ]}
              >
                <Text
                  style={[
                    styles.countText,
                    isSchedule
                      ? styles.countTextActive
                      : styles.countTextInactive,
                  ]}
                >
                  {formatBadgeCount(scheduleCount)}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.segmentedTrack} accessibilityRole="tablist">
        <TouchableOpacity
          style={[styles.segment, isMyBookings && styles.segmentActive]}
          onPress={() => onSelectTab("MY_BOOKINGS")}
          activeOpacity={0.8}
          accessible={true}
          accessibilityRole="tab"
          accessibilityLabel={`My Bookings tab${
            typeof myBookingsCount === "number"
              ? `, ${myBookingsCount} bookings`
              : ""
          }`}
          accessibilityState={{ selected: isMyBookings }}
        >
          <Feather
            name="calendar"
            size={14}
            color={isMyBookings ? FIELD_THEME.navy : FIELD_THEME.slate}
            style={styles.tabIcon}
          />
          <Text
            style={[
              styles.segmentText,
              isMyBookings && styles.segmentTextActive,
            ]}
            numberOfLines={1}
          >
            My Bookings
          </Text>
          {typeof myBookingsCount === "number" && myBookingsCount > 0 && (
            <View
              style={[
                styles.countBadge,
                isMyBookings
                  ? styles.countBadgeActive
                  : styles.countBadgeInactive,
              ]}
            >
              <Text
                style={[
                  styles.countText,
                  isMyBookings
                    ? styles.countTextActive
                    : styles.countTextInactive,
                ]}
              >
                {formatBadgeCount(myBookingsCount)}
              </Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.segment, isSchedule && styles.segmentActive]}
          onPress={() => onSelectTab("SCHEDULE")}
          activeOpacity={0.8}
          accessible={true}
          accessibilityRole="tab"
          accessibilityLabel={`Public Schedule tab${
            typeof scheduleCount === "number" ? `, ${scheduleCount} slots` : ""
          }`}
          accessibilityState={{ selected: isSchedule }}
        >
          <Feather
            name="globe"
            size={14}
            color={isSchedule ? FIELD_THEME.navy : FIELD_THEME.slate}
            style={styles.tabIcon}
          />
          <Text
            style={[
              styles.segmentText,
              isSchedule && styles.segmentTextActive,
            ]}
            numberOfLines={1}
          >
            Public Schedule
          </Text>
          {typeof scheduleCount === "number" && scheduleCount > 0 && (
            <View
              style={[
                styles.countBadge,
                isSchedule
                  ? styles.countBadgeActive
                  : styles.countBadgeInactive,
              ]}
            >
              <Text
                style={[
                  styles.countText,
                  isSchedule
                    ? styles.countTextActive
                    : styles.countTextInactive,
                ]}
              >
                {formatBadgeCount(scheduleCount)}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: FIELD_THEME.canvas,
  },
  segmentedTrack: {
    flexDirection: "row",
    backgroundColor: FIELD_THEME.trackBg,
    borderRadius: 16,
    padding: 4,
    borderWidth: 1,
    borderColor: FIELD_THEME.trackBorder,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  segmentActive: {
    backgroundColor: FIELD_THEME.card,
    shadowColor: FIELD_THEME.navy,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  tabIcon: {
    marginRight: 6,
  },
  segmentText: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: "600",
    color: FIELD_THEME.slate,
  },
  segmentTextActive: {
    color: FIELD_THEME.navy,
    fontWeight: "700",
  },
  countBadge: {
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 10,
    minWidth: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  countBadgeActive: {
    backgroundColor: FIELD_THEME.navy,
  },
  countBadgeInactive: {
    backgroundColor: FIELD_THEME.badgeInactiveBg,
  },
  countText: {
    fontSize: 10.5,
    fontWeight: "800",
  },
  countTextActive: {
    color: FIELD_THEME.white,
  },
  countBadgePending: {
    backgroundColor: FIELD_THEME.amber,
  },
  countTextPending: {
    fontSize: 10,
    fontWeight: "800",
    color: FIELD_THEME.white,
  },
  countTextInactive: {
    color: FIELD_THEME.slate,
  },
});
