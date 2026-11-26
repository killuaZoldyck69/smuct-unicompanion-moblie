import React from "react";
import {
  FlatList,
  Modal,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { useModalStatusBar } from "@/hooks/use-modal-status-bar";
import { colors } from "@/theme/colors";
import { BENTO_THEME, DAYS_OF_WEEK } from "../constants";
import { styles } from "../styles";

interface DayPickerModalProps {
  visible: boolean;
  selectedDay?: string;
  bottomInset: number;
  onSelectDay: (day: string) => void;
  onClose: () => void;
}

export const DayPickerModal = React.memo(function DayPickerModal({
  visible,
  selectedDay,
  bottomInset,
  onSelectDay,
  onClose,
}: DayPickerModalProps) {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  useModalStatusBar(visible, "light-content", "dark-content");

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      onRequestClose={onClose}
    >
      {visible && <ExpoStatusBar style="light" />}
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
                  style={[
                    styles.modalListItem,
                    isSelected && styles.modalListItemActive,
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
    </Modal>
  );
});
