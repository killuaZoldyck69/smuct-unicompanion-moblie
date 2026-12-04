import React from "react";
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { fontFamily, titleFontFamily } from "../../constants";

export interface RadioSheetOption<T extends string | null = string | null> {
  key: string;
  label: string;
  value: T;
  description?: string;
}

interface RadioSheetModalProps<T extends string | null = string | null> {
  visible: boolean;
  title: string;
  options: Array<RadioSheetOption<T>>;
  selectedValue: T;
  onSelect: (value: T) => void;
  onClose: () => void;
  disabled?: boolean;
  closeAccessibilityLabel: string;
}

export function RadioSheetModal<T extends string | null = string | null>({
  visible,
  title,
  options,
  selectedValue,
  onSelect,
  onClose,
  disabled = false,
  closeAccessibilityLabel,
}: RadioSheetModalProps<T>) {
  const insets = useSafeAreaInsets();
  useModalStatusBar(visible, "light-content", "dark-content");
  const modalVisible = useStatusBarSyncedModalVisible(visible);

  return (
    <Modal
      visible={modalVisible}
      transparent={true}
      animationType="slide"
      statusBarTranslucent={true}
      accessibilityViewIsModal={true}
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.modalOverlay,
          { paddingTop: Math.max(insets.top, 24) + 16 },
        ]}
      >
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={closeAccessibilityLabel}
        />

        <View
          style={[
            styles.modalCard,
            {
              paddingBottom:
                Math.max(insets.bottom, Platform.OS === "android" ? 16 : 12) + 14,
            },
          ]}
        >
          <View style={styles.modalHandle} />

          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle} numberOfLines={1}>
              {title}
            </Text>
            <TouchableOpacity
              onPress={onClose}
              style={styles.modalCloseBtn}
              activeOpacity={0.7}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={closeAccessibilityLabel}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="x" size={18} color={colors.slate500} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.optionsScroll}
            contentContainerStyle={styles.optionsList}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {options.map((item) => {
              const isSelected = item.value === selectedValue;
              return (
                <TouchableOpacity
                  key={item.key}
                  style={[
                    styles.optionItem,
                    isSelected && styles.optionItemSelected,
                    disabled && styles.optionItemDisabled,
                  ]}
                  activeOpacity={0.8}
                  disabled={disabled}
                  onPress={() => onSelect(item.value)}
                  accessible={true}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected, disabled }}
                  accessibilityLabel={item.label}
                >
                  <View style={styles.optionLeftGroup}>
                    <View
                      style={[
                        styles.optionRadio,
                        isSelected && styles.optionRadioSelected,
                      ]}
                    >
                      {isSelected && <View style={styles.optionRadioInner} />}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.optionLabel,
                          isSelected && styles.optionLabelSelected,
                        ]}
                      >
                        {item.label}
                      </Text>
                      {Boolean(item.description) && (
                        <Text style={styles.optionDesc}>{item.description}</Text>
                      )}
                    </View>
                  </View>
                  {isSelected && (
                    <View style={styles.activeCheckBadge}>
                      <Feather
                        name="check"
                        size={13}
                        color={colors.semantic.indigo.solid}
                      />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.scrimDark,
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 12,
    paddingHorizontal: 20,
    maxHeight: "75%",
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.slate200,
    alignSelf: "center",
    marginBottom: 14,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  modalTitle: {
    fontFamily: titleFontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: colors.navyInk,
    flex: 1,
    marginRight: 10,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
  },
  optionsScroll: {
    flexGrow: 0,
  },
  optionsList: {
    gap: 8,
    paddingBottom: 6,
  },
  optionItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 50,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.slate200,
    backgroundColor: colors.slate50,
  },
  optionItemSelected: {
    backgroundColor: colors.semantic.indigo.tint,
    borderColor: colors.semantic.indigo.soft,
  },
  optionItemDisabled: {
    opacity: 0.6,
  },
  optionLeftGroup: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 10,
  },
  optionRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.slate300,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  optionRadioSelected: {
    borderColor: colors.semantic.indigo.solid,
  },
  optionRadioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.semantic.indigo.solid,
  },
  optionLabel: {
    fontFamily,
    fontSize: 14,
    fontWeight: "600",
    color: colors.slate800,
  },
  optionLabelSelected: {
    fontWeight: "700",
    color: colors.semantic.indigo.deep,
  },
  optionDesc: {
    fontFamily,
    fontSize: 11.5,
    color: colors.slate500,
    marginTop: 2,
  },
  activeCheckBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.semantic.indigo.soft,
    alignItems: "center",
    justifyContent: "center",
  },
});
