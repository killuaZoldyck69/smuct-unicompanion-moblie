import React from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { ModalKeyboardAvoidingView } from "@/components/ui/modal-keyboard-avoider";
import { normalizeJoinCodeInput } from "@/features/hubs/hub-core-logic";
import { colors } from "@/theme/colors";
import { BENTO_COLORS, fontFamily } from "../constants";

interface JoinHubModalProps {
  visible: boolean;
  joinCode: string;
  joinError: string | null;
  isPending: boolean;
  onChangeJoinCode: (code: string) => void;
  onSubmit: () => void;
  onClose: () => void;
}

/**
 * Bottom-sheet modal for enrolling in a Course Hub via a 6-character join code.
 */
export const JoinHubModal = React.memo(function JoinHubModal({
  visible,
  joinCode,
  joinError,
  isPending,
  onChangeJoinCode,
  onSubmit,
  onClose,
}: JoinHubModalProps) {
  const insets = useSafeAreaInsets();
  useModalStatusBar(visible, "light-content", "dark-content");
  const nativeVisible = useStatusBarSyncedModalVisible(visible);

  return (
    <Modal
      visible={nativeVisible}
      animationType="slide"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={isPending ? undefined : onClose}
    >
      {visible && <ExpoStatusBar style="light" />}
      <ModalKeyboardAvoidingView style={styles.modalOverlay} statusBarTranslucent>
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={isPending ? undefined : onClose}
        />
        <View
          style={[
            styles.bottomSheet,
            { paddingBottom: Math.max(insets.bottom, 24) },
          ]}
          accessibilityViewIsModal={true}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            bounces={false}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.sheetHeader}>
              <View style={styles.headerTextCol}>
                <Text style={styles.sheetTitle} accessibilityRole="header">
                  Join a Course
                </Text>
                <Text style={styles.sheetSubtitle}>
                  Enter the 6-character code given by your teacher or CR
                </Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                style={styles.closeBtn}
                hitSlop={6}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Close join course modal"
              >
                <Feather name="x" size={20} color={BENTO_COLORS.deepNavy} />
              </TouchableOpacity>
            </View>

            {joinError ? (
              <View
                style={styles.inlineModalErrorBanner}
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
              >
                <Feather
                  name="alert-circle"
                  size={15}
                  color={colors.semantic.red.accent}
                />
                <Text style={styles.inlineModalErrorText}>{joinError}</Text>
              </View>
            ) : null}

            <Text style={styles.inputLabel}>Course Join Code</Text>
            <TextInput
              style={styles.inputCode}
              value={joinCode}
              onChangeText={(text) =>
                onChangeJoinCode(normalizeJoinCodeInput(text))
              }
              placeholder="e.g. X7B9Q2"
              placeholderTextColor={colors.slate400}
              maxLength={6}
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={onSubmit}
              accessible={true}
              accessibilityLabel="6-Character Join Code"
            />

            <Pressable
              style={({ pressed }) => [
                styles.submitBlockBtn,
                isPending && styles.submitBlockBtnDisabled,
                pressed && Platform.OS === "ios" && styles.submitBlockBtnPressed,
              ]}
              android_ripple={{ color: colors.whiteAlpha20, borderless: false }}
              onPress={onSubmit}
              disabled={isPending}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Join Course"
              accessibilityState={{
                disabled: isPending,
                busy: isPending,
              }}
            >
              {isPending ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.submitBlockText}>Join Course</Text>
              )}
            </Pressable>
          </ScrollView>
        </View>
      </ModalKeyboardAvoidingView>
    </Modal>
  );
});

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalBackdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.inkAlpha40,
  },
  bottomSheet: {
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
    backgroundColor: colors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderColor: colors.navyAlpha08,
    padding: 24,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 6,
  },
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  headerTextCol: {
    flex: 1,
    paddingRight: 10,
  },
  sheetTitle: {
    fontFamily,
    fontSize: 20,
    fontWeight: "800",
    color: BENTO_COLORS.deepNavy,
  },
  sheetSubtitle: {
    fontFamily,
    fontSize: 13,
    color: BENTO_COLORS.textSecondary,
    marginTop: 3,
    maxWidth: 260,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
  },
  inlineModalErrorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    marginBottom: 14,
    backgroundColor: colors.semantic.red.tint,
    borderWidth: 1,
    borderColor: colors.semantic.red.border,
  },
  inlineModalErrorText: {
    flex: 1,
    fontFamily,
    fontSize: 12.5,
    fontWeight: "600",
    color: colors.semantic.red.darkText,
  },
  inputLabel: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: BENTO_COLORS.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  inputCode: {
    backgroundColor: colors.slate50,
    borderWidth: 1.5,
    borderColor: BENTO_COLORS.borderColor,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: 4,
    fontVariant: ["tabular-nums"],
    includeFontPadding: false,
    color: BENTO_COLORS.deepNavy,
    textAlign: "center",
    marginBottom: 20,
  },
  submitBlockBtn: {
    backgroundColor: BENTO_COLORS.deepNavy,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    shadowColor: BENTO_COLORS.deepNavy,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 3,
  },
  submitBlockBtnDisabled: {
    opacity: 0.7,
  },
  submitBlockBtnPressed: {
    opacity: 0.85,
  },
  submitBlockText: {
    fontFamily,
    fontSize: 15,
    fontWeight: "800",
    color: colors.white,
  },
});
