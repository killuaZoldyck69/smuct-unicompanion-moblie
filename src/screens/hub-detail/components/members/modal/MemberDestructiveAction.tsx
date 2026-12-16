import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { BENTO, fontFamily } from "../constants";

interface MemberDestructiveActionProps {
  isSelf: boolean;
  memberName?: string;
  isPending: boolean;
  onConfirm: () => void;
}

export const MemberDestructiveAction = React.memo(
  function MemberDestructiveAction({
    isSelf,
    memberName,
    isPending,
    onConfirm,
  }: MemberDestructiveActionProps) {
    const [confirming, setConfirming] = useState(false);

    useEffect(() => {
      setConfirming(false);
    }, [isSelf, memberName]);

    const displayName = memberName?.trim() || "this member";
    const actionTitle = isSelf
      ? "Leave Course Hub"
      : "Remove from Course Hub";

    if (confirming) {
      return (
        <View style={styles.confirmBox}>
          <Text style={styles.confirmTitle}>
            {isSelf ? "Leave Course Hub?" : `Remove ${displayName}?`}
          </Text>
          <Text style={styles.confirmMessage}>
            {isSelf
              ? "You will lose access to this course hub. You can rejoin later using the 6-character join code."
              : `Removing ${displayName} revokes their access and prevents rejoining with the same join code.`}
          </Text>

          <View style={styles.confirmActions}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => setConfirming(false)}
              disabled={isPending}
              activeOpacity={0.75}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Cancel membership action"
              accessibilityState={{ disabled: isPending }}
            >
              <Text style={styles.cancelBtnText} maxFontSizeMultiplier={1.25}>
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.confirmBtn, isPending && { opacity: 0.7 }]}
              onPress={onConfirm}
              disabled={isPending}
              activeOpacity={0.8}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={
                isSelf ? "Confirm leaving course hub" : `Confirm removing ${displayName}`
              }
              accessibilityState={{ disabled: isPending, busy: isPending }}
            >
              {isPending ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text
                  style={styles.confirmBtnText}
                  maxFontSizeMultiplier={1.25}
                >
                  {isSelf ? "Leave Hub" : "Remove"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.sectionWrap}>
        <TouchableOpacity
          style={styles.button}
          onPress={() => setConfirming(true)}
          disabled={isPending}
          activeOpacity={0.75}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={actionTitle}
          accessibilityState={{ disabled: isPending }}
        >
          <View style={styles.left}>
            <Feather
              name={isSelf ? "log-out" : "user-x"}
              size={16}
              color={BENTO.roseText}
              style={styles.icon}
              importantForAccessibility="no"
            />
            <Text style={styles.title} maxFontSizeMultiplier={1.25}>
              {actionTitle}
            </Text>
          </View>
          <Feather
            name="chevron-right"
            size={16}
            color={BENTO.roseText}
            importantForAccessibility="no"
          />
        </TouchableOpacity>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  sectionWrap: {
    marginTop: 20,
    marginBottom: 4,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: BENTO.roseSoft,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BENTO.roseBorder,
    minHeight: 52,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
  },
  icon: {
    marginRight: 10,
  },
  title: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: BENTO.roseText,
  },
  confirmBox: {
    marginTop: 20,
    marginBottom: 4,
    backgroundColor: BENTO.roseSoft,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BENTO.roseBorder,
    padding: 14,
  },
  confirmTitle: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "800",
    color: colors.semantic.red.darkText,
    marginBottom: 4,
  },
  confirmMessage: {
    fontFamily,
    fontSize: 12,
    lineHeight: 17,
    color: BENTO.slate,
    marginBottom: 12,
  },
  confirmActions: {
    flexDirection: "row",
    gap: 8,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 48,
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BENTO.border,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "700",
    color: BENTO.navy,
  },
  confirmBtn: {
    flex: 1,
    minHeight: 48,
    backgroundColor: colors.semantic.rose.deep,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmBtnText: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "700",
    color: colors.white,
  },
});
