import React, { memo, useCallback } from "react";
import {
  View,
  Text,
  Modal,
  FlatList,
  Pressable,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { BLOOD_GROUPS, ONBOARD_COLORS } from "../constants";
import type { BloodGroupOption } from "../types";

interface BloodGroupModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectBloodGroup: (value: string) => void;
  selectedBloodGroup?: string;
}

export const BloodGroupModal = memo(function BloodGroupModal({
  visible,
  onClose,
  onSelectBloodGroup,
  selectedBloodGroup,
}: BloodGroupModalProps) {
  const insets = useSafeAreaInsets();

  useModalStatusBar(visible, "light-content", "dark-content");
  const nativeVisible = useStatusBarSyncedModalVisible(visible);

  const renderItem = useCallback(
    ({ item }: { item: BloodGroupOption }) => {
      const isSelected = selectedBloodGroup === item.value;
      return (
        <Pressable
          style={({ pressed }) => [
            styles.item,
            isSelected && styles.itemSelected,
            pressed && Platform.OS !== "android" && styles.pressedItem,
          ]}
          onPress={() => onSelectBloodGroup(item.value)}
          android_ripple={{ color: colors.navyAlpha06 }}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={item.label}
          accessibilityState={{ selected: isSelected }}
        >
          <Text style={[styles.itemText, isSelected && styles.itemTextSelected]}>
            {item.label}
          </Text>
          {isSelected ? (
            <Feather name="check" size={18} color={ONBOARD_COLORS.deepNavy} />
          ) : null}
        </Pressable>
      );
    },
    [onSelectBloodGroup, selectedBloodGroup],
  );

  const keyExtractor = useCallback((item: BloodGroupOption) => item.value, []);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
    >
      {nativeVisible ? <StatusBar style="light" /> : null}
      <View style={styles.modalOverlay} accessibilityViewIsModal={true}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
          accessible={false}
        />
        <SafeAreaView edges={["bottom"]} style={styles.modalContent}>
          {/* Subtle Top Drag Indicator */}
          <View style={styles.dragIndicatorWrapper}>
            <View style={styles.dragIndicator} />
          </View>

          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle} accessibilityRole="header">
              Blood Group
            </Text>
            <Pressable
              onPress={onClose}
              android_ripple={{
                color: colors.navyAlpha08,
                borderless: true,
                radius: 24,
              }}
              style={({ pressed }) => [
                styles.closeButton,
                pressed && Platform.OS !== "android" && styles.pressedOpacity,
              ]}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Close blood group selection"
            >
              <Feather name="x" size={22} color={ONBOARD_COLORS.deepNavy} />
            </Pressable>
          </View>

          <FlatList
            data={BLOOD_GROUPS}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingBottom: Math.max(insets.bottom + 16, 24),
            }}
          />
        </SafeAreaView>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.scrimDark,
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: ONBOARD_COLORS.background,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    height: "60%",
    maxHeight: "75%",
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
  },
  dragIndicatorWrapper: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 6,
  },
  dragIndicator: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.slate300,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingLeft: 24,
    paddingRight: 12,
    paddingTop: 4,
    paddingBottom: 12,
  },
  closeButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  pressedOpacity: {
    opacity: 0.7,
  },
  pressedItem: {
    backgroundColor: colors.navyAlpha05,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: ONBOARD_COLORS.deepNavy,
  },
  item: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: ONBOARD_COLORS.borderLight,
  },
  itemSelected: {
    backgroundColor: colors.navyAlpha05,
  },
  itemText: {
    fontSize: 18,
    fontWeight: "700",
    color: ONBOARD_COLORS.neutralText,
  },
  itemTextSelected: {
    color: ONBOARD_COLORS.deepNavy,
    fontWeight: "800",
  },
});
