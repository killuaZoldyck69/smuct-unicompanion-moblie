import React, { useCallback, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Image as ExpoImage } from "expo-image";
import { Feather } from "@expo/vector-icons";
import { getDepartmentShortName } from "@/data/programs";
import { isSafeComplaintImageUrl } from "@/features/complaints/complaint-logic";
import {
  fontFamily,
  timeAgo,
} from "@/screens/campus-hub/shared/design-tokens";
import type { ComplaintItem } from "@/services/complaint-service";
import { formatCardDateTime } from "@/utils/date-formatter";
import { COMPLAINT_THEME } from "../constants";

export interface ComplaintCardProps {
  item: ComplaintItem;
  // Student actions
  onEdit?: (item: ComplaintItem) => void;
  onDelete?: (item: ComplaintItem) => void;
  // Admin actions
  isAdmin?: boolean;
  onAccept?: (item: ComplaintItem) => void;
  onReject?: (item: ComplaintItem) => void;
  onResolve?: (item: ComplaintItem) => void;
}

export const ComplaintCard = React.memo(function ComplaintCard({
  item,
  onEdit,
  onDelete,
  isAdmin = false,
  onAccept,
  onReject,
  onResolve,
}: ComplaintCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);

  const toggleExpand = useCallback(() => {
    setIsExpanded((prev) => !prev);
  }, []);

  const isPending = item.status === "PENDING";
  const isAccepted = item.status === "ACCEPTED";
  const isResolved = item.status === "RESOLVED";
  const isRejected = item.status === "REJECTED";

  const safeAvatarUrl = isSafeComplaintImageUrl(item.user?.image)
    ? item.user.image.trim()
    : null;
  const showAvatarImage =
    Boolean(safeAvatarUrl) && failedImageUrl !== safeAvatarUrl;

  return (
    <View style={styles.card}>
      {/* Top Header Row: Category, Anonymous badge, Status badge */}
      <View style={styles.headerRow}>
        <View style={styles.leftTags}>
          <View style={styles.categoryPill}>
            <Text style={styles.categoryText}>{item.category}</Text>
          </View>

          {item.isAnonymous && (
            <View style={styles.anonymousBadge}>
              <Feather
                name="eye-off"
                size={11}
                color={COMPLAINT_THEME.anonymousSolid}
              />
              <Text style={styles.anonymousText}>Anonymous</Text>
            </View>
          )}
        </View>

        {/* Status Badge */}
        {isResolved && (
          <View style={[styles.statusBadge, styles.statusResolved]}>
            <Feather
              name="check-circle"
              size={12}
              color={COMPLAINT_THEME.statusResolved.color}
            />
            <Text style={[styles.statusText, styles.statusResolvedText]}>
              Resolved
            </Text>
          </View>
        )}
        {isAccepted && (
          <View style={[styles.statusBadge, styles.statusAccepted]}>
            <Feather
              name="check"
              size={12}
              color={COMPLAINT_THEME.statusAccepted.color}
            />
            <Text style={[styles.statusText, styles.statusAcceptedText]}>
              Accepted
            </Text>
          </View>
        )}
        {isRejected && (
          <View style={[styles.statusBadge, styles.statusRejected]}>
            <Feather
              name="x-circle"
              size={12}
              color={COMPLAINT_THEME.statusRejected.color}
            />
            <Text style={[styles.statusText, styles.statusRejectedText]}>
              Rejected
            </Text>
          </View>
        )}
        {isPending && (
          <View style={[styles.statusBadge, styles.statusPending]}>
            <Feather
              name="clock"
              size={12}
              color={COMPLAINT_THEME.statusPending.color}
            />
            <Text style={[styles.statusText, styles.statusPendingText]}>
              Pending
            </Text>
          </View>
        )}
      </View>

      {/* Admin Mode: Complainant Identity Block */}
      {isAdmin && (
        <View style={styles.complainantSection}>
          {item.isAnonymous ? (
            <View style={styles.anonymousBanner}>
              <View style={styles.anonymousIconCircle}>
                <Feather
                  name="eye-off"
                  size={13}
                  color={COMPLAINT_THEME.anonymousSolid}
                />
              </View>
              <View style={styles.anonymousTextCol}>
                <Text style={styles.anonymousBannerTitle}>
                  Anonymous Submission
                </Text>
                <Text style={styles.anonymousBannerDesc}>
                  Identity protected by university privacy policy
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.userBanner}>
              {showAvatarImage && safeAvatarUrl ? (
                <ExpoImage
                  source={{ uri: safeAvatarUrl }}
                  style={styles.userAvatar}
                  cachePolicy="memory-disk"
                  contentFit="cover"
                  transition={150}
                  onError={() => setFailedImageUrl(safeAvatarUrl)}
                />
              ) : (
                <View style={styles.userAvatarFallback}>
                  <Text style={styles.userAvatarText}>
                    {item.user?.name?.charAt(0).toUpperCase() || "?"}
                  </Text>
                </View>
              )}
              <View style={styles.userInfoCol}>
                <View style={styles.userNameRow}>
                  <Text style={styles.userName} numberOfLines={1}>
                    {item.user?.name || "Complainant"}
                  </Text>
                  {item.user?.role && (
                    <View style={styles.roleBadge}>
                      <Text style={styles.roleBadgeText}>
                        {item.user.role}
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={styles.userMeta} numberOfLines={1}>
                  {item.user?.studentProfile?.studentId
                    ? `ID: ${item.user.studentProfile.studentId} • `
                    : item.user?.teacherProfile?.teacherId
                      ? `Faculty ID: ${item.user.teacherProfile.teacherId} • `
                      : ""}
                  {item.user?.teacherProfile?.designation
                    ? `${item.user.teacherProfile.designation} • `
                    : ""}
                  {item.user?.studentProfile?.department ||
                  item.user?.teacherProfile?.department
                    ? `${getDepartmentShortName(item.user?.studentProfile?.department || item.user?.teacherProfile?.department)} • `
                    : ""}
                  {formatCardDateTime(item.createdAt)}
                </Text>
              </View>
            </View>
          )}
        </View>
      )}

      {/* Complaint Title */}
      <Text style={styles.title}>{item.title}</Text>

      {/* Description Body (Collapsible / Expandable) */}
      <Text
        style={styles.description}
        numberOfLines={isExpanded ? undefined : 2}
      >
        {item.description}
      </Text>

      {/* Expanded Details: Official Admin Response & Status Context */}
      {isExpanded && (
        <View style={styles.expandedContent}>
          {item.adminRemarks ? (
            <View style={styles.adminRemarksBox}>
              <View style={styles.adminRemarksHeader}>
                <View style={styles.adminIconCircle}>
                  <Feather
                    name="shield"
                    size={13}
                    color={COMPLAINT_THEME.statusAccepted.text}
                  />
                </View>
                <Text style={styles.adminRemarksTitle}>
                  Official Administration Response
                </Text>
              </View>
              <Text style={styles.adminRemarksText}>{item.adminRemarks}</Text>
            </View>
          ) : isAccepted ? (
            <View style={styles.acceptedNoticeBox}>
              <Feather
                name="check-circle"
                size={13}
                color={COMPLAINT_THEME.statusAccepted.color}
                style={styles.noticeIconOffset}
              />
              <Text style={styles.acceptedNoticeText}>
                This grievance has been accepted by administration and is
                actively queued for resolution.
              </Text>
            </View>
          ) : (
            isPending && (
              <View style={styles.pendingNoticeBox}>
                <Feather
                  name="info"
                  size={13}
                  color={COMPLAINT_THEME.statusPending.color}
                  style={styles.noticeIconOffset}
                />
                <Text style={styles.pendingNoticeText}>
                  This grievance has been queued for review by the campus
                  affairs committee.
                </Text>
              </View>
            )
          )}
        </View>
      )}

      {/* Collapse / Expand Toggle Button */}
      <TouchableOpacity
        style={styles.expandToggleBtn}
        onPress={toggleExpand}
        activeOpacity={0.7}
        accessible={true}
        accessibilityRole="button"
        accessibilityState={{ expanded: isExpanded }}
        accessibilityLabel={
          isExpanded ? "Collapse complaint details" : "Expand complaint details"
        }
      >
        <Text style={styles.expandToggleText}>
          {isExpanded ? "Show Less" : "Show Details"}
        </Text>
        <Feather
          name={isExpanded ? "chevron-up" : "chevron-down"}
          size={14}
          color={COMPLAINT_THEME.accent}
        />
      </TouchableOpacity>

      {/* Footer: Tracking ID, Timeline & Action Buttons */}
      <View style={styles.cardFooter}>
        <View style={styles.metaRow}>
          <View style={styles.idPill}>
            <Text style={styles.idText}>
              #{item.id.slice(0, 8).toUpperCase()}
            </Text>
          </View>
          <View style={styles.timeRow}>
            <Feather
              name="calendar"
              size={11}
              color={COMPLAINT_THEME.textMuted}
            />
            <Text style={styles.timeText} numberOfLines={1}>
              {timeAgo(item.createdAt)}
            </Text>
          </View>
        </View>

        {/* Action Controls */}
        <View style={styles.actionButtonsRow}>
          {isAdmin ? (
            /* Admin Mode Actions */
            <View style={styles.adminActionsContainer}>
              {isPending && (
                <>
                  <TouchableOpacity
                    style={[styles.adminBtn, styles.acceptBtn]}
                    onPress={() => onAccept?.(item)}
                    activeOpacity={0.8}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={`Accept complaint: ${item.title}`}
                  >
                    <Feather
                      name="check"
                      size={11}
                      color={COMPLAINT_THEME.white}
                    />
                    <Text style={styles.adminBtnText}>Accept</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.adminBtn, styles.rejectBtn]}
                    onPress={() => onReject?.(item)}
                    activeOpacity={0.8}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={`Reject complaint: ${item.title}`}
                  >
                    <Feather
                      name="x"
                      size={11}
                      color={COMPLAINT_THEME.white}
                    />
                    <Text style={styles.adminBtnText}>Reject</Text>
                  </TouchableOpacity>
                </>
              )}

              {isAccepted && (
                <>
                  <TouchableOpacity
                    style={[styles.adminBtn, styles.resolveBtn]}
                    onPress={() => onResolve?.(item)}
                    activeOpacity={0.8}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={`Resolve complaint: ${item.title}`}
                  >
                    <Feather
                      name="check-circle"
                      size={11}
                      color={COMPLAINT_THEME.white}
                    />
                    <Text style={styles.adminBtnText}>Resolve</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.adminBtn, styles.rejectBtn]}
                    onPress={() => onReject?.(item)}
                    activeOpacity={0.8}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={`Reject complaint: ${item.title}`}
                  >
                    <Feather
                      name="x"
                      size={11}
                      color={COMPLAINT_THEME.white}
                    />
                    <Text style={styles.adminBtnText}>Reject</Text>
                  </TouchableOpacity>
                </>
              )}

              {onDelete && (
                <TouchableOpacity
                  style={[styles.actionIconBtn, styles.deleteBtn]}
                  onPress={() => onDelete(item)}
                  activeOpacity={0.7}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete complaint: ${item.title}`}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Feather
                    name="trash-2"
                    size={12}
                    color={COMPLAINT_THEME.danger}
                  />
                </TouchableOpacity>
              )}
            </View>
          ) : (
            /* Student / Teacher Mode Actions */
            <>
              {isPending && onEdit && (
                <TouchableOpacity
                  style={styles.actionIconBtn}
                  onPress={() => onEdit(item)}
                  activeOpacity={0.7}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Edit complaint"
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Feather
                    name="edit-2"
                    size={14}
                    color={COMPLAINT_THEME.textPrimary}
                  />
                </TouchableOpacity>
              )}

              {isPending && onDelete && (
                <TouchableOpacity
                  style={[styles.actionIconBtn, styles.deleteBtn]}
                  onPress={() => onDelete(item)}
                  activeOpacity={0.7}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Delete complaint"
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Feather
                    name="trash-2"
                    size={14}
                    color={COMPLAINT_THEME.danger}
                  />
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: COMPLAINT_THEME.surface,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.borderSubtle,
    ...COMPLAINT_THEME.shadow,
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
    gap: 8,
  },
  leftTags: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
    flexShrink: 1,
  },
  categoryPill: {
    backgroundColor: COMPLAINT_THEME.accentLight,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 8,
  },
  categoryText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    color: COMPLAINT_THEME.accentText,
    letterSpacing: 0.2,
  },
  anonymousBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COMPLAINT_THEME.anonymousBg,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.anonymousBorder,
  },
  anonymousText: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "700",
    color: COMPLAINT_THEME.anonymousSolid,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4.5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: COMPLAINT_THEME.pillRadius,
  },
  statusPending: {
    backgroundColor: COMPLAINT_THEME.statusPending.bg,
  },
  statusPendingText: {
    color: COMPLAINT_THEME.statusPending.color,
  },
  statusAccepted: {
    backgroundColor: COMPLAINT_THEME.statusAccepted.bg,
  },
  statusAcceptedText: {
    color: COMPLAINT_THEME.statusAccepted.color,
  },
  statusResolved: {
    backgroundColor: COMPLAINT_THEME.statusResolved.bg,
  },
  statusResolvedText: {
    color: COMPLAINT_THEME.statusResolved.color,
  },
  statusRejected: {
    backgroundColor: COMPLAINT_THEME.statusRejected.bg,
  },
  statusRejectedText: {
    color: COMPLAINT_THEME.statusRejected.color,
  },
  statusText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
  },
  complainantSection: {
    marginBottom: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COMPLAINT_THEME.skeletonDivider,
  },
  anonymousBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COMPLAINT_THEME.anonymousBannerBg,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.anonymousBannerBorder,
  },
  anonymousIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COMPLAINT_THEME.anonymousBannerBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  anonymousTextCol: {
    flex: 1,
  },
  anonymousBannerTitle: {
    fontFamily,
    fontSize: 12,
    fontWeight: "800",
    color: COMPLAINT_THEME.anonymousBannerTitle,
  },
  anonymousBannerDesc: {
    fontFamily,
    fontSize: 10.5,
    color: COMPLAINT_THEME.anonymousBannerDesc,
    fontWeight: "500",
  },
  userBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COMPLAINT_THEME.surfaceSubtle,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.skeletonDivider,
  },
  userAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COMPLAINT_THEME.skeletonBase,
  },
  userAvatarFallback: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COMPLAINT_THEME.navyDeep,
    alignItems: "center",
    justifyContent: "center",
  },
  userAvatarText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "800",
    color: COMPLAINT_THEME.white,
  },
  userInfoCol: {
    flex: 1,
  },
  userNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  userName: {
    fontFamily,
    fontSize: 13,
    fontWeight: "800",
    color: COMPLAINT_THEME.textPrimary,
    flexShrink: 1,
  },
  roleBadge: {
    backgroundColor: COMPLAINT_THEME.skeletonBase,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  roleBadgeText: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: COMPLAINT_THEME.textPrimary,
    letterSpacing: 0.3,
  },
  userMeta: {
    fontFamily,
    fontSize: 11,
    color: COMPLAINT_THEME.textMuted,
    marginTop: 1,
  },
  title: {
    fontFamily,
    fontSize: 16,
    fontWeight: "800",
    color: COMPLAINT_THEME.textPrimary,
    marginBottom: 6,
    letterSpacing: -0.2,
    lineHeight: 22,
  },
  description: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "400",
    color: COMPLAINT_THEME.textBody,
    lineHeight: 20,
    marginBottom: 8,
  },
  expandedContent: {
    marginTop: 6,
    marginBottom: 8,
    gap: 8,
  },
  adminRemarksBox: {
    backgroundColor: COMPLAINT_THEME.statusAccepted.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.statusAccepted.border,
    gap: 6,
  },
  adminRemarksHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  adminIconCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COMPLAINT_THEME.statusAccepted.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  adminRemarksTitle: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "800",
    color: COMPLAINT_THEME.statusAccepted.text,
    letterSpacing: 0.2,
  },
  adminRemarksText: {
    fontFamily,
    fontSize: 13,
    color: COMPLAINT_THEME.statusAccepted.darkText,
    lineHeight: 18,
    fontWeight: "500",
  },
  acceptedNoticeBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: COMPLAINT_THEME.statusAccepted.surface,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.statusAccepted.border,
  },
  acceptedNoticeText: {
    fontFamily,
    fontSize: 11.5,
    color: COMPLAINT_THEME.statusAccepted.text,
    flex: 1,
    lineHeight: 16,
    fontWeight: "500",
  },
  pendingNoticeBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: COMPLAINT_THEME.statusPending.surface,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.statusPending.border,
  },
  pendingNoticeText: {
    fontFamily,
    fontSize: 11.5,
    color: COMPLAINT_THEME.statusPending.text,
    flex: 1,
    lineHeight: 16,
  },
  noticeIconOffset: {
    marginTop: 2,
  },
  expandToggleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 6,
    alignSelf: "flex-start",
    marginBottom: 8,
  },
  expandToggleText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: COMPLAINT_THEME.accent,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COMPLAINT_THEME.borderSubtle,
    flexWrap: "nowrap",
    gap: 6,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 1,
  },
  idPill: {
    backgroundColor: COMPLAINT_THEME.surfaceMuted,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  idText: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: COMPLAINT_THEME.textMuted,
    letterSpacing: 0.2,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flexShrink: 1,
  },
  timeText: {
    fontFamily,
    fontSize: 10.5,
    color: COMPLAINT_THEME.textMuted,
    fontWeight: "600",
  },
  actionButtonsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 0,
  },
  actionIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COMPLAINT_THEME.surfaceSubtle,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.borderCard,
  },
  deleteBtn: {
    backgroundColor: COMPLAINT_THEME.dangerBg,
    borderColor: COMPLAINT_THEME.dangerBorder,
  },
  adminActionsContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flexShrink: 0,
  },
  adminBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7.5,
    paddingVertical: 4.5,
    borderRadius: 7,
  },
  acceptBtn: {
    backgroundColor: COMPLAINT_THEME.statusAccepted.color,
  },
  resolveBtn: {
    backgroundColor: COMPLAINT_THEME.statusResolved.fill,
  },
  rejectBtn: {
    backgroundColor: COMPLAINT_THEME.statusRejected.accent,
  },
  adminBtnText: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "800",
    color: COMPLAINT_THEME.white,
    letterSpacing: 0.1,
  },
});
