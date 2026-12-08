import React, { memo, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import {
  hasBookingStarted,
  isSafeFieldImageUrl,
} from "@/features/field-booking/field-logic";
import type { FieldBookingItem } from "@/services/field-service";
import { FIELD_THEME } from "../../constants";
import {
  formatDate,
  formatPurposeWithEmoji,
  formatTime,
  getBookingDuration,
  isPastBooking,
} from "../../utils";
import { BookingStatusBadge } from "../booking-status-badge";

interface AdminBookingCardProps {
  item: FieldBookingItem;
  onApprove: (item: FieldBookingItem) => void;
  onReject: (item: FieldBookingItem) => void;
  onDelete: (item: FieldBookingItem) => void;
  onViewProfile: (item: FieldBookingItem) => void;
  isUpdatingStatus?: boolean;
  updatingAction?: "APPROVE" | "REJECT" | null;
  isDeleting?: boolean;
}

export const AdminBookingCard = memo(function AdminBookingCard({
  item,
  onApprove,
  onReject,
  onDelete,
  onViewProfile,
  isUpdatingStatus = false,
  updatingAction = null,
  isDeleting = false,
}: AdminBookingCardProps) {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);

  const duration = getBookingDuration(item);
  const dateDisplay = formatDate(item.bookingDate || item.startTime);
  const titleDisplay = formatPurposeWithEmoji(item.purpose);

  const user = item.user;
  const userName = (user?.name || "University Member").trim() || "University Member";
  const userInitial = userName.charAt(0).toUpperCase() || "U";
  const trimmedImage = typeof user?.image === "string" ? user.image.trim() : "";
  const safeImageUrl =
    isSafeFieldImageUrl(trimmedImage) && failedImageUrl !== trimmedImage
      ? trimmedImage
      : null;

  const sp = user?.studentProfile;
  const tp = user?.teacherProfile;

  const isTeacher = Boolean(tp || user?.role === "TEACHER");
  const isAdminUser = user?.role === "ADMIN";
  const roleLabel = isAdminUser
    ? "Admin"
    : isTeacher
      ? "Faculty"
      : "Student";

  const memberId = sp?.studentId || tp?.teacherId || null;
  const department = sp?.department || tp?.department || null;
  const subMeta = [memberId, department].filter(Boolean).join(" • ");

  const statusNorm = (item.status || "").trim().toUpperCase();
  const leftAccentColor =
    statusNorm === "APPROVED"
      ? FIELD_THEME.emerald
      : statusNorm === "REJECTED"
        ? FIELD_THEME.rose
        : FIELD_THEME.amber;

  const isPending = statusNorm === "PENDING";
  const isPast = isPastBooking(item);
  const hasStarted = hasBookingStarted(item);
  const isBusy = isUpdatingStatus || isDeleting;
  const isApproving = isUpdatingStatus && updatingAction === "APPROVE";
  const isRejecting = isUpdatingStatus && updatingAction === "REJECT";

  return (
    <View
      style={[
        styles.card,
        { borderLeftColor: leftAccentColor },
        isPast && styles.cardPast,
      ]}
    >
      <View style={styles.cardHeader}>
        <View style={styles.dateWrap}>
          <Feather
            name="calendar"
            size={13}
            color={isPast ? FIELD_THEME.slateLight : FIELD_THEME.navy}
            style={styles.calIcon}
          />
          <Text
            style={[styles.dateText, isPast && styles.dateTextPast]}
            numberOfLines={1}
          >
            {dateDisplay}
          </Text>
          {isPast && (
            <View style={styles.pastBadge}>
              <Text style={styles.pastBadgeText}>PAST</Text>
            </View>
          )}
        </View>

        <BookingStatusBadge status={item.status} />
      </View>

      <View style={styles.timeRow}>
        <View style={styles.timePill}>
          <Feather
            name="clock"
            size={12}
            color={FIELD_THEME.indigo}
            style={styles.clockIcon}
          />
          <Text style={styles.timeText}>
            {formatTime(item.startTime)} – {formatTime(item.endTime)}
          </Text>
        </View>

        {duration ? (
          <View style={styles.durationPill}>
            <Text style={styles.durationText}>{duration}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.titleRow}>
        <Text style={styles.purposeTitle} numberOfLines={2}>
          {titleDisplay}
        </Text>
      </View>

      <TouchableOpacity
        style={styles.reserverBox}
        onPress={() => onViewProfile(item)}
        activeOpacity={0.7}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={`View profile of ${userName}, ${roleLabel}${subMeta ? `, ${subMeta}` : ""}`}
      >
        <View style={styles.avatarWrap}>
          {safeImageUrl ? (
            <Image
              source={{ uri: safeImageUrl }}
              style={styles.avatarImage}
              cachePolicy="memory-disk"
              contentFit="cover"
              transition={150}
              accessibilityLabel={`${userName} profile photo`}
              onError={() => setFailedImageUrl(safeImageUrl)}
            />
          ) : (
            <Text style={styles.avatarText}>{userInitial}</Text>
          )}
        </View>

        <View style={styles.reserverInfo}>
          <View style={styles.reserverNameRow}>
            <Text style={styles.reserverName} numberOfLines={1}>
              {userName}
            </Text>
            <View
              style={[
                styles.rolePill,
                isAdminUser
                  ? styles.rolePillAdmin
                  : isTeacher
                    ? styles.rolePillTeacher
                    : styles.rolePillStudent,
              ]}
            >
              <Text
                style={[
                  styles.rolePillText,
                  isAdminUser
                    ? styles.roleTextAdmin
                    : isTeacher
                      ? styles.roleTextTeacher
                      : styles.roleTextStudent,
                ]}
              >
                {roleLabel}
              </Text>
            </View>
          </View>

          {subMeta ? (
            <Text style={styles.reserverSubMeta} numberOfLines={1}>
              {subMeta}
            </Text>
          ) : null}
        </View>

        <View style={styles.viewProfileTrigger}>
          <Feather name="chevron-right" size={16} color={FIELD_THEME.slate} />
        </View>
      </TouchableOpacity>

      <View style={[styles.actionsFooter, isPast && styles.actionsFooterPast]}>
        {!isPast ? (
          isPending ? (
            <View style={styles.decisionRow}>
              <TouchableOpacity
                style={[
                  styles.actionBtn,
                  styles.rejectBtn,
                  isBusy && styles.btnDisabled,
                ]}
                onPress={() => onReject(item)}
                disabled={isBusy}
                activeOpacity={0.75}
                accessible={true}
                accessibilityRole="button"
                accessibilityState={{ disabled: isBusy, busy: isRejecting }}
                accessibilityLabel={`Reject request for ${item.purpose}`}
              >
                {isRejecting ? (
                  <ActivityIndicator size="small" color={FIELD_THEME.rose} />
                ) : (
                  <>
                    <Feather
                      name="x-circle"
                      size={14}
                      color={FIELD_THEME.rose}
                      style={styles.btnIcon}
                    />
                    <Text style={styles.rejectBtnText} numberOfLines={1}>
                      Reject
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              {!hasStarted ? (
                <TouchableOpacity
                  style={[
                    styles.actionBtn,
                    styles.approveBtn,
                    isBusy && styles.btnDisabled,
                  ]}
                  onPress={() => onApprove(item)}
                  disabled={isBusy}
                  activeOpacity={0.8}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isBusy, busy: isApproving }}
                  accessibilityLabel={`Approve request for ${item.purpose}`}
                >
                  {isApproving ? (
                    <ActivityIndicator size="small" color={FIELD_THEME.white} />
                  ) : (
                    <>
                      <Feather
                        name="check-circle"
                        size={14}
                        color={FIELD_THEME.white}
                        style={styles.btnIcon}
                      />
                      <Text style={styles.approveBtnText} numberOfLines={1}>
                        Approve
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              ) : (
                <View style={styles.startedNoticePill}>
                  <Text style={styles.startedNoticeText} numberOfLines={1}>
                    Slot started
                  </Text>
                </View>
              )}
            </View>
          ) : (
            <View style={styles.secondaryActionsRow}>
              {statusNorm === "APPROVED" && (
                <TouchableOpacity
                  style={[
                    styles.secondaryActionBtn,
                    isBusy && styles.btnDisabled,
                  ]}
                  onPress={() => onReject(item)}
                  disabled={isBusy}
                  activeOpacity={0.7}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isBusy, busy: isRejecting }}
                  accessibilityLabel={`Change booking to rejected for ${item.purpose}`}
                >
                  {isRejecting ? (
                    <ActivityIndicator size="small" color={FIELD_THEME.rose} />
                  ) : (
                    <>
                      <Feather
                        name="slash"
                        size={12}
                        color={FIELD_THEME.rose}
                        style={styles.secondaryIcon}
                      />
                      <Text style={styles.secondaryActionRejectText}>
                        Change to Reject
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              )}

              {statusNorm === "REJECTED" && !hasStarted && (
                <TouchableOpacity
                  style={[
                    styles.secondaryActionBtn,
                    isBusy && styles.btnDisabled,
                  ]}
                  onPress={() => onApprove(item)}
                  disabled={isBusy}
                  activeOpacity={0.7}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isBusy, busy: isApproving }}
                  accessibilityLabel={`Re-approve request for ${item.purpose}`}
                >
                  {isApproving ? (
                    <ActivityIndicator
                      size="small"
                      color={FIELD_THEME.emerald}
                    />
                  ) : (
                    <>
                      <Feather
                        name="check"
                        size={12}
                        color={FIELD_THEME.emerald}
                        style={styles.secondaryIcon}
                      />
                      <Text style={styles.secondaryActionApproveText}>
                        Re-Approve
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              )}

              {statusNorm === "REJECTED" && hasStarted && (
                <View style={styles.pastNoticeRow}>
                  <Feather
                    name="clock"
                    size={12.5}
                    color={FIELD_THEME.slate}
                    style={styles.btnIcon}
                  />
                  <Text style={styles.pastNoticeText}>Slot already started</Text>
                </View>
              )}
            </View>
          )
        ) : (
          <View style={styles.pastNoticeRow}>
            <Feather
              name="clock"
              size={12.5}
              color={FIELD_THEME.slate}
              style={styles.btnIcon}
            />
            <Text style={styles.pastNoticeText}>The Date Passed</Text>
          </View>
        )}

        <TouchableOpacity
          style={[
            styles.deleteBtn,
            isPast && styles.deleteBtnPast,
            isBusy && styles.btnDisabled,
          ]}
          onPress={() => onDelete(item)}
          disabled={isBusy}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessible={true}
          accessibilityRole="button"
          accessibilityState={{ disabled: isBusy, busy: isDeleting }}
          accessibilityLabel={`Delete request by ${userName}`}
        >
          {isDeleting ? (
            <ActivityIndicator size="small" color={FIELD_THEME.rose} />
          ) : (
            <>
              <Feather
                name="trash-2"
                size={14}
                color={FIELD_THEME.rose}
                style={isPast ? styles.btnIcon : undefined}
              />
              {isPast && <Text style={styles.deleteBtnPastText}>Delete</Text>}
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: FIELD_THEME.card,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
    shadowColor: FIELD_THEME.navy,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 8,
  },
  dateWrap: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
  },
  calIcon: {
    marginRight: 6,
  },
  dateText: {
    fontSize: 13,
    fontWeight: "700",
    color: FIELD_THEME.navy,
    flexShrink: 1,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
    flexWrap: "wrap",
  },
  timePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: FIELD_THEME.indigoBg,
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: 8,
  },
  clockIcon: {
    marginRight: 5,
  },
  timeText: {
    fontSize: 12,
    fontWeight: "700",
    color: FIELD_THEME.indigo,
  },
  durationPill: {
    backgroundColor: FIELD_THEME.slateSubtle,
    paddingHorizontal: 8,
    paddingVertical: 4.5,
    borderRadius: 8,
  },
  durationText: {
    fontSize: 11,
    fontWeight: "600",
    color: FIELD_THEME.slate,
  },
  titleRow: {
    marginBottom: 10,
  },
  purposeTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: FIELD_THEME.navy,
    letterSpacing: -0.3,
    lineHeight: 22,
  },
  reserverBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: FIELD_THEME.canvas,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
    marginBottom: 12,
  },
  avatarWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: FIELD_THEME.slateSubtle,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  avatarText: {
    fontSize: 13,
    fontWeight: "800",
    color: FIELD_THEME.navy,
  },
  reserverInfo: {
    flex: 1,
    marginRight: 8,
  },
  reserverNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 2,
  },
  reserverName: {
    flexShrink: 1,
    fontSize: 13.5,
    fontWeight: "700",
    color: FIELD_THEME.navy,
  },
  rolePill: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  rolePillStudent: {
    backgroundColor: FIELD_THEME.indigoBg,
  },
  rolePillTeacher: {
    backgroundColor: FIELD_THEME.emeraldBg,
  },
  rolePillAdmin: {
    backgroundColor: FIELD_THEME.adminBadgeBg,
  },
  rolePillText: {
    fontSize: 10,
    fontWeight: "800",
  },
  roleTextStudent: {
    color: FIELD_THEME.indigo,
  },
  roleTextTeacher: {
    color: FIELD_THEME.emerald,
  },
  roleTextAdmin: {
    color: FIELD_THEME.adminAccent,
  },
  reserverSubMeta: {
    fontSize: 11.5,
    color: FIELD_THEME.slate,
    fontWeight: "500",
  },
  viewProfileTrigger: {
    paddingLeft: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  actionsFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: FIELD_THEME.borderSubtle,
  },
  decisionRow: {
    flexDirection: "row",
    gap: 8,
    flex: 1,
  },
  actionBtn: {
    flex: 1,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    paddingVertical: 9,
    borderRadius: 10,
  },
  btnIcon: {
    marginRight: 5,
  },
  secondaryIcon: {
    marginRight: 4,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  rejectBtn: {
    backgroundColor: FIELD_THEME.roseBg,
    borderWidth: 1,
    borderColor: FIELD_THEME.roseBorder,
  },
  rejectBtnText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: FIELD_THEME.rose,
  },
  approveBtn: {
    backgroundColor: FIELD_THEME.emerald,
  },
  approveBtnText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: FIELD_THEME.white,
  },
  startedNoticePill: {
    flex: 1,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: FIELD_THEME.slateSubtle,
    borderRadius: 10,
    paddingHorizontal: 8,
  },
  startedNoticeText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: FIELD_THEME.slate,
  },
  secondaryActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 8,
  },
  secondaryActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 36,
    backgroundColor: FIELD_THEME.slateSubtle,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  secondaryActionRejectText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: FIELD_THEME.rose,
  },
  secondaryActionApproveText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: FIELD_THEME.emerald,
  },
  deleteBtn: {
    width: 36,
    height: 36,
    borderRadius: 9,
    backgroundColor: FIELD_THEME.roseBg,
    alignItems: "center",
    justifyContent: "center",
  },
  cardPast: {
    backgroundColor: FIELD_THEME.canvas,
    borderColor: FIELD_THEME.trackBg,
  },
  dateTextPast: {
    color: FIELD_THEME.slate,
  },
  pastBadge: {
    backgroundColor: FIELD_THEME.slateSubtle,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
    marginLeft: 6,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
  },
  pastBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: FIELD_THEME.slate,
    letterSpacing: 0.4,
  },
  actionsFooterPast: {
    justifyContent: "space-between",
  },
  pastNoticeRow: {
    flexDirection: "row",
    alignItems: "center",
    flexShrink: 1,
    marginRight: 8,
  },
  pastNoticeText: {
    flexShrink: 1,
    fontSize: 12,
    color: FIELD_THEME.slate,
    fontWeight: "600",
  },
  deleteBtnPast: {
    flexDirection: "row",
    alignItems: "center",
    width: "auto",
    minHeight: 40,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: FIELD_THEME.roseBg,
    borderWidth: 1,
    borderColor: FIELD_THEME.roseBorder,
  },
  deleteBtnPastText: {
    fontSize: 12,
    fontWeight: "700",
    color: FIELD_THEME.rose,
  },
});
