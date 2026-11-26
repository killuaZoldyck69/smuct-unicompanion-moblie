import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  Modal,
  Platform,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useModalStatusBar } from "@/hooks/use-modal-status-bar";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";

interface HubsSettingsModalProps {
  isVisible: boolean;
  onClose: () => void;
  canCreateHub: boolean;
  onJoinHub: () => void;
  onCreateHub: () => void;
}

export const HubsSettingsModal = React.memo(function HubsSettingsModal({
  isVisible,
  onClose,
  canCreateHub,
  onJoinHub,
  onCreateHub,
}: HubsSettingsModalProps) {
  const insets = useSafeAreaInsets();
  useModalStatusBar(isVisible, "light-content", "dark-content");

  return (
    <Modal
      visible={isVisible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      {isVisible && <ExpoStatusBar style="light" />}
      <View
        style={[
          styles.overlay,
          {
            paddingTop: Math.max(insets.top + 20, 28),
            paddingBottom: Math.max(insets.bottom + 20, 28),
          },
        ]}
        accessibilityViewIsModal={true}
      >
        {/* Backdrop tap to close */}
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
          accessible={false}
        />

        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <View style={styles.headerLeftGroup}>
              <View style={styles.pillTag}>
                <Text style={styles.pillTagText}>COURSE HUBS</Text>
              </View>
              <Text style={styles.headerTitle} accessibilityRole="header">
                Hub Options
              </Text>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={8}
              activeOpacity={0.7}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Close Options"
            >
              <Feather name="x" size={16} color={colors.slate500} />
            </TouchableOpacity>
          </View>

          {/* Action Tiles */}
          <View style={styles.bentoStack}>
            {/* 1. Join Hub */}
            <Pressable
              style={({ pressed }) => [
                styles.bentoTile,
                pressed && Platform.OS === "ios" && { opacity: 0.75 },
              ]}
              android_ripple={{ color: colors.navyAlpha08, borderless: false }}
              onPress={() => {
                onClose();
                onJoinHub();
              }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Join a Course Hub"
            >
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: colors.semantic.blue.tint },
                ]}
              >
                <Feather
                  name="plus"
                  size={18}
                  color={colors.semantic.blue.accent}
                />
              </View>
              <View style={styles.tileTextCol}>
                <Text style={styles.tileTitle}>Join a Course Hub</Text>
                <Text style={styles.tileSubtitle}>
                  Enroll with a 6-character class code
                </Text>
              </View>
              <Feather
                name="chevron-right"
                size={16}
                color={colors.slate500}
              />
            </Pressable>

            {/* 2. Create Hub (if allowed) */}
            {canCreateHub && (
              <Pressable
                style={({ pressed }) => [
                  styles.bentoTile,
                  pressed && Platform.OS === "ios" && { opacity: 0.75 },
                ]}
                android_ripple={{ color: colors.navyAlpha08, borderless: false }}
                onPress={() => {
                  onClose();
                  onCreateHub();
                }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Create New Hub"
              >
                <View
                  style={[
                    styles.iconBox,
                    { backgroundColor: colors.semantic.emerald.softTint },
                  ]}
                >
                  <Feather
                    name="edit-3"
                    size={17}
                    color={colors.semantic.emerald.accent}
                  />
                </View>
                <View style={styles.tileTextCol}>
                  <Text style={styles.tileTitle}>Create New Hub</Text>
                  <Text style={styles.tileSubtitle}>
                    Set up a new course, cohort & routine
                  </Text>
                </View>
                <Feather
                  name="chevron-right"
                  size={16}
                  color={colors.slate500}
                />
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.inkAlpha40,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  modalContent: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 18,
    shadowColor: colors.navyDeep,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 6,
    borderWidth: 1,
    borderColor: colors.navyAlpha08,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.navyAlpha05,
  },
  headerLeftGroup: {
    flex: 1,
  },
  pillTag: {
    alignSelf: "flex-start",
    backgroundColor: colors.slate100,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 9999,
    marginBottom: 3,
  },
  pillTagText: {
    fontFamily,
    fontSize: 9,
    fontWeight: "700",
    color: colors.slate500,
    letterSpacing: 0.7,
  },
  headerTitle: {
    fontFamily: Platform.select({
      web: "'Bricolage Grotesque', sans-serif",
      android: "BricolageGrotesque_800ExtraBold",
      default: "BricolageGrotesque_800ExtraBold",
    }),
    fontSize: 18,
    fontWeight: "800",
    color: colors.navyDeep,
    letterSpacing: -0.3,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
  },
  bentoStack: {
    gap: 10,
  },
  bentoTile: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.navyAlpha08,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    overflow: "hidden",
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  tileTextCol: {
    flex: 1,
  },
  tileTitle: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: colors.navyDeep,
    letterSpacing: -0.1,
  },
  tileSubtitle: {
    fontFamily,
    fontSize: 11.5,
    color: colors.slate500,
    marginTop: 1,
    lineHeight: 15,
  },
});
