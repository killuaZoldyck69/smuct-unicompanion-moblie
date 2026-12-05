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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { colors } from "@/theme/colors";
import {
  NOTICE_COLORS,
  NOTICE_FILTER_OPTIONS,
  fontFamily,
} from "../constants";
import { NoticeCategoryKey } from "../types";
import { resolveNoticeVisualTheme } from "../theme/notice-visual-theme-resolver";

interface Props {
  visible: boolean;
  onClose: () => void;
  selectedCategory: NoticeCategoryKey;
  onApplyCategory: (category: NoticeCategoryKey) => void;
}

export const NoticeFilterModal = React.memo(function NoticeFilterModal({
  visible,
  onClose,
  selectedCategory,
  onApplyCategory,
}: Props) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [tempCategory, setTempCategory] =
    useState<NoticeCategoryKey>(selectedCategory);

  useModalStatusBar(visible, "light-content", "dark-content");
  const modalVisible = useStatusBarSyncedModalVisible(visible);

  useEffect(() => {
    if (visible) {
      setTempCategory(selectedCategory);
    }
  }, [visible, selectedCategory]);

  const handleApply = () => {
    onApplyCategory(tempCategory);
    onClose();
  };

  const handleReset = () => {
    setTempCategory("ALL");
  };

  const bottomPadding =
    Math.max(insets.bottom, 16) + (Platform.OS === "android" ? 4 : 0);
  const maxSheetHeight = Math.min(windowHeight - insets.top - 24, 620);

  return (
    <Modal
      visible={modalVisible}
      transparent={true}
      statusBarTranslucent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop} accessibilityViewIsModal={true}>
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
              <Text style={styles.title} maxFontSizeMultiplier={1.3}>
                Filter Notices
              </Text>
              <Text style={styles.subtitle}>
                Select a category to filter campus announcements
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
              <Feather name="x" size={18} color={NOTICE_COLORS.deepNavy} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.optionsList}
            showsVerticalScrollIndicator={false}
          >
            {NOTICE_FILTER_OPTIONS.map((cat) => {
              const isSelected = tempCategory === cat.key;
              const theme =
                cat.key === "ALL" ? null : resolveNoticeVisualTheme(cat.key);

              return (
                <TouchableOpacity
                  key={cat.key}
                  onPress={() => setTempCategory(cat.key)}
                  style={[
                    styles.optionRow,
                    isSelected && styles.optionRowSelected,
                  ]}
                  activeOpacity={0.75}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`${cat.label}. ${cat.description}`}
                  accessibilityState={{ selected: isSelected }}
                >
                  <View
                    style={[
                      styles.iconBox,
                      isSelected
                        ? styles.iconBoxSelected
                        : theme
                          ? { backgroundColor: theme.badgeBg }
                          : styles.iconBoxDefault,
                    ]}
                  >
                    <Feather
                      name={theme ? theme.icon : "layers"}
                      size={16}
                      color={
                        isSelected
                          ? NOTICE_COLORS.white
                          : theme
                            ? theme.badgeText
                            : NOTICE_COLORS.deepNavy
                      }
                    />
                  </View>

                  <View style={styles.optionTextCol}>
                    <Text
                      style={[
                        styles.optionLabel,
                        isSelected && styles.optionLabelSelected,
                      ]}
                      maxFontSizeMultiplier={1.3}
                    >
                      {cat.label}
                    </Text>
                    <Text style={styles.optionDescText} numberOfLines={2}>
                      {cat.description}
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
                        color={NOTICE_COLORS.white}
                      />
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={styles.footerRow}>
            <TouchableOpacity
              onPress={handleReset}
              style={styles.resetBtn}
              activeOpacity={0.75}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Reset all filters"
            >
              <Text style={styles.resetBtnText} maxFontSizeMultiplier={1.3}>
                Reset
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleApply}
              style={styles.applyBtn}
              activeOpacity={0.85}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Apply selected filter"
            >
              <Text style={styles.applyBtnText} maxFontSizeMultiplier={1.3}>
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
    backgroundColor: colors.inkAlpha40,
    justifyContent: "flex-end",
  },
  sheetContainer: {
    backgroundColor: NOTICE_COLORS.white,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 12,
    ...NOTICE_COLORS.heroShadow,
  },
  dragHandle: {
    width: 42,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: NOTICE_COLORS.slate300,
    alignSelf: "center",
    marginBottom: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: NOTICE_COLORS.divider,
  },
  headerTitleCol: {
    flex: 1,
    paddingRight: 8,
  },
  title: {
    fontFamily,
    fontSize: 19,
    fontWeight: "800",
    color: NOTICE_COLORS.deepNavy,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "500",
    color: NOTICE_COLORS.subtleText,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: NOTICE_COLORS.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  optionsList: {
    flexShrink: 1,
    marginBottom: 16,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    marginBottom: 8,
    backgroundColor: NOTICE_COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: "transparent",
  },
  optionRowSelected: {
    backgroundColor: NOTICE_COLORS.skyTint,
    borderColor: NOTICE_COLORS.skyBorder,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  iconBoxDefault: {
    backgroundColor: NOTICE_COLORS.surfaceMuted,
  },
  iconBoxSelected: {
    backgroundColor: NOTICE_COLORS.deepNavy,
  },
  optionTextCol: {
    flex: 1,
    paddingRight: 8,
  },
  optionLabel: {
    fontFamily,
    fontSize: 14.5,
    fontWeight: "700",
    color: NOTICE_COLORS.deepNavy,
  },
  optionLabelSelected: {
    color: NOTICE_COLORS.deepNavy,
    fontWeight: "800",
  },
  optionDescText: {
    fontFamily,
    fontSize: 11.5,
    color: NOTICE_COLORS.subtleText,
    marginTop: 2,
    lineHeight: 16,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: NOTICE_COLORS.slate300,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: NOTICE_COLORS.white,
  },
  checkCircleSelected: {
    backgroundColor: NOTICE_COLORS.deepNavy,
    borderColor: NOTICE_COLORS.deepNavy,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingTop: 8,
  },
  resetBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: NOTICE_COLORS.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  resetBtnText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: NOTICE_COLORS.deepNavy,
  },
  applyBtn: {
    flex: 2,
    height: 48,
    borderRadius: 14,
    backgroundColor: NOTICE_COLORS.deepNavy,
    alignItems: "center",
    justifyContent: "center",
    ...NOTICE_COLORS.shadow,
  },
  applyBtnText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "800",
    color: NOTICE_COLORS.white,
  },
});
