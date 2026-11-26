import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Linking,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";
import { normalizeSafeMeetUrl } from "@/screens/schedule/schedule-logic";
import { useModalStatusBar } from "@/hooks/use-modal-status-bar";
import { ModalKeyboardAvoidingView } from "@/components/ui/modal-keyboard-avoider";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";

const BENTO = {
  canvas: colors.slate50,
  card: colors.white,
  navy: colors.navyInk,
  slate: colors.slate500,
  slateLight: colors.slate400,
  border: colors.inkAlpha08,
  mintSoft: colors.semantic.emerald.softTint,
  mintBorder: colors.semantic.emerald.mintBorder,
  mintText: colors.semantic.emerald.darker,
  blueSoft: colors.semantic.blue.tint,
  blueBorder: colors.semantic.blue.border,
  blueText: colors.semantic.blue.darker,
  roseSoft: colors.semantic.rose.tint,
  roseBorder: colors.semantic.rose.border,
  roseText: colors.semantic.rose.solid,
};

interface Props {
  isVisible: boolean;
  onClose: () => void;
  currentMeetUrl?: string | null;
  courseName?: string;
  isClassLive?: boolean;
  isArchived?: boolean;
  onSave: (meetUrl: string | null) => Promise<void> | void;
  onToggleLive?: (isLive: boolean, meetUrl?: string) => Promise<void> | void;
  isPending?: boolean;
  isTogglePending?: boolean;
}

export default function EditClassLinkModal({
  isVisible,
  onClose,
  currentMeetUrl,
  courseName,
  isClassLive = false,
  isArchived = false,
  onSave,
  onToggleLive,
  isPending = false,
  isTogglePending = false,
}: Props) {
  const insets = useSafeAreaInsets();
  useModalStatusBar(isVisible, "light-content", "dark-content");
  const [url, setUrl] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);
  const busy = isPending || isTogglePending;

  useEffect(() => {
    if (isVisible) {
      setUrl(currentMeetUrl || "");
      setLinkError(null);
    }
  }, [isVisible, currentMeetUrl]);

  const handlePaste = async () => {
    try {
      const text = await Clipboard.getStringAsync();
      if (text) {
        setUrl(text.trim());
        setLinkError(null);
        Toast.show({ type: "info", text1: "Pasted from clipboard" });
      }
    } catch {
      Toast.show({ type: "error", text1: "Could not paste from clipboard" });
    }
  };

  const handleClear = () => {
    setUrl("");
    setLinkError(null);
  };

  const handleTestLink = () => {
    const trimmed = url.trim();
    if (!trimmed) return;
    const safeUrl = normalizeSafeMeetUrl(trimmed);
    if (!safeUrl) {
      setLinkError("Please enter a valid http:// or https:// meeting URL.");
      return;
    }

    Linking.openURL(safeUrl).catch(() => {
      Toast.show({
        type: "error",
        text1: "Invalid URL",
        text2: "Unable to open the link. Please verify the URL.",
      });
    });
  };

  const handleSave = () => {
    if (busy) return;
    const trimmed = url.trim();
    if (!trimmed) {
      setLinkError(null);
      onSave(null);
      return;
    }

    const safeUrl = normalizeSafeMeetUrl(trimmed);
    if (!safeUrl) {
      setLinkError("Please enter a valid http:// or https:// meeting URL.");
      return;
    }

    setLinkError(null);
    onSave(safeUrl);
  };

  const handleToggleLiveStatus = () => {
    if (!onToggleLive || busy) return;
    const nextLive = !isClassLive;
    const trimmed = url.trim();
    if (trimmed) {
      const safeUrl = normalizeSafeMeetUrl(trimmed);
      if (!safeUrl) {
        setLinkError("Please enter a valid http:// or https:// meeting URL.");
        return;
      }
      setLinkError(null);
      onToggleLive(nextLive, safeUrl);
      return;
    }
    setLinkError(null);
    onToggleLive(nextLive);
  };

  return (
    <Modal
      visible={isVisible}
      animationType="fade"
      transparent
      onRequestClose={busy ? undefined : onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      {isVisible && <ExpoStatusBar style="light" />}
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
          onPress={busy ? undefined : onClose}
          accessible={false}
        />
        <ModalKeyboardAvoidingView
          style={styles.keyboardWrap}
          statusBarTranslucent
        >
          <View style={styles.modalContent}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <View style={styles.headerLeftCol}>
                <Text style={styles.headerSubtitle}>ONLINE CLASSROOM</Text>
                <Text style={styles.headerTitle}>Edit Class Link</Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                disabled={busy}
                style={styles.closeBtn}
                activeOpacity={0.7}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Close modal"
              >
                <Feather name="x" size={18} color={BENTO.slate} />
              </TouchableOpacity>
            </View>

            {/* Modal Body */}
            <View style={styles.body}>
              {/* Info Banner */}
              <View style={styles.infoBanner}>
                <View style={styles.infoIconBox}>
                  <Feather name="video" size={18} color={BENTO.mintText} />
                </View>
                <View style={styles.infoTextBox}>
                  <Text style={styles.infoTitle}>
                    {courseName || "Course"} Lecture Room
                  </Text>
                  <Text style={styles.infoDesc}>
                    Students will be able to 1-tap join Google Meet, Zoom, or Teams
                    from the course header.
                  </Text>
                </View>
              </View>

              {onToggleLive && !isArchived ? (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    backgroundColor: isClassLive
                      ? colors.semantic.emerald.softTint
                      : colors.slate50,
                    borderWidth: 1,
                    borderColor: isClassLive
                      ? colors.semantic.emerald.mintBorder
                      : BENTO.border,
                    borderRadius: 14,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    marginBottom: 14,
                    gap: 10,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontFamily,
                        fontSize: 12.5,
                        fontWeight: "800",
                        color: BENTO.navy,
                      }}
                    >
                      {isClassLive ? "Live Class Active" : "Live Class Offline"}
                    </Text>
                    <Text
                      style={{
                        fontFamily,
                        fontSize: 11,
                        color: BENTO.slate,
                        marginTop: 1,
                      }}
                    >
                      {isClassLive
                        ? "Students see the live join indicator."
                        : "Start live class to alert students."}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={handleToggleLiveStatus}
                    disabled={busy}
                    activeOpacity={0.8}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 5,
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 10,
                      backgroundColor: isClassLive
                        ? colors.semantic.red.accent
                        : colors.semantic.emerald.accent,
                      opacity: busy ? 0.7 : 1,
                    }}
                  >
                    {isTogglePending ? (
                      <ActivityIndicator size="small" color={colors.white} />
                    ) : (
                      <>
                        <Feather
                          name={isClassLive ? "square" : "radio"}
                          size={13}
                          color={colors.white}
                        />
                        <Text
                          style={{
                            fontFamily,
                            fontSize: 11.5,
                            fontWeight: "800",
                            color: colors.white,
                          }}
                        >
                          {isClassLive ? "End Live" : "Go Live"}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              ) : null}

              {linkError ? (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    paddingHorizontal: 10,
                    paddingVertical: 8,
                    borderRadius: 10,
                    marginBottom: 12,
                    backgroundColor: colors.semantic.red.tint,
                    borderWidth: 1,
                    borderColor: colors.semantic.red.border,
                  }}
                >
                  <Feather
                    name="alert-circle"
                    size={14}
                    color={colors.semantic.red.accent}
                  />
                  <Text
                    style={{
                      flex: 1,
                      fontFamily,
                      fontSize: 11.5,
                      fontWeight: "600",
                      color: colors.semantic.red.darkText,
                    }}
                  >
                    {linkError}
                  </Text>
                </View>
              ) : null}

              {/* URL Input */}
              <View style={styles.inputSection}>
                <Text style={styles.inputLabel}>MEETING / CLASSROOM URL</Text>
                <View style={styles.inputContainer}>
                  <Feather
                    name="link"
                    size={16}
                    color={BENTO.slate}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.textInput}
                    value={url}
                    onChangeText={(text) => {
                      setLinkError(null);
                      setUrl(text);
                    }}
                    placeholder="https://meet.google.com/abc-defg-hij"
                    placeholderTextColor={BENTO.slateLight}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="url"
                    editable={!busy}
                    accessible={true}
                    accessibilityLabel="Online class link input"
                  />
                  {url.length > 0 ? (
                    <TouchableOpacity
                      onPress={handleClear}
                      style={styles.inputActionBtn}
                      activeOpacity={0.7}
                    >
                      <Feather name="x-circle" size={16} color={BENTO.slate} />
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      onPress={handlePaste}
                      style={styles.pasteBadge}
                      activeOpacity={0.7}
                    >
                      <Feather name="clipboard" size={11} color={BENTO.blueText} />
                      <Text style={styles.pasteText}>Paste</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {/* Quick Action Helpers */}
              {url.trim().length > 0 && (
                <View style={styles.helpersRow}>
                  <TouchableOpacity
                    style={styles.helperBtn}
                    onPress={handleTestLink}
                    activeOpacity={0.7}
                  >
                    <Feather name="external-link" size={12} color={BENTO.blueText} />
                    <Text style={styles.helperText}>Test Link</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.helperBtn}
                    onPress={handleClear}
                    activeOpacity={0.7}
                  >
                    <Feather name="trash-2" size={12} color={BENTO.roseText} />
                    <Text style={[styles.helperText, { color: BENTO.roseText }]}>
                      Clear Link
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Action Buttons */}
              <View style={styles.actionsRow}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={onClose}
                  disabled={busy}
                  activeOpacity={0.75}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.saveBtn,
                    busy && { opacity: 0.7 },
                  ]}
                  onPress={handleSave}
                  disabled={busy}
                  activeOpacity={0.85}
                >
                  {isPending ? (
                    <ActivityIndicator size="small" color={colors.white} />
                  ) : (
                    <>
                      <Feather
                        name="check"
                        size={15}
                        color={colors.white}
                        style={{ marginRight: 6 }}
                      />
                      <Text style={styles.saveBtnText}>Save Link</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </ModalKeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    justifyContent: "center",
    alignItems: "center",
  },
  keyboardWrap: {
    width: "100%",
    maxWidth: 420,
  },
  modalContent: {
    backgroundColor: BENTO.card,
    borderRadius: 24,
    width: "100%",
    overflow: "hidden",
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: BENTO.border,
  },
  headerLeftCol: {
    flex: 1,
  },
  headerSubtitle: {
    fontFamily,
    fontSize: 10,
    fontWeight: "800",
    color: BENTO.slate,
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  headerTitle: {
    fontFamily,
    fontSize: 17,
    fontWeight: "800",
    color: BENTO.navy,
    letterSpacing: -0.2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: BENTO.canvas,
    borderWidth: 1,
    borderColor: BENTO.border,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    padding: 20,
  },
  infoBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO.mintSoft,
    borderWidth: 1,
    borderColor: BENTO.mintBorder,
    borderRadius: 16,
    padding: 12,
    marginBottom: 18,
    gap: 12,
  },
  infoIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  infoTextBox: {
    flex: 1,
  },
  infoTitle: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: BENTO.navy,
    marginBottom: 2,
  },
  infoDesc: {
    fontFamily,
    fontSize: 11,
    color: BENTO.slate,
    lineHeight: 16,
  },
  inputSection: {
    marginBottom: 12,
  },
  inputLabel: {
    fontFamily,
    fontSize: 10,
    fontWeight: "800",
    color: BENTO.slate,
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO.canvas,
    borderWidth: 1,
    borderColor: BENTO.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 48,
  },
  inputIcon: {
    marginRight: 8,
  },
  textInput: {
    flex: 1,
    fontFamily,
    fontSize: 13,
    color: BENTO.navy,
    paddingVertical: 0,
  },
  inputActionBtn: {
    padding: 4,
  },
  pasteBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO.blueSoft,
    borderWidth: 1,
    borderColor: BENTO.blueBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  pasteText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "700",
    color: BENTO.blueText,
  },
  helpersRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 20,
  },
  helperBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  helperText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "600",
    color: BENTO.blueText,
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    backgroundColor: BENTO.canvas,
    borderWidth: 1,
    borderColor: BENTO.border,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: BENTO.slate,
  },
  saveBtn: {
    flex: 1.4,
    height: 44,
    borderRadius: 14,
    backgroundColor: BENTO.navy,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: "#ffffff",
  },
});
