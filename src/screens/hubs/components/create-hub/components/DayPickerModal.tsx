import React, { useEffect } from "react";
import {
  BackHandler,
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { colors } from "@/theme/colors";
import { BENTO_THEME, DAYS_OF_WEEK } from "../constants";
import { styles } from "../styles";

interface DayPickerModalProps {
  visible: boolean;
  selectedDay?: string;
  bottomInset: number;
  renderInline?: boolean;
  onSelectDay: (day: string) => void;
  onClose: () => void;
}

export const DayPickerModal = React.memo(function DayPickerModal({
  visible,
  selectedDay,
  bottomInset,
  renderInline = false,
  onSelectDay,
  onClose,
}: DayPickerModalProps) {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  useModalStatusBar(!renderInline && visible, "light-content", "dark-content");
  const nativeVisible = useStatusBarSyncedModalVisible(!renderInline && visible);

  useEffect(() => {
    if (!renderInline || !visible) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [renderInline, visible, onClose]);

  const content = (
    <View style={styles.modalOverlay} accessibilityViewIsModal={true}>
      <Pressable
        style={styles.modalOverlayBackdrop}
        onPress={onClose}
        accessible={false}
      />
      <View
        style={[
          styles.modalDropdownSheet,
          isTablet && styles.modalDropdownSheetTablet,
          { paddingBottom: Math.max(bottomInset + 20, 30) },
        ]}
      >
        <View style={styles.modalSheetHandle} />
        <View style={styles.modalHeaderRow}>
          <Text style={styles.modalSheetTitle} accessibilityRole="header">
            Select Day of Week
          </Text>
          <Pressable
            onPress={onClose}
            hitSlop={6}
            style={styles.sheetCloseBtn}
            android_ripple={{ color: colors.slate200, borderless: true }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Close day selector"
          >
            <Feather name="x" size={16} color={BENTO_THEME.slateMuted} />
          </Pressable>
        </View>

        <FlatList
          data={DAYS_OF_WEEK}
          keyExtractor={(item) => item}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const isSelected = selectedDay === item;
            return (
              <Pressable
                style={({ pressed }) => [
                  styles.modalListItem,
                  isSelected && styles.modalListItemActive,
                  pressed && Platform.OS === "ios" && { opacity: 0.78 },
                ]}
                onPress={() => onSelectDay(item)}
                android_ripple={{ color: colors.slate100 }}
                accessible={true}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`Select ${item}`}
              >
                <Text
                  style={[
                    styles.modalListItemText,
                    isSelected && styles.modalListItemTextActive,
                  ]}
                >
                  {item}
                </Text>
                {isSelected && (
                  <Feather
                    name="check"
                    size={18}
                    color={BENTO_THEME.mintIcon}
                  />
                )}
              </Pressable>
            );
          }}
        />
      </View>
    </View>
  );

  if (renderInline) {
    if (!visible) return null;
    return <View style={localStyles.inlineRoot}>{content}</View>;
  }

  return (
    <Modal
      visible={nativeVisible}
      animationType="fade"
      transparent={true}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      onRequestClose={onClose}
    >
      {visible && <ExpoStatusBar style="light" />}
      {content}
    </Modal>
  );
});

const localStyles = StyleSheet.create({
  inlineRoot: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 999,
    elevation: 6,
  },
});
