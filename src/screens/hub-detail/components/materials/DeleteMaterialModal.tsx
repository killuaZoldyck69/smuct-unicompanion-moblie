import React from "react";
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { toastConfig } from "@/components/ui/toast-config";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import type { MaterialItem } from "./types";

export interface DeleteMaterialModalProps {
  isVisible: boolean;
  item: MaterialItem | null;
  isDeleting?: boolean;
  willDeleteFromDrive?: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
}

export const DeleteMaterialModal: React.FC<DeleteMaterialModalProps> =
  React.memo(
    ({
      isVisible,
      item,
      isDeleting = false,
      willDeleteFromDrive = false,
      onClose,
      onConfirm,
    }) => {
      const insets = useSafeAreaInsets();
      const activeVisible = Boolean(isVisible && item);
      useModalStatusBar(activeVisible, "light-content", "dark-content");
      const nativeVisible = useStatusBarSyncedModalVisible(activeVisible);

      if (!item) return null;

      const attachments = Array.isArray(item.attachments)
        ? item.attachments
        : [];
      const links = Array.isArray(item.links) ? item.links : [];
      const hasStandaloneDriveFile = Boolean(
        item.driveUrl &&
          item.driveUrl !== "https://drive.google.com" &&
          !attachments.some((a) => a.url === item.driveUrl) &&
          !links.some((l) => l.url === item.driveUrl),
      );
      const totalFiles = attachments.length + (hasStandaloneDriveFile ? 1 : 0);
      const linksCount = links.length;

      return (
        <Modal
          visible={nativeVisible}
          animationType="fade"
          transparent={true}
          onRequestClose={() => {
            if (!isDeleting) onClose();
          }}
          statusBarTranslucent={true}
          navigationBarTranslucent={true}
        >
          {nativeVisible ? <ExpoStatusBar style="light" /> : null}
          <View
            style={[
              styles.overlay,
              {
                paddingTop: Math.max(insets.top + 16, 24),
                paddingBottom: Math.max(insets.bottom + 16, 24),
                paddingLeft: Math.max(insets.left + 16, 16),
                paddingRight: Math.max(insets.right + 16, 16),
              },
            ]}
            accessibilityViewIsModal={true}
          >
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={isDeleting ? undefined : onClose}
              accessible={false}
            />

            <View style={styles.modalContent}>
              <View style={styles.container}>
                <View style={styles.haloOuter}>
                  <View style={styles.haloInner}>
                    <Feather
                      name="trash-2"
                      size={24}
                      color={colors.semantic.red.accent}
                      importantForAccessibility="no"
                    />
                  </View>
                </View>

                <View style={styles.pillBadge}>
                  <Text
                    style={styles.pillBadgeText}
                    maxFontSizeMultiplier={1.25}
                  >
                    PERMANENT REMOVAL
                  </Text>
                </View>

                <Text style={styles.titleText}>Delete Material?</Text>

                <View style={styles.contextBox}>
                  <Text style={styles.contextTitle} numberOfLines={2}>
                    {item.title}
                  </Text>

                  <View style={styles.chipsRow}>
                    <View
                      style={[
                        styles.metaChip,
                        item.isStudentNote
                          ? styles.chipStudentNote
                          : styles.chipOfficial,
                      ]}
                    >
                      <Feather
                        name={item.isStudentNote ? "book-open" : "award"}
                        size={11}
                        color={
                          item.isStudentNote
                            ? colors.semantic.amber.deep
                            : colors.semantic.blue.darker
                        }
                        style={{ marginRight: 4 }}
                        importantForAccessibility="no"
                      />
                      <Text
                        style={[
                          styles.metaChipText,
                          {
                            color: item.isStudentNote
                              ? colors.semantic.amber.darkText
                              : colors.semantic.blue.deep,
                          },
                        ]}
                        maxFontSizeMultiplier={1.25}
                      >
                        {item.isStudentNote
                          ? "Student Resource"
                          : "Course Material"}
                      </Text>
                    </View>

                    {item.category ? (
                      <View style={styles.metaChip}>
                        <Feather
                          name="tag"
                          size={11}
                          color={colors.slate500}
                          style={{ marginRight: 4 }}
                          importantForAccessibility="no"
                        />
                        <Text
                          style={styles.metaChipText}
                          maxFontSizeMultiplier={1.25}
                        >
                          {item.category}
                        </Text>
                      </View>
                    ) : null}

                    {totalFiles > 0 && (
                      <View style={styles.metaChip}>
                        <Feather
                          name="paperclip"
                          size={11}
                          color={colors.slate500}
                          style={{ marginRight: 4 }}
                          importantForAccessibility="no"
                        />
                        <Text
                          style={styles.metaChipText}
                          maxFontSizeMultiplier={1.25}
                        >
                          {totalFiles} file{totalFiles > 1 ? "s" : ""}
                        </Text>
                      </View>
                    )}

                    {linksCount > 0 && (
                      <View style={styles.metaChip}>
                        <Feather
                          name="link-2"
                          size={11}
                          color={colors.slate500}
                          style={{ marginRight: 4 }}
                          importantForAccessibility="no"
                        />
                        <Text
                          style={styles.metaChipText}
                          maxFontSizeMultiplier={1.25}
                        >
                          {linksCount} link{linksCount > 1 ? "s" : ""}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>

                <Text style={styles.messageText}>
                  {willDeleteFromDrive
                    ? "This material and its attached files will be permanently deleted from this course hub and your connected Google Drive. Students and enrolled members will no longer have access. This cannot be undone."
                    : "This material and its attached files will be permanently deleted from this course hub. Students and enrolled members will no longer have access. This cannot be undone."}
                </Text>

                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={onClose}
                    disabled={isDeleting}
                    activeOpacity={0.7}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Cancel material deletion"
                  >
                    <Text style={styles.cancelBtnText}>Keep Material</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.confirmBtn,
                      isDeleting && styles.confirmBtnDisabled,
                    ]}
                    onPress={onConfirm}
                    disabled={isDeleting}
                    activeOpacity={0.85}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Confirm permanent deletion"
                  >
                    {isDeleting ? (
                      <ActivityIndicator size="small" color={colors.white} />
                    ) : (
                      <Feather
                        name="trash-2"
                        size={15}
                        color={colors.white}
                        style={{ marginRight: 6 }}
                        importantForAccessibility="no"
                      />
                    )}
                    <Text style={styles.confirmBtnText}>
                      {isDeleting ? "Deleting..." : "Delete"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
          {nativeVisible ? (
            <Toast config={toastConfig} topOffset={Math.max(insets.top + 8, 44)} />
          ) : null}
        </Modal>
      );
    },
  );

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.scrimDark,
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: colors.white,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.inkAlpha08,
    maxWidth: 360,
    width: "100%",
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 28,
    elevation: 6,
    overflow: "hidden",
  },
  container: {
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 20,
    alignItems: "center",
  },
  haloOuter: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.semantic.red.tint,
    borderWidth: 1,
    borderColor: colors.semantic.red.border,
    justifyContent: "center",
    alignItems: "center",
  },
  haloInner: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.semantic.red.softBorder,
    justifyContent: "center",
    alignItems: "center",
  },
  pillBadge: {
    backgroundColor: colors.semantic.red.softBorder,
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 9999,
    marginTop: 12,
    marginBottom: 8,
  },
  pillBadgeText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "800",
    color: colors.semantic.red.darkText,
    letterSpacing: 0.8,
  },
  titleText: {
    fontFamily,
    fontSize: 18.5,
    fontWeight: "800",
    color: colors.navyInk,
    letterSpacing: -0.4,
    marginBottom: 12,
    textAlign: "center",
  },
  contextBox: {
    width: "100%",
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: 15,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
  },
  contextTitle: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: colors.slate800,
    lineHeight: 19,
    marginBottom: 8,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.slate100,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
  },
  chipOfficial: {
    backgroundColor: colors.semantic.blue.tint,
  },
  chipStudentNote: {
    backgroundColor: colors.semantic.amber.soft,
  },
  metaChipText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "600",
    color: colors.slate600,
  },
  messageText: {
    fontFamily,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.slate500,
    textAlign: "center",
    marginBottom: 18,
    paddingHorizontal: 6,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  cancelBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 13,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  cancelBtnText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: colors.slate600,
  },
  confirmBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 13,
    backgroundColor: colors.semantic.red.accent,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.semantic.red.accent,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  confirmBtnDisabled: {
    opacity: 0.65,
  },
  confirmBtnText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: colors.white,
  },
});
