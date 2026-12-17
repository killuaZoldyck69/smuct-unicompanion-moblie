import React, { useMemo, useState, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  useWindowDimensions,
} from "react-native";
import { Image } from "expo-image";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { colors } from "@/theme/colors";
import { AssessmentData, AssessmentSubmission } from "./types";
import {
  getAssessmentTypeConfig,
  getSubmissionTypeInfo,
  getRemainingDaysInfo,
  formatDueDate,
} from "./utils";
import { classworkCardStyles as styles } from "./classwork-card.styles";

interface ClassworkCardProps {
  item: AssessmentData;
  canManage: boolean;
  onPress: (item: AssessmentData) => void;
  onOptionsPress?: (item: AssessmentData) => void;
  onEdit?: (item: AssessmentData) => void;
  onDelete?: (item: AssessmentData) => void;
  currentUserId?: string;
  isTeacher?: boolean;
}

export const ClassworkCard: React.FC<ClassworkCardProps> = React.memo(
  ({
    item,
    canManage,
    onPress,
    onOptionsPress,
    onEdit,
    onDelete,
    currentUserId,
    isTeacher,
  }) => {
    const { width: windowWidth, height: windowHeight } = useWindowDimensions();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    useModalStatusBar(isMenuOpen, "light-content", "dark-content");
    const nativeMenuVisible = useStatusBarSyncedModalVisible(
      canManage && isMenuOpen,
    );
    const [menuCoords, setMenuCoords] = useState<{ top: number; right: number }>({
      top: 0,
      right: 16,
    });
    const moreBtnRef = useRef<View>(null);

    const handleOpenMenu = () => {
      if (moreBtnRef.current) {
        moreBtnRef.current.measureInWindow((x, y, width, height) => {
          const menuHeight = 110;

          if (typeof y === "number" && !isNaN(y) && y > 0) {
            let top = y + height + 6;
            const right = Math.max(16, windowWidth - (x + width));
            if (top + menuHeight > windowHeight - 20) {
              top = Math.max(20, y - menuHeight - 6);
            }
            setMenuCoords({ top, right });
          } else {
            setMenuCoords({ top: 100, right: 16 });
          }
          setIsMenuOpen(true);
        });
      } else {
        setMenuCoords({ top: 100, right: 16 });
        setIsMenuOpen(true);
      }
    };

    const handleEdit = () => {
      setIsMenuOpen(false);
      if (onEdit) {
        onEdit(item);
      } else if (onOptionsPress) {
        onOptionsPress(item);
      }
    };

    const handleDelete = () => {
      setIsMenuOpen(false);
      onDelete?.(item);
    };

    const typeConfig = getAssessmentTypeConfig(item.type);
    const submissionTypeInfo = getSubmissionTypeInfo(item.submissionType);
    const remainingDaysInfo = getRemainingDaysInfo(item.deadline);

    const mySub = useMemo(() => {
      if (item.mySubmission) return item.mySubmission;
      if (
        !currentUserId ||
        !item.submissions ||
        !Array.isArray(item.submissions)
      ) {
        return undefined;
      }
      return item.submissions.find(
        (s: AssessmentSubmission) =>
          s.studentId === currentUserId ||
          s.student?.id === currentUserId ||
          s.student?.userId === currentUserId,
      );
    }, [item.mySubmission, item.submissions, currentUserId]);

    const isUnsubmitted = mySub?.status === "UNSUBMITTED";
    const isSubmitted = Boolean(mySub && !isUnsubmitted);
    const isGraded = mySub?.marks !== null && mySub?.marks !== undefined;

    const submittedCount = useMemo(() => {
      if (item.submissionStats?.total !== undefined) {
        return item.submissionStats.total;
      }
      return Array.isArray(item.submissions)
        ? item.submissions.filter(
            (s: AssessmentSubmission) => s.status !== "UNSUBMITTED",
          ).length
        : 0;
    }, [item.submissionStats, item.submissions]);

    const gradedCount = useMemo(() => {
      if (item.submissionStats?.graded !== undefined) {
        return item.submissionStats.graded;
      }
      if (Array.isArray(item.submissions)) {
        return item.submissions.filter(
          (s: AssessmentSubmission) =>
            s.status !== "UNSUBMITTED" &&
            s.marks !== null &&
            s.marks !== undefined,
        ).length;
      }
      return 0;
    }, [item.submissionStats, item.submissions]);

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.85}
        onPress={() => onPress(item)}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={`${typeConfig.label}: ${item.title}, due ${formatDueDate(item.deadline)}${isGraded ? `, graded ${mySub?.marks} of ${item.totalMarks}` : isSubmitted ? ", submitted" : ""}`}
      >
        <View style={styles.cardContentRow}>
          <View
            style={[
              styles.typeIconContainer,
              {
                backgroundColor: typeConfig.iconBg,
                borderColor: typeConfig.iconBorder,
              },
            ]}
          >
            {typeConfig.assetIcon ? (
              <Image
                source={typeConfig.assetIcon}
                style={{ width: 24, height: 24 }}
                contentFit="contain"
              />
            ) : (
              <Feather
                name={typeConfig.icon}
                size={20}
                color={typeConfig.iconColor}
              />
            )}
          </View>

          <View style={styles.cardDetailsCol}>
            <View style={styles.cardTopRow}>
              <View style={styles.badgesCluster}>
                <View
                  style={[
                    styles.typeBadgePill,
                    { backgroundColor: typeConfig.badgeBg },
                  ]}
                >
                  <Text
                    style={[
                      styles.typeBadgeText,
                      { color: typeConfig.badgeText },
                    ]}
                    maxFontSizeMultiplier={1.2}
                  >
                    {typeConfig.label}
                  </Text>
                </View>

                <View
                  style={[
                    styles.submissionTypeBadge,
                    submissionTypeInfo.isHand
                      ? styles.submissionTypeBadgeHand
                      : styles.submissionTypeBadgeOnline,
                  ]}
                >
                  <Feather
                    name={submissionTypeInfo.icon}
                    size={10}
                    color={
                      submissionTypeInfo.isHand
                        ? colors.semantic.amber.deep
                        : colors.semantic.sky.deep
                    }
                    style={{ marginRight: 4 }}
                  />
                  <Text
                    style={[
                      styles.submissionTypeText,
                      {
                        color: submissionTypeInfo.isHand
                          ? colors.semantic.amber.deep
                          : colors.semantic.sky.deep,
                      },
                    ]}
                    maxFontSizeMultiplier={1.2}
                  >
                    {submissionTypeInfo.label}
                  </Text>
                </View>

                <View
                  style={[
                    styles.policyBadge,
                    item.allowLateSubmission
                      ? styles.policyBadgeLate
                      : styles.policyBadgeStrict,
                  ]}
                >
                  <Feather
                    name={item.allowLateSubmission ? "clock" : "lock"}
                    size={9.5}
                    color={
                      item.allowLateSubmission
                        ? colors.semantic.teal.deep
                        : colors.slate500
                    }
                    style={{ marginRight: 3 }}
                  />
                  <Text
                    style={[
                      styles.policyBadgeText,
                      item.allowLateSubmission
                        ? styles.policyBadgeTextLate
                        : styles.policyBadgeTextStrict,
                    ]}
                    maxFontSizeMultiplier={1.2}
                  >
                    {item.allowLateSubmission ? "Late OK" : "Strict"}
                  </Text>
                </View>
              </View>

              {canManage && (
                <View collapsable={false} ref={moreBtnRef}>
                  <TouchableOpacity
                    onPress={(e) => {
                      e.stopPropagation?.();
                      handleOpenMenu();
                    }}
                    style={styles.moreBtn}
                    activeOpacity={0.6}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Classwork options"
                  >
                    <Feather
                      name="more-vertical"
                      size={18}
                      color={colors.slate500}
                    />
                  </TouchableOpacity>
                </View>
              )}
            </View>

            <View style={styles.titleRow}>
              <Text style={styles.classworkTitle} numberOfLines={2}>
                {item.title}
              </Text>
              {isSubmitted && (
                <View
                  style={[
                    styles.statusBadge,
                    mySub?.isLate
                      ? styles.statusBadgeLate
                      : styles.statusBadgeSubmitted,
                  ]}
                >
                  <Feather
                    name={mySub?.isLate ? "clock" : "check"}
                    size={10}
                    color={
                      mySub?.isLate
                        ? colors.semantic.amber.accent
                        : colors.semantic.emerald.accent
                    }
                    style={{ marginRight: 3.5 }}
                  />
                  <Text
                    style={[
                      styles.statusBadgeText,
                      mySub?.isLate
                        ? styles.statusBadgeLateText
                        : styles.statusBadgeSubmittedText,
                    ]}
                  >
                    {mySub?.isLate ? "Submitted (Late)" : "Submitted"}
                  </Text>
                </View>
              )}
              {isUnsubmitted && !isGraded && (
                <View style={[styles.statusBadge, styles.statusBadgeLate]}>
                  <Feather
                    name="edit-3"
                    size={10}
                    color={colors.semantic.amber.darkText}
                    style={{ marginRight: 3.5 }}
                  />
                  <Text
                    style={[styles.statusBadgeText, styles.statusBadgeLateText]}
                  >
                    Draft
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.dueRow}>
              <Text style={styles.dueText}>
                Due: {formatDueDate(item.deadline)}
              </Text>
              {remainingDaysInfo &&
                !isSubmitted &&
                !(remainingDaysInfo.isOverdue && item.allowLateSubmission) && (
                  <View
                    style={[
                      styles.remainingBadge,
                      remainingDaysInfo.isOverdue
                        ? styles.remainingBadgeOverdue
                        : remainingDaysInfo.isUrgent
                          ? styles.remainingBadgeUrgent
                          : styles.remainingBadgeNormal,
                    ]}
                  >
                    <Feather
                      name={
                        remainingDaysInfo.isOverdue
                          ? "lock"
                          : remainingDaysInfo.isUrgent
                            ? "alert-circle"
                            : "clock"
                      }
                      size={10}
                      color={
                        remainingDaysInfo.isOverdue
                          ? colors.semantic.red.accent
                          : remainingDaysInfo.isUrgent
                            ? colors.semantic.amber.deep
                            : colors.slate600
                      }
                      style={{ marginRight: 3 }}
                    />
                    <Text
                      style={[
                        styles.remainingBadgeText,
                        remainingDaysInfo.isOverdue
                          ? styles.remainingBadgeTextOverdue
                          : remainingDaysInfo.isUrgent
                            ? styles.remainingBadgeTextUrgent
                            : styles.remainingBadgeTextNormal,
                      ]}
                    >
                      {remainingDaysInfo.isOverdue
                        ? "Closed"
                        : remainingDaysInfo.text}
                    </Text>
                  </View>
                )}
            </View>

            <View style={styles.marksRow}>
              <Text style={styles.maxMarksText} maxFontSizeMultiplier={1.2}>
                Max Marks: {item.totalMarks}
              </Text>
              {!isTeacher && isGraded && (
                <View style={styles.statusBadgeGraded}>
                  <Feather
                    name="award"
                    size={10}
                    color={colors.semantic.violet.darkText}
                    style={{ marginRight: 3.5 }}
                  />
                  <Text
                    style={styles.statusBadgeGradedText}
                    maxFontSizeMultiplier={1.2}
                  >
                    Graded • {mySub?.marks}/{item.totalMarks}
                  </Text>
                </View>
              )}

              {isTeacher && (
                <>
                  <View style={styles.teacherSubmittedBadge}>
                    <Feather
                      name="users"
                      size={10}
                      color={colors.semantic.sky.deep}
                      style={{ marginRight: 3.5 }}
                    />
                    <Text
                      style={styles.teacherSubmittedBadgeText}
                      maxFontSizeMultiplier={1.2}
                    >
                      {submittedCount} submitted
                    </Text>
                  </View>

                  <View style={styles.teacherGradedBadge}>
                    <Feather
                      name="award"
                      size={10}
                      color={colors.semantic.emerald.darkText}
                      style={{ marginRight: 3.5 }}
                    />
                    <Text
                      style={styles.teacherGradedBadgeText}
                      maxFontSizeMultiplier={1.2}
                    >
                      {gradedCount} graded
                    </Text>
                  </View>
                </>
              )}
            </View>
          </View>
        </View>

        {canManage && isMenuOpen && (
          <Modal
            visible={nativeMenuVisible}
            transparent={true}
            animationType="fade"
            onRequestClose={() => setIsMenuOpen(false)}
            statusBarTranslucent={true}
            navigationBarTranslucent={true}
          >
            {isMenuOpen && <ExpoStatusBar style="light" />}
            <TouchableOpacity
              style={styles.menuBackdrop}
              activeOpacity={1}
              onPress={() => setIsMenuOpen(false)}
              accessible={false}
            >
              <View
                style={[
                  styles.dropdownMenu,
                  {
                    top: menuCoords.top,
                    right: menuCoords.right,
                  },
                ]}
                accessibilityViewIsModal={true}
                onStartShouldSetResponder={() => true}
              >
                <TouchableOpacity
                  style={styles.dropdownItem}
                  activeOpacity={0.7}
                  onPress={handleEdit}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Edit classwork"
                >
                  <View
                    style={[styles.dropdownIconBox, styles.dropdownIconBoxEdit]}
                  >
                    <Feather
                      name="edit-2"
                      size={14}
                      color={colors.semantic.blue.accent}
                    />
                  </View>
                  <Text style={styles.dropdownItemText}>Edit Classwork</Text>
                </TouchableOpacity>

                <View style={styles.dropdownDivider} />

                <TouchableOpacity
                  style={styles.dropdownItem}
                  activeOpacity={0.7}
                  onPress={handleDelete}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Delete classwork"
                >
                  <View
                    style={[styles.dropdownIconBox, styles.dropdownIconBoxDelete]}
                  >
                    <Feather
                      name="trash-2"
                      size={14}
                      color={colors.semantic.rose.solid}
                    />
                  </View>
                  <Text
                    style={[styles.dropdownItemText, styles.dropdownItemTextDelete]}
                  >
                    Delete Classwork
                  </Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </Modal>
        )}
      </TouchableOpacity>
    );
  },
);

ClassworkCard.displayName = "ClassworkCard";
