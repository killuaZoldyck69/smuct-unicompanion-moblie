import React, { memo, useState, useMemo, useCallback, useEffect } from "react";
import {
  View,
  Text,
  Modal,
  FlatList,
  TextInput,
  Pressable,
  TouchableOpacity,
  StyleSheet,
  Keyboard,
  Platform,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { universityPrograms } from "@/data/programs";
import { colors } from "@/theme/colors";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import type { AcademicProgram } from "../types";
import { ONBOARD_COLORS } from "../constants";

interface ProgramSelectModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectProgram: (program: AcademicProgram) => void;
}

export const ProgramSelectModal = memo(function ProgramSelectModal({
  visible,
  onClose,
  onSelectProgram,
}: ProgramSelectModalProps) {
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState("");
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useModalStatusBar(visible, "light-content", "dark-content");
  const nativeVisible = useStatusBarSyncedModalVisible(visible);

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
      return;
    }

    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e?.endCoordinates?.height ?? 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [visible]);

  const handleCloseModal = useCallback(() => {
    setSearchQuery("");
    onClose();
  }, [onClose]);

  const filteredPrograms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return universityPrograms;
    return universityPrograms.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.faculty.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const renderItem = useCallback(
    ({ item }: { item: AcademicProgram }) => (
      <Pressable
        style={({ pressed }) => [
          styles.programItem,
          pressed && Platform.OS !== "android" && styles.pressedItem,
        ]}
        onPress={() => {
          onSelectProgram(item);
          setSearchQuery("");
        }}
        android_ripple={{ color: colors.navyAlpha06 }}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${item.faculty}, ${item.department}`}
      >
        <Text style={styles.programName} numberOfLines={2}>
          {item.name}
        </Text>
        <Text style={styles.programFaculty} numberOfLines={1}>
          {item.faculty} • {item.department}
        </Text>
      </Pressable>
    ),
    [onSelectProgram],
  );

  const keyExtractor = useCallback((item: AcademicProgram) => item.id, []);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleCloseModal}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
    >
      {nativeVisible ? <StatusBar style="light" /> : null}
      <View style={styles.modalOverlay} accessibilityViewIsModal={true}>
        {/* Backdrop Dismiss */}
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={handleCloseModal}
          accessible={false}
        />

        {/* Sheet Content with Bottom Safe Area Edge */}
        <SafeAreaView edges={["bottom"]} style={styles.modalContent}>
          {/* Subtle Top Drag Indicator */}
          <View style={styles.dragIndicatorWrapper}>
            <View style={styles.dragIndicator} />
          </View>

          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle} accessibilityRole="header">
              Select Program
            </Text>
            <Pressable
              onPress={handleCloseModal}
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
              accessibilityLabel="Close program selection"
            >
              <Feather name="x" size={22} color={ONBOARD_COLORS.deepNavy} />
            </Pressable>
          </View>

          <View style={styles.searchWrapper}>
            <Feather
              name="search"
              size={18}
              color={ONBOARD_COLORS.placeholderText}
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by program, dept or faculty..."
              placeholderTextColor={ONBOARD_COLORS.placeholderText}
              value={searchQuery}
              onChangeText={setSearchQuery}
              returnKeyType="search"
              autoCorrect={false}
              accessible={true}
              accessibilityLabel="Search academic programs"
            />
            {searchQuery.length > 0 ? (
              <Pressable
                onPress={() => setSearchQuery("")}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={styles.clearSearchButton}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Clear program search"
              >
                <Feather
                  name="x-circle"
                  size={18}
                  color={ONBOARD_COLORS.placeholderText}
                />
              </Pressable>
            ) : null}
          </View>

          <FlatList
            data={filteredPrograms}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            initialNumToRender={12}
            maxToRenderPerBatch={10}
            windowSize={7}
            contentContainerStyle={[
              styles.listContent,
              {
                paddingBottom:
                  Math.max(insets.bottom + 16, 24) + keyboardHeight,
              },
            ]}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>
                  No programs matched "{searchQuery}"
                </Text>
              </View>
            }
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
    height: "82%",
    maxHeight: "88%",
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
  listContent: {
    paddingBottom: 24,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: ONBOARD_COLORS.deepNavy,
  },
  searchWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: ONBOARD_COLORS.white,
    borderRadius: 16,
    marginHorizontal: 24,
    marginBottom: 12,
    paddingLeft: 16,
    paddingRight: 10,
    height: 48,
    borderWidth: 1,
    borderColor: ONBOARD_COLORS.borderLight,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    color: ONBOARD_COLORS.neutralText,
    height: "100%",
  },
  clearSearchButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  programItem: {
    minHeight: 56,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: ONBOARD_COLORS.borderLight,
    justifyContent: "center",
  },
  programName: {
    fontSize: 16,
    fontWeight: "700",
    color: ONBOARD_COLORS.neutralText,
    marginBottom: 4,
  },
  programFaculty: {
    fontSize: 12.5,
    fontWeight: "600",
    color: ONBOARD_COLORS.placeholderText,
  },
  emptyContainer: {
    padding: 32,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    color: ONBOARD_COLORS.placeholderText,
    fontWeight: "500",
    textAlign: "center",
  },
});
