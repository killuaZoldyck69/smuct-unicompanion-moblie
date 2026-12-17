import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BackHandler,
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { SMUCT_PROGRAM_DEPARTMENTS } from "@/data/programs";
import { ModalKeyboardAvoidingView } from "@/components/ui/modal-keyboard-avoider";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { colors } from "@/theme/colors";
import { BENTO_THEME } from "../constants";
import { styles } from "../styles";

interface DepartmentPickerModalProps {
  visible: boolean;
  selectedDepartment: string;
  renderInline?: boolean;
  onSelectDepartment: (departmentName: string) => void;
  onClose: () => void;
}

export const DepartmentPickerModal = React.memo(function DepartmentPickerModal({
  visible,
  selectedDepartment,
  renderInline = false,
  onSelectDepartment,
  onClose,
}: DepartmentPickerModalProps) {
  const insets = useSafeAreaInsets();
  const [departmentSearch, setDepartmentSearch] = useState("");
  useModalStatusBar(!renderInline && visible, "light-content", "dark-content");
  const nativeVisible = useStatusBarSyncedModalVisible(!renderInline && visible);

  const filteredDepartments = useMemo(() => {
    const query = departmentSearch.trim().toLowerCase();
    if (!query) return SMUCT_PROGRAM_DEPARTMENTS;
    return SMUCT_PROGRAM_DEPARTMENTS.filter(
      (option) =>
        option.name.toLowerCase().includes(query) ||
        option.code.toLowerCase().includes(query) ||
        option.faculty.toLowerCase().includes(query),
    );
  }, [departmentSearch]);

  const handleClose = useCallback(() => {
    setDepartmentSearch("");
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!renderInline || !visible) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      handleClose();
      return true;
    });
    return () => sub.remove();
  }, [renderInline, visible, handleClose]);

  const normalizedSelected = selectedDepartment.trim().toLowerCase();

  const content = (
    <View
      style={[
        styles.deptModalOverlay,
        {
          paddingTop: Math.max(insets.top + 16, 24),
          paddingBottom: Math.max(insets.bottom + 16, 24),
        },
      ]}
      accessibilityViewIsModal={true}
    >
      <TouchableOpacity
        style={StyleSheet.absoluteFill}
        activeOpacity={1}
        onPress={handleClose}
        accessible={false}
      />

      <ModalKeyboardAvoidingView
        enabled={visible}
        statusBarTranslucent
        style={styles.deptModalKeyboardWrap}
        pointerEvents="box-none"
      >
        <View style={styles.deptModalCard}>
          <View style={styles.deptModalHeader}>
            <Text style={styles.deptModalTitle} accessibilityRole="header">
              Select Department
            </Text>
            <Pressable
              onPress={handleClose}
              hitSlop={6}
              style={styles.sheetCloseBtn}
              android_ripple={{ color: colors.slate200, borderless: true }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Close department picker"
            >
              <Feather name="x" size={16} color={BENTO_THEME.navy} />
            </Pressable>
          </View>

          <View style={styles.deptSearchBox}>
            <Feather name="search" size={15} color={BENTO_THEME.mintIcon} />
            <TextInput
              style={styles.deptSearchInput}
              value={departmentSearch}
              onChangeText={setDepartmentSearch}
              placeholder="Search departments..."
              placeholderTextColor={BENTO_THEME.slateLight}
              autoCapitalize="none"
              returnKeyType="search"
              accessible={true}
              accessibilityLabel="Search departments"
            />
            {departmentSearch.length > 0 && (
              <TouchableOpacity
                onPress={() => setDepartmentSearch("")}
                hitSlop={10}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
              >
                <Feather
                  name="x-circle"
                  size={15}
                  color={BENTO_THEME.slateLight}
                />
              </TouchableOpacity>
            )}
          </View>

          <FlatList
            data={filteredDepartments}
            keyExtractor={(item) => item.code}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.deptEmptyState}>
                <Feather
                  name="inbox"
                  size={22}
                  color={BENTO_THEME.slateLight}
                />
                <Text style={styles.deptEmptyText}>
                  No departments match "{departmentSearch.trim()}"
                </Text>
              </View>
            }
            renderItem={({ item: option }) => {
              const selected =
                normalizedSelected.length > 0 &&
                (option.name.toLowerCase() === normalizedSelected ||
                  option.code.toLowerCase() === normalizedSelected);
              return (
                <Pressable
                  style={({ pressed }) => [
                    styles.deptOptionRow,
                    selected && styles.deptOptionRowSelected,
                    pressed &&
                      Platform.OS === "ios" &&
                      styles.deptOptionRowPressed,
                  ]}
                  onPress={() => {
                    onSelectDepartment(option.name);
                    setDepartmentSearch("");
                    onClose();
                  }}
                  android_ripple={{
                    color: colors.navyAlpha08,
                    borderless: false,
                  }}
                  accessible={true}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${option.name} (${option.code})`}
                >
                  <View
                    style={[
                      styles.deptCodeBadge,
                      selected && styles.deptCodeBadgeSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.deptCodeText,
                        selected && styles.deptCodeTextSelected,
                      ]}
                    >
                      {option.code}
                    </Text>
                  </View>
                  <View style={styles.deptTextWrap}>
                    <Text
                      style={[
                        styles.deptNameText,
                        selected && styles.deptNameTextSelected,
                      ]}
                    >
                      {option.name}
                    </Text>
                    <Text style={styles.deptFacultyText}>{option.faculty}</Text>
                  </View>
                  {selected && (
                    <Feather
                      name="check"
                      size={16}
                      color={BENTO_THEME.mintIcon}
                    />
                  )}
                </Pressable>
              );
            }}
          />
        </View>
      </ModalKeyboardAvoidingView>
    </View>
  );

  if (renderInline) {
    if (!visible) return null;
    return <View style={localStyles.inlineRoot}>{content}</View>;
  }

  return (
    <Modal
      visible={nativeVisible}
      transparent={true}
      animationType="fade"
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      onRequestClose={handleClose}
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
