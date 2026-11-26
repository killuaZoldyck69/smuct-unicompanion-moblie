import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { CGPA_THEME, fontFamily, titleFontFamily } from "../constants";

interface CgpaConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "primary" | "destructive";
  onConfirm: () => void;
  onCancel: () => void;
}

export const CgpaConfirmModal = React.memo(function CgpaConfirmModal({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = "Cancel",
  tone = "primary",
  onConfirm,
  onCancel,
}: CgpaConfirmModalProps) {
  const insets = useSafeAreaInsets();
  const isDestructive = tone === "destructive";

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      onRequestClose={onCancel}
    >
      <View
        style={[
          styles.overlay,
          {
            paddingTop: Math.max(insets.top + 16, 24),
            paddingBottom: Math.max(insets.bottom + 16, 24),
            paddingLeft: Math.max(insets.left + 20, 20),
            paddingRight: Math.max(insets.right + 20, 20),
          },
        ]}
        accessibilityViewIsModal={true}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onCancel}
          accessible={false}
        />

        <View style={styles.card}>
          <View style={styles.headerRow}>
            <View
              style={[
                styles.iconBadge,
                isDestructive ? styles.iconBadgeDanger : styles.iconBadgePrimary,
              ]}
            >
              <Feather
                name={isDestructive ? "trash-2" : "refresh-cw"}
                size={20}
                color={
                  isDestructive
                    ? CGPA_THEME.redDeep
                    : CGPA_THEME.primaryBlueDark
                }
              />
            </View>
            <Text
              maxFontSizeMultiplier={1.25}
              style={styles.title}
              accessibilityRole="header"
            >
              {title}
            </Text>
          </View>

          <Text maxFontSizeMultiplier={1.25} style={styles.message}>
            {message}
          </Text>

          <View style={styles.actionsRow}>
            <Pressable
              onPress={onCancel}
              android_ripple={{ color: CGPA_THEME.ripple, borderless: false }}
              style={({ pressed }) => [
                styles.cancelBtn,
                pressed && styles.btnPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={cancelLabel}
            >
              <Text
                maxFontSizeMultiplier={1.25}
                numberOfLines={1}
                style={styles.cancelBtnText}
              >
                {cancelLabel}
              </Text>
            </Pressable>

            <Pressable
              onPress={onConfirm}
              android_ripple={{ color: CGPA_THEME.ripple, borderless: false }}
              style={({ pressed }) => [
                styles.confirmBtn,
                isDestructive
                  ? styles.confirmBtnDanger
                  : styles.confirmBtnPrimary,
                pressed && styles.btnPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
            >
              <Text
                maxFontSizeMultiplier={1.25}
                numberOfLines={1}
                style={styles.confirmBtnText}
              >
                {confirmLabel}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: CGPA_THEME.scrim,
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: CGPA_THEME.white,
    borderRadius: CGPA_THEME.cardRadius,
    padding: 20,
    borderWidth: 1,
    borderColor: CGPA_THEME.borderColor,
    ...CGPA_THEME.shadow,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    gap: 12,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBadgePrimary: {
    backgroundColor: CGPA_THEME.primaryBlueTint,
  },
  iconBadgeDanger: {
    backgroundColor: CGPA_THEME.redTint,
  },
  title: {
    flex: 1,
    fontFamily: titleFontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: CGPA_THEME.deepNavy,
    lineHeight: 24,
  },
  message: {
    fontFamily,
    fontSize: 13.5,
    lineHeight: 20,
    color: CGPA_THEME.subtleText,
    marginBottom: 18,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: CGPA_THEME.surfaceMuted,
    borderWidth: 1,
    borderColor: CGPA_THEME.borderColor,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    paddingHorizontal: 12,
  },
  cancelBtnText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: CGPA_THEME.deepNavy,
    includeFontPadding: false,
  },
  confirmBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    paddingHorizontal: 12,
  },
  confirmBtnPrimary: {
    backgroundColor: CGPA_THEME.primaryBlue,
  },
  confirmBtnDanger: {
    backgroundColor: CGPA_THEME.redAccent,
  },
  confirmBtnText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: CGPA_THEME.white,
    includeFontPadding: false,
  },
  btnPressed: {
    opacity: 0.86,
  },
});
