import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  useWindowDimensions,
  Platform,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import {
  BENTO_COLORS,
  EVENT_CATEGORIES,
  FeatherIconName,
  fontFamily,
} from "../constants";

interface EventFilterModalProps {
  visible: boolean;
  onClose: () => void;
  selectedCategory: string;
  onApplyCategory: (category: string) => void;
}

export const EventFilterModal = React.memo(function EventFilterModal({
  visible,
  onClose,
  selectedCategory,
  onApplyCategory,
}: EventFilterModalProps) {
  useModalStatusBar(visible, "light-content", "dark-content");
  const modalVisible = useStatusBarSyncedModalVisible(visible);
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  const [tempCategory, setTempCategory] = useState<string>(
    selectedCategory || "ALL",
  );

  useEffect(() => {
    if (visible) {
      setTempCategory(selectedCategory || "ALL");
    }
  }, [visible, selectedCategory]);

  const handleSelectOption = (catKey: string) => {
    setTempCategory(catKey);
  };

  const handleApply = () => {
    onApplyCategory(tempCategory);
    onClose();
  };

  const handleResetDraft = () => {
    setTempCategory("ALL");
  };

  const isResetDisabled = (tempCategory || "ALL").toUpperCase() === "ALL";

  const categories: Array<{
    key: string;
    label: string;
    icon: FeatherIconName;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
  }> = [
    {
      key: "ALL",
      label: "All Categories",
      icon: "layers",
      badgeBg: BENTO_COLORS.slate100,
      badgeText: BENTO_COLORS.deepNavy,
      badgeBorder: BENTO_COLORS.cardBorder,
    },
    ...EVENT_CATEGORIES,
  ];

  const bottomPadding =
    Math.max(insets.bottom, 16) + (Platform.OS === "android" ? 6 : 0);
  const maxSheetHeight = Math.min(windowHeight - insets.top - 30, 620);

  return (
    <Modal
      visible={modalVisible}
      transparent={true}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      accessibilityViewIsModal={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      {visible && <ExpoStatusBar style="light" />}
      <View style={styles.backdrop}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
          accessible={false}
        />

        <View
          style={[
            styles.sheetContainer,
            {
              maxHeight: maxSheetHeight,
              paddingBottom: bottomPadding,
            },
          ]}
        >
          <View style={styles.dragHandle} />

          <View style={styles.header}>
            <View style={styles.headerTitleCol}>
              <Text style={styles.title}>Filter by Category</Text>
              <Text style={styles.subtitle}>
                Filter campus events by category or program
              </Text>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Close filter modal"
              activeOpacity={0.7}
            >
              <Feather name="x" size={18} color={BENTO_COLORS.deepNavy} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.optionsList}
            contentContainerStyle={styles.optionsListContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {categories.map((cat) => {
              const isSelected =
                (tempCategory || "ALL").toUpperCase() === cat.key;
              const isAll = cat.key === "ALL";

              return (
                <TouchableOpacity
                  key={cat.key}
                  onPress={() => handleSelectOption(cat.key)}
                  style={[
                    styles.optionRow,
                    isSelected && styles.optionRowSelected,
                  ]}
                  activeOpacity={0.75}
                  accessible={true}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={cat.label}
                >
                  <View
                    style={[
                      styles.iconBox,
                      isSelected && isAll
                        ? styles.iconBoxSelectedAll
                        : { backgroundColor: cat.badgeBg },
                    ]}
                  >
                    <Feather
                      name={cat.icon}
                      size={16}
                      color={
                        isSelected && isAll ? BENTO_COLORS.white : cat.badgeText
                      }
                    />
                  </View>

                  <View style={styles.optionTextCol}>
                    <Text
                      style={[
                        styles.optionLabel,
                        isSelected && styles.optionLabelSelected,
                      ]}
                      maxFontSizeMultiplier={1.25}
                    >
                      {cat.label}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.checkCircle,
                      isSelected && styles.checkCircleSelected,
                    ]}
                  >
                    {isSelected && (
                      <Feather
                        name="check"
                        size={13}
                        color={BENTO_COLORS.white}
                      />
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity
              onPress={handleResetDraft}
              disabled={isResetDisabled}
              style={[
                styles.resetBtn,
                isResetDisabled && styles.resetBtnDisabled,
              ]}
              activeOpacity={0.7}
              accessible={true}
              accessibilityRole="button"
              accessibilityState={{ disabled: isResetDisabled }}
              accessibilityLabel="Reset category selection"
            >
              <Text
                style={[
                  styles.resetBtnText,
                  isResetDisabled && styles.resetBtnTextDisabled,
                ]}
                maxFontSizeMultiplier={1.25}
              >
                Reset
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleApply}
              style={styles.applyBtn}
              activeOpacity={0.85}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Apply category filter"
            >
              <Text style={styles.applyBtnText} maxFontSizeMultiplier={1.25}>
                Apply Filter
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: BENTO_COLORS.navyScrim,
    justifyContent: "flex-end",
  },
  sheetContainer: {
    backgroundColor: BENTO_COLORS.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 12,
    paddingHorizontal: 20,
    ...Platform.select({
      ios: {
        shadowColor: BENTO_COLORS.black,
        shadowOffset: { width: 0, height: -8 },
        shadowOpacity: 0.12,
        shadowRadius: 20,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  dragHandle: {
    width: 38,
    height: 4.5,
    borderRadius: 3,
    backgroundColor: BENTO_COLORS.slate200,
    alignSelf: "center",
    marginBottom: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: BENTO_COLORS.slate100,
  },
  headerTitleCol: {
    flex: 1,
    marginRight: 12,
  },
  title: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: BENTO_COLORS.deepNavy,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily,
    fontSize: 12.5,
    color: BENTO_COLORS.subtleText,
    marginTop: 2,
    fontWeight: "500",
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: BENTO_COLORS.slate100,
    alignItems: "center",
    justifyContent: "center",
  },
  optionsList: {
    marginTop: 8,
  },
  optionsListContent: {
    paddingVertical: 4,
    gap: 6,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: BENTO_COLORS.slate50,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  optionRowSelected: {
    backgroundColor: BENTO_COLORS.emeraldSoftTint,
    borderColor: BENTO_COLORS.emeraldBorder,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  iconBoxSelectedAll: {
    backgroundColor: BENTO_COLORS.deepNavy,
  },
  optionTextCol: {
    flex: 1,
  },
  optionLabel: {
    fontFamily,
    fontSize: 14,
    fontWeight: "600",
    color: BENTO_COLORS.neutralText,
  },
  optionLabelSelected: {
    color: BENTO_COLORS.deepNavy,
    fontWeight: "700",
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.8,
    borderColor: BENTO_COLORS.slate300,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BENTO_COLORS.white,
  },
  checkCircleSelected: {
    backgroundColor: BENTO_COLORS.deepNavy,
    borderColor: BENTO_COLORS.deepNavy,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: BENTO_COLORS.slate100,
  },
  resetBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    backgroundColor: BENTO_COLORS.slate100,
    alignItems: "center",
    justifyContent: "center",
  },
  resetBtnDisabled: {
    opacity: 0.5,
  },
  resetBtnText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: BENTO_COLORS.slate600,
  },
  resetBtnTextDisabled: {
    color: BENTO_COLORS.slate400,
  },
  applyBtn: {
    flex: 1.6,
    height: 46,
    borderRadius: 14,
    backgroundColor: BENTO_COLORS.deepNavy,
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      ios: {
        shadowColor: BENTO_COLORS.deepNavy,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  applyBtnText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: BENTO_COLORS.white,
  },
});
