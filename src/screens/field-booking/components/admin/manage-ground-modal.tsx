import React, { memo, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import {
  ModalKeyboardAvoidingView,
  useSoftKeyboardOpen,
} from "@/components/ui/modal-keyboard-avoider";
import { toastConfig } from "@/components/ui/toast-config";
import {
  FIELD_LIMITS,
  sanitizeClosedNotice,
} from "@/features/field-booking/field-logic";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { useNetworkStatus } from "@/hooks/use-network-status";
import type { FieldBookingSettings } from "@/services/field-service";
import { FIELD_THEME } from "../../constants";

interface ManageGroundModalProps {
  visible: boolean;
  settings?: FieldBookingSettings | null;
  onClose: () => void;
  onSave: (payload: {
    isBookingOpen: boolean;
    closedNotice?: string | null;
  }) => void;
  isSaving?: boolean;
  isOffline?: boolean;
}

const PRESET_NOTICES = [
  "🌱 Field maintenance & lawn recovery in progress.",
  "🏆 Ground reserved for Annual University Sports Fest.",
  "🌧️ Ground temporarily closed due to rain and wet field conditions.",
  "🎓 Closed for University Convocation & Graduation setup.",
  "🏛️ Campus sports grounds closed for official university holiday.",
];

export const ManageGroundModal = memo(function ManageGroundModal({
  visible,
  settings,
  onClose,
  onSave,
  isSaving = false,
  isOffline: propIsOffline,
}: ManageGroundModalProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const { isOffline: netOffline } = useNetworkStatus();
  const isOffline = propIsOffline ?? netOffline;

  useModalStatusBar(visible, "light-content", "dark-content");
  const syncedVisible = useStatusBarSyncedModalVisible(visible);
  const isKeyboardOpen = useSoftKeyboardOpen(visible);

  const [isOpen, setIsOpen] = useState(true);
  const [notice, setNotice] = useState("");
  const wasVisibleRef = useRef(false);

  useEffect(() => {
    const opening = visible && !wasVisibleRef.current;
    wasVisibleRef.current = visible;
    if (opening && settings) {
      setIsOpen(settings.isBookingOpen ?? true);
      setNotice(settings.closedNotice ?? "");
    }
  }, [visible, settings]);

  const topPad = Math.max(insets.top + 12, 20);
  const bottomPad = isKeyboardOpen ? 10 : Math.max(insets.bottom + 12, 20);
  const modalMaxHeight = Math.min(
    Math.max(240, windowHeight - topPad - bottomPad),
    630,
  );
  const saveDisabled = isSaving || isOffline || !settings;

  const handleSave = () => {
    if (saveDisabled) return;
    onSave({
      isBookingOpen: isOpen,
      closedNotice: sanitizeClosedNotice(notice),
    });
  };

  const handleApplyPreset = (presetText: string) => {
    setNotice(presetText);
    setIsOpen(false);
  };

  return (
    <Modal
      visible={syncedVisible}
      animationType="fade"
      transparent={true}
      onRequestClose={() => {
        if (!isSaving) {
          onClose();
        }
      }}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
    >
      <ModalKeyboardAvoidingView
        style={styles.keyboardWrap}
        statusBarTranslucent={true}
      >
        <View
          accessibilityViewIsModal={true}
          style={[
            styles.overlay,
            {
              paddingTop: topPad,
              paddingBottom: bottomPad,
            },
          ]}
        >
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            disabled={isSaving}
            onPress={() => {
              if (!isSaving) onClose();
            }}
            accessible={false}
          />

          <View style={[styles.modalCard, { maxHeight: modalMaxHeight }]}>
            <TouchableOpacity
              style={[styles.closeBtn, isSaving && styles.btnDisabled]}
              onPress={onClose}
              disabled={isSaving}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityState={{ disabled: isSaving }}
              accessibilityLabel="Close ground settings"
            >
              <Feather name="x" size={17} color={FIELD_THEME.navy} />
            </TouchableOpacity>

            <View style={styles.fixedHeader}>
              <Text style={styles.titleText} accessibilityRole="header">
                Manage Ground Status
              </Text>
              <Text style={styles.subtitleText} numberOfLines={2}>
                Control university field reservation availability & notices.
              </Text>
            </View>

            <ScrollView
              style={styles.scrollArea}
              showsVerticalScrollIndicator={true}
              contentContainerStyle={styles.scrollBody}
              nestedScrollEnabled={true}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              bounces={true}
            >
              {isOffline && (
                <View style={styles.offlineBanner} accessibilityRole="alert">
                  <Feather
                    name="wifi-off"
                    size={13}
                    color={FIELD_THEME.offlineAccent}
                  />
                  <Text style={styles.offlineBannerText}>
                    You are offline. Reconnect to save ground settings.
                  </Text>
                </View>
              )}

              <View
                style={[
                  styles.statusCard,
                  !isOpen && styles.statusCardClosed,
                ]}
              >
                <View style={styles.statusCardLeft}>
                  <View
                    style={[
                      styles.indicatorDot,
                      isOpen
                        ? styles.indicatorDotOpen
                        : styles.indicatorDotClosed,
                    ]}
                  />
                  <View style={styles.statusTextWrap}>
                    <Text
                      style={[
                        styles.statusMainLabel,
                        isOpen ? styles.statusMainOpen : styles.statusMainClosed,
                      ]}
                    >
                      {isOpen ? "GROUND IS OPEN" : "GROUND IS CLOSED"}
                    </Text>
                    <Text style={styles.statusSubLabel}>
                      {isOpen
                        ? "Students & faculty can request slots"
                        : "New reservations are currently paused"}
                    </Text>
                  </View>
                </View>

                <Switch
                  value={isOpen}
                  onValueChange={setIsOpen}
                  trackColor={{
                    false: FIELD_THEME.switchTrackClosed,
                    true: FIELD_THEME.switchTrackOpen,
                  }}
                  thumbColor={isOpen ? FIELD_THEME.emerald : FIELD_THEME.rose}
                  disabled={isSaving}
                  accessibilityRole="switch"
                  accessibilityState={{ checked: isOpen, disabled: isSaving }}
                  accessibilityLabel="Toggle ground reservations open or closed"
                />
              </View>

              <View style={styles.inputSection}>
                <View style={styles.inputHeaderRow}>
                  <Text style={styles.inputLabel}>
                    Closure Notice / Reason
                  </Text>
                  <Text style={styles.optionalBadge}>
                    {notice.length}/{FIELD_LIMITS.closedNoticeMax} ·{" "}
                    {isOpen ? "Optional" : "Shown to Users"}
                  </Text>
                </View>

                <TextInput
                  style={styles.textInput}
                  multiline
                  numberOfLines={3}
                  value={notice}
                  onChangeText={setNotice}
                  maxLength={FIELD_LIMITS.closedNoticeMax}
                  placeholder="e.g. Ground closed for annual lawn maintenance and sports setup."
                  placeholderTextColor={FIELD_THEME.slateLight}
                  editable={!isSaving}
                  textAlignVertical="top"
                  accessible={true}
                  accessibilityLabel="Closure notice or reason"
                />

                <Text style={styles.presetsLabel}>Quick Notice Presets</Text>
                <View style={styles.presetsWrap}>
                  {PRESET_NOTICES.map((preset, idx) => (
                    <TouchableOpacity
                      key={idx}
                      style={[styles.presetChip, isSaving && styles.btnDisabled]}
                      onPress={() => handleApplyPreset(preset)}
                      activeOpacity={0.7}
                      disabled={isSaving}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityState={{ disabled: isSaving }}
                      accessibilityHint="Applies this notice and marks the ground closed"
                      accessibilityLabel={`Use notice preset: ${preset}`}
                    >
                      <Text style={styles.presetChipText} numberOfLines={1}>
                        {preset}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </ScrollView>

            <View style={styles.fixedFooter}>
              <View style={styles.btnRow}>
                <TouchableOpacity
                  style={[styles.cancelBtn, isSaving && styles.btnDisabled]}
                  onPress={onClose}
                  disabled={isSaving}
                  activeOpacity={0.8}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isSaving }}
                  accessibilityLabel="Cancel ground settings"
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.saveBtn,
                    saveDisabled && styles.saveBtnDisabled,
                  ]}
                  onPress={handleSave}
                  disabled={saveDisabled}
                  activeOpacity={0.85}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityState={{
                    disabled: saveDisabled,
                    busy: isSaving,
                  }}
                  accessibilityLabel="Save ground settings"
                >
                  {isSaving ? (
                    <ActivityIndicator size="small" color={FIELD_THEME.white} />
                  ) : (
                    <>
                      <Feather
                        name="check"
                        size={15}
                        color={FIELD_THEME.white}
                        style={styles.saveIcon}
                      />
                      <Text style={styles.saveBtnText}>Save Settings</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </ModalKeyboardAvoidingView>
      {visible ? (
        <Toast
          config={toastConfig}
          topOffset={Math.max(insets.top + 8, 44)}
        />
      ) : null}
    </Modal>
  );
});

const styles = StyleSheet.create({
  keyboardWrap: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: FIELD_THEME.scrim,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 400,
    flexShrink: 1,
    backgroundColor: FIELD_THEME.card,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
    overflow: "hidden",
    position: "relative",
    flexDirection: "column",
    shadowColor: FIELD_THEME.navy,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 6,
  },
  closeBtn: {
    position: "absolute",
    top: 14,
    right: 14,
    zIndex: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: FIELD_THEME.slateSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  fixedHeader: {
    alignItems: "center",
    paddingTop: 18,
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: FIELD_THEME.borderSubtle,
    backgroundColor: FIELD_THEME.card,
  },
  titleText: {
    fontSize: 17,
    fontWeight: "800",
    color: FIELD_THEME.navy,
    letterSpacing: -0.3,
    marginBottom: 4,
    textAlign: "center",
    paddingHorizontal: 28,
  },
  subtitleText: {
    fontSize: 12,
    color: FIELD_THEME.slate,
    textAlign: "center",
    lineHeight: 16,
    maxWidth: 290,
  },
  scrollArea: {
    flexShrink: 1,
  },
  scrollBody: {
    flexGrow: 0,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 14,
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: FIELD_THEME.offlineBg,
    borderWidth: 1,
    borderColor: FIELD_THEME.offlineBorder,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 12,
  },
  offlineBannerText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: "600",
    color: FIELD_THEME.offlineText,
  },
  statusCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: FIELD_THEME.emeraldBg,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1.5,
    borderColor: FIELD_THEME.emeraldBorder,
    marginBottom: 14,
  },
  statusCardClosed: {
    backgroundColor: FIELD_THEME.roseBg,
    borderColor: FIELD_THEME.roseBorder,
  },
  statusCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 10,
  },
  indicatorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10,
  },
  indicatorDotOpen: {
    backgroundColor: FIELD_THEME.emerald,
  },
  indicatorDotClosed: {
    backgroundColor: FIELD_THEME.rose,
  },
  statusTextWrap: {
    flex: 1,
  },
  statusMainLabel: {
    fontSize: 12.5,
    fontWeight: "800",
    letterSpacing: 0.3,
    marginBottom: 2,
  },
  statusMainOpen: {
    color: FIELD_THEME.emerald,
  },
  statusMainClosed: {
    color: FIELD_THEME.rose,
  },
  statusSubLabel: {
    fontSize: 11,
    color: FIELD_THEME.slate,
    fontWeight: "500",
  },
  inputSection: {
    backgroundColor: FIELD_THEME.canvas,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
    marginBottom: 6,
  },
  inputHeaderRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
    gap: 8,
  },
  inputLabel: {
    flexShrink: 1,
    fontSize: 12,
    fontWeight: "700",
    color: FIELD_THEME.navy,
  },
  optionalBadge: {
    fontSize: 10.5,
    fontWeight: "600",
    color: FIELD_THEME.slate,
  },
  textInput: {
    backgroundColor: FIELD_THEME.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: FIELD_THEME.navy,
    minHeight: 70,
    marginBottom: 12,
  },
  presetsLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: FIELD_THEME.slate,
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  presetsWrap: {
    gap: 6,
  },
  presetChip: {
    minHeight: 44,
    justifyContent: "center",
    backgroundColor: FIELD_THEME.card,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
  },
  presetChipText: {
    fontSize: 11.5,
    color: FIELD_THEME.navySecondary,
    fontWeight: "500",
  },
  fixedFooter: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: FIELD_THEME.borderSubtle,
    backgroundColor: FIELD_THEME.card,
  },
  btnRow: {
    flexDirection: "row",
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 44,
    backgroundColor: FIELD_THEME.slateSubtle,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: FIELD_THEME.navySecondary,
  },
  saveBtn: {
    flex: 2,
    minHeight: 44,
    backgroundColor: FIELD_THEME.navy,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  btnDisabled: {
    opacity: 0.55,
  },
  saveIcon: {
    marginRight: 6,
  },
  saveBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: FIELD_THEME.white,
  },
});
