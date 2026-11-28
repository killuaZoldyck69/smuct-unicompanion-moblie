import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { bulkGradingStyles as styles } from "./styles";

interface BulkQuickActionsMenuProps {
  totalMarks: number;
  ungradedCount: number;
  missingCount: number;
  modifiedCount: number;
  hasUnsavedChanges: boolean;
  isOffline: boolean;
  isConfirmingReset: boolean;
  onFillFullMarks: () => void;
  onFillMissingZero: () => void;
  onResetChanges: () => void;
  onClose: () => void;
}

export function BulkQuickActionsMenu({
  totalMarks,
  ungradedCount,
  missingCount,
  modifiedCount,
  hasUnsavedChanges,
  isOffline,
  isConfirmingReset,
  onFillFullMarks,
  onFillMissingZero,
  onResetChanges,
  onClose,
}: BulkQuickActionsMenuProps) {
  return (
    <View style={styles.quickActionWrap}>
      <View style={styles.quickActionDropdown}>
        <View style={styles.quickActionHeaderRow}>
          <View style={styles.quickActionHeadingRow}>
            <Feather
              name="zap"
              size={12}
              color={colors.semantic.blue.accent}
              importantForAccessibility="no"
            />
            <Text style={styles.quickActionHeading}>Batch Quick Actions</Text>
          </View>
          <TouchableOpacity
            style={styles.quickActionCloseBtn}
            onPress={onClose}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Close batch quick actions"
          >
            <Feather name="x" size={14} color={colors.slate600} />
          </TouchableOpacity>
        </View>

        <View style={styles.quickActionButtonsRow}>
          <TouchableOpacity
            style={[
              styles.quickActionOption,
              ungradedCount > 0
                ? styles.quickActionOptionEmerald
                : styles.quickActionOptionDisabled,
            ]}
            onPress={onFillFullMarks}
            activeOpacity={0.75}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Fill ${ungradedCount} ungraded students with full ${totalMarks} marks`}
          >
            <View style={styles.quickActionOptionLeft}>
              <View
                style={[
                  styles.quickActionIconWrap,
                  styles.quickActionIconEmerald,
                ]}
              >
                <Feather
                  name="award"
                  size={15}
                  color={colors.semantic.emerald.accent}
                />
              </View>
              <View style={styles.quickActionTextCol}>
                <Text style={styles.quickActionOptionText}>
                  Fill Ungraded with Full ({totalMarks})
                </Text>
                <Text style={styles.quickActionOptionSubtext}>
                  Assign full credit to all empty mark fields
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.quickActionCountPill,
                ungradedCount > 0
                  ? styles.quickActionCountPillEmerald
                  : styles.quickActionCountPillNeutral,
              ]}
            >
              <Text
                style={[
                  styles.quickActionCountPillText,
                  ungradedCount > 0 && styles.quickActionCountPillTextEmerald,
                ]}
              >
                {ungradedCount > 0 ? `${ungradedCount} left` : "All graded"}
              </Text>
            </View>
          </TouchableOpacity>

          {!isOffline && (
            <TouchableOpacity
              style={[
                styles.quickActionOption,
                missingCount > 0
                  ? styles.quickActionOptionAmber
                  : styles.quickActionOptionDisabled,
              ]}
              onPress={onFillMissingZero}
              activeOpacity={0.75}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={`Fill ${missingCount} missing submissions with 0 marks`}
            >
              <View style={styles.quickActionOptionLeft}>
                <View
                  style={[
                    styles.quickActionIconWrap,
                    styles.quickActionIconAmber,
                  ]}
                >
                  <Feather
                    name="user-x"
                    size={15}
                    color={colors.semantic.amber.deep}
                  />
                </View>
                <View style={styles.quickActionTextCol}>
                  <Text style={styles.quickActionOptionText}>
                    Fill Missing with 0
                  </Text>
                  <Text style={styles.quickActionOptionSubtext}>
                    Mark unsubmitted work as 0 with note
                  </Text>
                </View>
              </View>
              <View
                style={[
                  styles.quickActionCountPill,
                  missingCount > 0
                    ? styles.quickActionCountPillAmber
                    : styles.quickActionCountPillNeutral,
                ]}
              >
                <Text
                  style={[
                    styles.quickActionCountPillText,
                    missingCount > 0 && styles.quickActionCountPillTextAmber,
                  ]}
                >
                  {missingCount > 0 ? `${missingCount} missing` : "None"}
                </Text>
              </View>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[
              styles.quickActionOption,
              !hasUnsavedChanges && styles.quickActionOptionDisabled,
              isConfirmingReset && styles.quickActionOptionDanger,
            ]}
            onPress={onResetChanges}
            activeOpacity={0.75}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={
              isConfirmingReset
                ? "Confirm resetting all unsaved bulk grade changes"
                : "Reset all unsaved bulk grade changes"
            }
          >
            <View style={styles.quickActionOptionLeft}>
              <View
                style={[
                  styles.quickActionIconWrap,
                  isConfirmingReset
                    ? styles.quickActionIconRose
                    : styles.quickActionIconSlate,
                ]}
              >
                <Feather
                  name="rotate-ccw"
                  size={15}
                  color={
                    isConfirmingReset
                      ? colors.semantic.red.deep
                      : colors.slate600
                  }
                />
              </View>
              <View style={styles.quickActionTextCol}>
                <Text
                  style={[
                    styles.quickActionOptionText,
                    isConfirmingReset && styles.quickActionOptionTextDanger,
                  ]}
                >
                  {isConfirmingReset
                    ? "Tap again to confirm reset"
                    : "Reset All Changes"}
                </Text>
                <Text style={styles.quickActionOptionSubtext}>
                  Revert unsaved marks and feedback edits
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.quickActionCountPill,
                isConfirmingReset
                  ? styles.quickActionCountPillDanger
                  : styles.quickActionCountPillNeutral,
              ]}
            >
              <Text
                style={[
                  styles.quickActionCountPillText,
                  isConfirmingReset && styles.quickActionCountPillTextDanger,
                ]}
              >
                {isConfirmingReset
                  ? "Confirm?"
                  : modifiedCount > 0
                    ? `${modifiedCount} edited`
                    : "Clean"}
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
