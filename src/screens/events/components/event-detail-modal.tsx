import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  Linking,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";

import { useCurrentUser } from "@/hooks/use-current-user";
import { useNetworkStatus } from "@/hooks/use-network-status";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { CampusEventItem } from "@/services/event-service";
import { useToggleEventInterested } from "@/features/events/useEvents";
import {
  buildGoogleCalendarEventUrl,
  classifyEventStatusInDhaka,
} from "@/features/events/event-logic";
import { extractApiErrorMessage } from "@/features/profile/profile-error-utils";
import { toastConfig } from "@/components/ui/toast-config";
import { RichNoticeText } from "@/screens/notices/components/rich-notice-text";
import { BENTO_COLORS, getCategoryConfig } from "../constants";
import {
  formatEventFullDate,
  formatEventTime,
  safeShareEvent,
} from "../utils";
import { styles } from "./event-detail-styles";

export interface EventDetailModalProps {
  event: CampusEventItem | null;
  onClose: () => void;
  onEdit?: (event: CampusEventItem) => void;
  onDelete?: (event: CampusEventItem) => void;
}

export const EventDetailModal = React.memo(function EventDetailModal({
  event,
  onClose,
  onEdit,
  onDelete,
}: EventDetailModalProps) {
  useModalStatusBar(!!event, "light-content", "dark-content");
  const modalVisible = useStatusBarSyncedModalVisible(!!event);
  const insets = useSafeAreaInsets();
  const { role } = useCurrentUser();
  const { isOffline } = useNetworkStatus();
  const isAdmin = role === "ADMIN";

  const toggleInterestedMutation = useToggleEventInterested();
  const togglingRef = useRef(false);
  const lastEventRef = useRef<CampusEventItem | null>(null);
  if (event) {
    lastEventRef.current = event;
  }

  const [hasCalendarAdded, setHasCalendarAdded] = useState<boolean>(false);

  useEffect(() => {
    setHasCalendarAdded(false);
  }, [event?.id]);

  useEffect(() => {
    if (!modalVisible && !event) {
      lastEventRef.current = null;
    }
  }, [modalVisible, event]);

  const displayEvent = event ?? lastEventRef.current;
  if (!modalVisible || !displayEvent) return null;

  const isInterested = displayEvent.isInterested ?? false;
  const interestedCount = displayEvent.interestedCount ?? 0;

  const eventDateStr = displayEvent.eventDate || displayEvent.createdAt;
  const { isToday, isPast, isValid } = classifyEventStatusInDhaka(eventDateStr);

  const { dayMonthYear, weekdayText } = formatEventFullDate(eventDateStr);
  const formattedStartTime = formatEventTime(eventDateStr);
  const organizerName = displayEvent.organizer?.trim() || "SMUCT";
  const categoryConfig = getCategoryConfig(displayEvent.category);

  const handleToggleInterested = async () => {
    if (isPast || togglingRef.current || toggleInterestedMutation.isPending) {
      return;
    }
    if (isOffline) {
      Toast.show({
        type: "info",
        text1: "You're Offline",
        text2: "Connect to the internet to update your RSVP status.",
      });
      return;
    }

    togglingRef.current = true;
    try {
      const res = await toggleInterestedMutation.mutateAsync(displayEvent.id);
      Toast.show({
        type: "success",
        text1: res.isInterested ? "Marked as Interested!" : "Interest Removed",
        text2: res.isInterested
          ? `You'll receive a reminder before "${displayEvent.title}".`
          : "You are no longer marked as interested.",
      });
    } catch (error) {
      Toast.show({
        type: "error",
        text1: "RSVP Update Failed",
        text2: extractApiErrorMessage(
          error,
          "Unable to update interested status. Please try again.",
        ),
      });
    } finally {
      togglingRef.current = false;
    }
  };

  const handleAddToCalendar = async () => {
    if (isPast || !isValid) return;
    const gcalUrl = buildGoogleCalendarEventUrl(displayEvent);
    if (!gcalUrl) {
      Toast.show({
        type: "error",
        text1: "Calendar Unavailable",
        text2: "This event does not have a valid scheduled date yet.",
      });
      return;
    }

    try {
      await Linking.openURL(gcalUrl);
      setHasCalendarAdded(true);
    } catch {
      Toast.show({
        type: "error",
        text1: "Could Not Open Calendar",
        text2: "Unable to launch calendar app. Please try again.",
      });
    }
  };

  const isInterestBusy = toggleInterestedMutation.isPending;

  return (
    <Modal
      visible={modalVisible}
      animationType="slide"
      transparent={true}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      accessibilityViewIsModal={true}
      onRequestClose={onClose}
    >
      {!!event && <ExpoStatusBar style="light" />}
      <View
        style={[
          styles.modalOverlay,
          { paddingTop: Math.max(insets.top, 24) },
        ]}
      >
        <TouchableOpacity
          style={styles.backdropDismiss}
          activeOpacity={1}
          onPress={onClose}
          accessible={false}
        />

        <View style={styles.sheetContainer}>
          <View style={styles.handleBar} />

          <View style={styles.header}>
            <TouchableOpacity
              onPress={onClose}
              style={styles.circleBtn}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Close event details"
              activeOpacity={0.7}
            >
              <Feather name="x" size={18} color={BENTO_COLORS.ink} />
            </TouchableOpacity>

            <Text style={styles.headerTitle} numberOfLines={1}>
              Event Details
            </Text>

            <View style={styles.headerRightActions}>
              {isAdmin && (
                <>
                  <TouchableOpacity
                    onPress={() => onEdit?.(displayEvent)}
                    style={[styles.circleBtn, styles.headerActionGap]}
                    hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Edit event"
                    activeOpacity={0.7}
                  >
                    <Feather
                      name="edit-2"
                      size={15}
                      color={BENTO_COLORS.blueAccent}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => onDelete?.(displayEvent)}
                    style={[styles.circleBtn, styles.headerActionGap]}
                    hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Delete event"
                    activeOpacity={0.7}
                  >
                    <Feather
                      name="trash-2"
                      size={15}
                      color={BENTO_COLORS.redAccent}
                    />
                  </TouchableOpacity>
                </>
              )}
              <TouchableOpacity
                onPress={() => safeShareEvent(displayEvent)}
                style={styles.circleBtn}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Share event"
                activeOpacity={0.7}
              >
                <Feather name="share-2" size={16} color={BENTO_COLORS.ink} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,
              isPast && { paddingBottom: Math.max(insets.bottom + 20, 32) },
            ]}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.badgesRow}>
              <View
                style={[
                  styles.categoryPill,
                  {
                    backgroundColor: categoryConfig.badgeBg,
                    borderColor: categoryConfig.badgeBorder,
                  },
                ]}
              >
                <Feather
                  name={categoryConfig.icon}
                  size={12}
                  color={categoryConfig.badgeText}
                  style={{ marginRight: 5 }}
                />
                <Text
                  style={[
                    styles.categoryPillText,
                    { color: categoryConfig.badgeText },
                  ]}
                  maxFontSizeMultiplier={1.2}
                >
                  {categoryConfig.label.toUpperCase()}
                </Text>
              </View>

              <View
                style={[
                  styles.statusPill,
                  isToday && styles.statusPillToday,
                  isPast && styles.statusPillPast,
                ]}
              >
                <Feather
                  name="calendar"
                  size={12}
                  color={
                    isToday
                      ? BENTO_COLORS.emeraldDarkText
                      : isPast
                        ? BENTO_COLORS.subtleText
                        : BENTO_COLORS.blueAccent
                  }
                  style={{ marginRight: 5 }}
                />
                <Text
                  style={[
                    styles.statusText,
                    isToday && styles.statusTextToday,
                    isPast && styles.statusTextPast,
                  ]}
                  maxFontSizeMultiplier={1.2}
                >
                  {isToday
                    ? "HAPPENING TODAY"
                    : isPast
                      ? "COMPLETED EVENT"
                      : "UPCOMING EVENT"}
                </Text>
              </View>
            </View>

            <Text style={styles.eventTitle}>{displayEvent.title}</Text>

            <View style={styles.twoColumnGrid}>
              <View style={styles.gridCard}>
                <View style={styles.cardHeaderRow}>
                  <View style={[styles.iconBox, styles.dateIconBox]}>
                    <Feather
                      name="calendar"
                      size={12}
                      color={BENTO_COLORS.blueAccent}
                    />
                  </View>
                  <Text
                    style={styles.cardHeaderLabel}
                    maxFontSizeMultiplier={1.2}
                  >
                    DATE & TIME
                  </Text>
                </View>
                <Text style={styles.dateMainText}>{dayMonthYear}</Text>
                <View style={styles.weekdayTimeRow}>
                  <Text style={styles.weekdayText}>{weekdayText}</Text>
                  <View style={styles.timeTagPill}>
                    <Feather
                      name="clock"
                      size={9}
                      color={BENTO_COLORS.blueDarker}
                      style={{ marginRight: 2.5 }}
                    />
                    <Text
                      style={styles.timeTagText}
                      maxFontSizeMultiplier={1.2}
                    >
                      {formattedStartTime}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.gridCard}>
                <View style={styles.cardHeaderRow}>
                  <View style={[styles.iconBox, styles.locationIconBox]}>
                    <Feather
                      name="map-pin"
                      size={12}
                      color={BENTO_COLORS.emeraldAccent}
                    />
                  </View>
                  <Text
                    style={styles.cardHeaderLabel}
                    maxFontSizeMultiplier={1.2}
                  >
                    LOCATION
                  </Text>
                </View>
                <Text style={styles.locationValueText} numberOfLines={3}>
                  {displayEvent.location || "To Be Announced"}
                </Text>
              </View>
            </View>

            <View style={styles.organizerCard}>
              <View style={styles.organizerIconBox}>
                <Feather
                  name="award"
                  size={16}
                  color={BENTO_COLORS.indigoDeep}
                />
              </View>
              <View style={styles.organizerTextCol}>
                <Text
                  style={styles.organizerLabel}
                  maxFontSizeMultiplier={1.2}
                >
                  ORGANIZED BY
                </Text>
                <Text style={styles.organizerName} numberOfLines={2}>
                  {organizerName}
                </Text>
              </View>
            </View>

            {!isPast && (
              <View style={styles.interestedCard}>
                <View style={styles.interestedLeft}>
                  <View
                    style={[
                      styles.interestedIconBox,
                      isInterested && styles.interestedIconBoxActive,
                    ]}
                  >
                    <Feather
                      name="heart"
                      size={18}
                      color={
                        isInterested
                          ? BENTO_COLORS.roseDeep
                          : BENTO_COLORS.roseSolid
                      }
                    />
                  </View>
                  <View style={styles.interestedInfo}>
                    <Text style={styles.interestedCountText}>
                      {interestedCount}{" "}
                      {interestedCount === 1 ? "Person" : "People"} Interested
                    </Text>
                    <Text style={styles.interestedSubtext}>
                      {isInterested
                        ? "You'll get an automatic pre-event reminder"
                        : interestedCount === 0
                          ? "Be the first to mark yourself interested"
                          : "Students & faculty marked interest"}
                    </Text>
                  </View>
                </View>

                <View style={styles.interestedCountPill}>
                  <Text
                    style={styles.interestedCountPillText}
                    maxFontSizeMultiplier={1.15}
                  >
                    {interestedCount}
                  </Text>
                </View>
              </View>
            )}

            <View style={styles.aboutCard}>
              <View style={styles.aboutHeaderRow}>
                <View style={styles.aboutIconBox}>
                  <Feather
                    name="file-text"
                    size={14}
                    color={BENTO_COLORS.ink}
                  />
                </View>
                <Text style={styles.aboutLabel} maxFontSizeMultiplier={1.2}>
                  ABOUT THIS EVENT
                </Text>
              </View>
              {displayEvent.description ? (
                <RichNoticeText
                  content={displayEvent.description}
                  style={styles.aboutText}
                />
              ) : (
                <Text style={styles.aboutText}>
                  An interactive event and showcase. Join faculty and peers to
                  participate, gain industry insights, and explore campus
                  opportunities.
                </Text>
              )}
            </View>
          </ScrollView>

          {!isPast && (
            <View
              style={[
                styles.bottomBar,
                { paddingBottom: Math.max(insets.bottom, 16) },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.interestedBtn,
                  isInterested && styles.interestedBtnActive,
                  isInterestBusy && styles.interestedBtnDisabled,
                ]}
                onPress={handleToggleInterested}
                disabled={isInterestBusy}
                activeOpacity={0.85}
                accessible={true}
                accessibilityRole="button"
                accessibilityState={{
                  selected: isInterested,
                  disabled: isInterestBusy,
                }}
                accessibilityLabel={
                  isInterested
                    ? "Remove interested status"
                    : "Mark yourself as interested"
                }
              >
                <Feather
                  name={isInterested ? "check" : "star"}
                  size={16}
                  color={
                    isInterested
                      ? BENTO_COLORS.blueAccent
                      : BENTO_COLORS.slate800
                  }
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={[
                    styles.interestedBtnText,
                    isInterested && styles.interestedBtnTextActive,
                  ]}
                  maxFontSizeMultiplier={1.2}
                >
                  {isInterested ? "Interested" : "Mark Interested"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.reminderBtn,
                  hasCalendarAdded && styles.reminderBtnActive,
                ]}
                onPress={handleAddToCalendar}
                activeOpacity={0.85}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Add this event to Google Calendar"
              >
                <Feather
                  name={hasCalendarAdded ? "check-circle" : "calendar"}
                  size={16}
                  color={BENTO_COLORS.white}
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={styles.reminderBtnText}
                  maxFontSizeMultiplier={1.2}
                >
                  {hasCalendarAdded ? "Added" : "Add to Calendar"}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
      <Toast config={toastConfig} topOffset={insets.top + 12} />
    </Modal>
  );
});
