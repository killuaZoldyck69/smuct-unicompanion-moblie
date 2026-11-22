import React from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { ClassNoticeSummary, fontFamily } from "../constants";

interface ClassNoticeClearConfirmProps {
  visible: boolean;
  activeNotice?: ClassNoticeSummary | null;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ClassNoticeClearConfirm({
  visible,
  activeNotice,
  isDeleting,
  onCancel,
  onConfirm,
}: ClassNoticeClearConfirmProps) {
  if (!visible) return null;

  return (
    <View style={styles.confirmOverlay}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={() => !isDeleting && onCancel()}
        accessible={false}
      />

      <View style={styles.confirmCard}>
        <View style={styles.confirmIconHalo}>
          <View style={styles.confirmIconCircle}>
            <Feather
              name="trash-2"
              size={24}
              color={colors.semantic.red.accent}
            />
          </View>
        </View>

        <Text style={styles.confirmTitle}>Clear Class Notice?</Text>
        <Text style={styles.confirmMessage}>
          Are you sure you want to remove this notice? The routine will
          immediately restore its standard scheduled time and room for all
          students.
        </Text>

        {activeNotice && (
          <View style={styles.confirmNoticePreview}>
            <Feather
              name="info"
              size={14}
              color={colors.semantic.amber.deep}
              style={styles.previewIcon}
            />
            <View style={styles.previewTextCol}>
              <Text style={styles.confirmNoticePreviewTitle}>
                ACTIVE: {activeNotice.type.replace(/_/g, " ")}
              </Text>
              {activeNotice.message ? (
                <Text
                  style={styles.confirmNoticePreviewMsg}
                  numberOfLines={2}
                >
                  "{activeNotice.message}"
                </Text>
              ) : null}
            </View>
          </View>
        )}

        <View style={styles.confirmActionsRow}>
          <Pressable
            style={styles.confirmCancelBtn}
            onPress={onCancel}
            disabled={isDeleting}
            android_ripple={{ color: colors.slate200 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Cancel clearing notice"
            accessibilityState={{ disabled: isDeleting }}
          >
            <Text style={styles.confirmCancelBtnText}>Cancel</Text>
          </Pressable>

          <Pressable
            style={styles.confirmDeleteBtn}
            onPress={onConfirm}
            disabled={isDeleting}
            android_ripple={{ color: colors.whiteAlpha20 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Confirm remove notice"
            accessibilityState={{ disabled: isDeleting, busy: isDeleting }}
          >
            {isDeleting ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <>
                <Feather
                  name="trash-2"
                  size={15}
                  color={colors.white}
                  style={styles.deleteBtnIcon}
                />
                <Text style={styles.confirmDeleteBtnText}>Remove Notice</Text>
              </>
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  confirmOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.scrimDark,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    zIndex: 100,
    elevation: 20,
  },
  confirmCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: colors.white,
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 20,
    alignItems: "center",
    ...Platform.select({
      ios: {
        shadowColor: colors.black,
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.25,
        shadowRadius: 24,
      },
      android: {
        elevation: 24,
      },
    }),
  },
  confirmIconHalo: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.semantic.red.tint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.semantic.red.softBorder,
  },
  confirmIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.semantic.red.softBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmTitle: {
    fontFamily,
    fontSize: 19,
    fontWeight: "800",
    color: colors.navyInk,
    textAlign: "center",
    marginBottom: 8,
    letterSpacing: -0.3,
    includeFontPadding: false,
  },
  confirmMessage: {
    fontFamily,
    fontSize: 13,
    color: colors.slate500,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 16,
    paddingHorizontal: 6,
  },
  confirmNoticePreview: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: colors.semantic.amber.tint,
    borderWidth: 1,
    borderColor: colors.semantic.amber.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    width: "100%",
    marginBottom: 18,
  },
  previewIcon: {
    marginRight: 8,
    marginTop: 1,
  },
  previewTextCol: {
    flex: 1,
  },
  confirmNoticePreviewTitle: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "800",
    color: colors.semantic.amber.deep,
    includeFontPadding: false,
  },
  confirmNoticePreviewMsg: {
    fontFamily,
    fontSize: 11,
    color: colors.semantic.amber.darkest,
    marginTop: 2,
    fontStyle: "italic",
  },
  confirmActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    width: "100%",
  },
  confirmCancelBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  confirmCancelBtnText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: colors.slate600,
    includeFontPadding: false,
  },
  confirmDeleteBtn: {
    flex: 1.2,
    minHeight: 48,
    flexDirection: "row",
    borderRadius: 12,
    backgroundColor: colors.semantic.red.accent,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowColor: colors.semantic.red.accent,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  deleteBtnIcon: {
    marginRight: 6,
  },
  confirmDeleteBtnText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: colors.white,
    includeFontPadding: false,
  },
});
