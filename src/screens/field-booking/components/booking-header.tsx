import React, { memo, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import type { FieldBookingSettings } from "@/services/field-service";
import { fontFamily, titleFontFamily } from "@/theme/typography";
import { FIELD_THEME } from "../constants";
import { CampusFieldArt } from "./campus-field-art";

interface BookingHeaderProps {
  isLoadingSettings: boolean;
  isErrorSettings?: boolean;
  onRetrySettings?: () => void;
  settings?: FieldBookingSettings | null;
  onBookField?: () => void;
  canBook?: boolean;
  isAdmin?: boolean;
  onManageGround?: () => void;
}

export const BookingHeader = memo(function BookingHeader({
  isLoadingSettings,
  isErrorSettings = false,
  onRetrySettings,
  settings,
  onBookField,
  canBook = true,
  isAdmin = false,
  onManageGround,
}: BookingHeaderProps) {
  const [isNoticeExpanded, setIsNoticeExpanded] = useState(false);

  const isStatusUnavailable = !isLoadingSettings && isErrorSettings && !settings;
  const isClosed =
    !isLoadingSettings && !isStatusUnavailable && settings?.isBookingOpen === false;
  const trimmedNotice = settings?.closedNotice?.trim() || "";
  const closureNotice =
    trimmedNotice ||
    "The campus field is temporarily closed for maintenance or university scheduled events.";
  const isNoticeExpandable =
    closureNotice.length > 140 || closureNotice.includes("\n");

  return (
    <View style={styles.container}>
      <View style={styles.headerTopRow}>
        <View style={styles.titleColumn}>
          <Text style={styles.headerTitle} accessibilityRole="header">
            Field Booking
          </Text>
          <Text style={styles.headerSubtitle}>
            Reserve university sports grounds for matches, practice & events.
          </Text>
        </View>

        <View style={styles.artColumn}>
          <CampusFieldArt />
        </View>
      </View>

      {!isLoadingSettings && (
        <View style={styles.availabilityRow}>
          <View style={styles.statusChipWrapper}>
            {isStatusUnavailable ? (
              <TouchableOpacity
                style={styles.statusUnavailableChip}
                onPress={onRetrySettings}
                disabled={!onRetrySettings}
                activeOpacity={0.75}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Ground status unavailable. Tap to retry."
              >
                <Feather
                  name="refresh-cw"
                  size={11.5}
                  color={FIELD_THEME.offlineAccent}
                  style={styles.statusRetryIcon}
                />
                <Text style={styles.statusUnavailableText} numberOfLines={1}>
                  Status unavailable · Retry
                </Text>
              </TouchableOpacity>
            ) : !isClosed ? (
              <View style={styles.groundOpenChip}>
                <View style={styles.livePulseDot} />
                <Text style={styles.groundOpenText} numberOfLines={1}>
                  Ground open for reservations
                </Text>
              </View>
            ) : (
              <View style={styles.groundClosedChip}>
                <View style={styles.closedPulseDot} />
                <Text style={styles.groundClosedText} numberOfLines={1}>
                  Reservations closed
                </Text>
              </View>
            )}
          </View>

          <View style={styles.headerRightActions}>
            {isAdmin && onManageGround && (
              <TouchableOpacity
                style={styles.manageGroundBtn}
                onPress={onManageGround}
                activeOpacity={0.8}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Manage ground status and notice"
              >
                <Feather
                  name="sliders"
                  size={12.5}
                  color={FIELD_THEME.navy}
                  style={styles.manageIcon}
                />
                <Text style={styles.manageGroundText}>Manage</Text>
              </TouchableOpacity>
            )}

            {!isAdmin && canBook && onBookField && (
              <TouchableOpacity
                style={styles.bookFieldHeaderBtn}
                onPress={onBookField}
                activeOpacity={0.85}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Book campus sports field"
              >
                <Feather
                  name="plus"
                  size={13}
                  color={FIELD_THEME.white}
                  style={styles.bookFieldBtnIcon}
                />
                <Text style={styles.bookFieldHeaderBtnText}>Book Field</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {isClosed && (
        <View style={styles.noticeBanner} accessibilityRole="alert">
          <View style={styles.noticeHeaderRow}>
            <Feather
              name="alert-triangle"
              size={16}
              color={FIELD_THEME.rose}
            />
            <Text style={styles.noticeTitle}>Field Currently Unavailable</Text>
          </View>
          <Text
            style={styles.noticeDesc}
            numberOfLines={isNoticeExpanded ? undefined : 3}
          >
            {closureNotice}
          </Text>
          {isNoticeExpandable && (
            <TouchableOpacity
              onPress={() => setIsNoticeExpanded((prev) => !prev)}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.noticeToggleBtn}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={
                isNoticeExpanded ? "Show less notice" : "Show more notice"
              }
            >
              <Text style={styles.noticeToggleText}>
                {isNoticeExpanded ? "Show less" : "Show more"}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    backgroundColor: FIELD_THEME.canvas,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  titleColumn: {
    flex: 1,
    paddingRight: 10,
    paddingTop: 6,
  },
  headerTitle: {
    fontFamily: titleFontFamily,
    fontSize: 24,
    fontWeight: "800",
    color: FIELD_THEME.deepNavy,
    letterSpacing: -0.4,
    lineHeight: 30,
  },
  headerSubtitle: {
    fontFamily,
    fontSize: 13,
    fontWeight: "500",
    color: FIELD_THEME.slate,
    marginTop: 4,
    lineHeight: 18,
    letterSpacing: -0.1,
  },
  artColumn: {
    width: 120,
    height: 76,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  availabilityRow: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "nowrap",
  },
  statusChipWrapper: {
    flexShrink: 1,
    marginRight: 8,
  },
  groundOpenChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: FIELD_THEME.emeraldBg,
    paddingHorizontal: 10,
    paddingVertical: 5.5,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: FIELD_THEME.emeraldBorder,
  },
  livePulseDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: FIELD_THEME.emerald,
    marginRight: 6.5,
  },
  groundOpenText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: FIELD_THEME.emerald,
    flexShrink: 1,
  },
  groundClosedChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: FIELD_THEME.roseBg,
    paddingHorizontal: 10,
    paddingVertical: 5.5,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: FIELD_THEME.roseBorder,
  },
  closedPulseDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: FIELD_THEME.rose,
    marginRight: 6.5,
  },
  groundClosedText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: FIELD_THEME.rose,
    flexShrink: 1,
  },
  statusUnavailableChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: FIELD_THEME.offlineBg,
    paddingHorizontal: 10,
    paddingVertical: 5.5,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: FIELD_THEME.offlineBorder,
  },
  statusRetryIcon: {
    marginRight: 6,
  },
  statusUnavailableText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: FIELD_THEME.offlineText,
    flexShrink: 1,
  },
  headerRightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  manageGroundBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: FIELD_THEME.slateSubtle,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
  },
  manageIcon: {
    marginRight: 4,
  },
  manageGroundText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: FIELD_THEME.navy,
  },
  bookFieldHeaderBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: FIELD_THEME.navy,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 18,
    shadowColor: FIELD_THEME.navy,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 2,
    flexShrink: 0,
  },
  bookFieldBtnIcon: {
    marginRight: 4,
  },
  bookFieldHeaderBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: FIELD_THEME.white,
    letterSpacing: -0.2,
  },
  noticeBanner: {
    backgroundColor: FIELD_THEME.roseBg,
    marginTop: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: FIELD_THEME.roseBorder,
  },
  noticeHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 3,
  },
  noticeTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: FIELD_THEME.rose,
    marginLeft: 6,
  },
  noticeDesc: {
    fontSize: 11.5,
    color: FIELD_THEME.noticeText,
    lineHeight: 16,
  },
  noticeToggleBtn: {
    alignSelf: "flex-start",
    marginTop: 4,
  },
  noticeToggleText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: FIELD_THEME.rose,
  },
});
