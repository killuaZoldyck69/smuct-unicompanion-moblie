import React, { useCallback, useMemo } from "react";
import {
  FlatList,
  ListRenderItemInfo,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Image } from "expo-image";
import { Redirect } from "expo-router";
import { Feather } from "@expo/vector-icons";

import { ModalKeyboardAvoidingView } from "@/components/ui/modal-keyboard-avoider";
import { CGPA_THEME, fontFamily, titleFontFamily } from "./constants";
import { CourseEntry, MAX_COURSES } from "./utils";
import { useCgpaCalculator } from "./hooks/use-cgpa-calculator";
import { AutoFillBanner } from "./components/auto-fill-banner";
import { CGPAHeroCard } from "./components/cgpa-hero-card";
import { CgpaConfirmModal } from "./components/cgpa-confirm-modal";
import { CgpaSkeleton } from "./components/cgpa-skeleton";
import { CourseEntryCard } from "./components/course-entry-card";
import { GradePickerModal } from "./components/grade-picker-modal";
import { GradeScaleModal } from "./components/grade-scale-modal";
import { PreviousCgpaCard } from "./components/previous-cgpa-card";

export function CGPACalculator() {
  const insets = useSafeAreaInsets();
  const {
    listRef,
    isNonStudent,
    isHydratingDraft,
    isOffline,
    isAutoFilling,
    courses,
    canDelete,
    isAtCourseLimit,
    previousInput,
    isPreviousExpanded,
    cgpaResult,
    activePickerCourseId,
    activePickerGrade,
    isScaleModalVisible,
    pendingConfirm,
    setActivePickerCourseId,
    addCourseRow,
    removeCourseRow,
    updateCourse,
    handleAutoFill,
    handleClearAll,
    handleTogglePrevious,
    handleChangePrevious,
    handleResetPrevious,
    handleSelectGrade,
    handleClosePicker,
    handleOpenScale,
    handleCloseScale,
    handleCancelConfirm,
    handleConfirmAction,
  } = useCgpaCalculator();

  const keyExtractor = useCallback((item: CourseEntry) => item.id, []);

  const renderCourseItem = useCallback(
    ({ item, index }: ListRenderItemInfo<CourseEntry>) => (
      <View style={styles.centeredItem}>
        <CourseEntryCard
          course={item}
          index={index}
          canDelete={canDelete}
          onUpdate={updateCourse}
          onRemove={removeCourseRow}
          onOpenGradePicker={setActivePickerCourseId}
        />
      </View>
    ),
    [canDelete, removeCourseRow, setActivePickerCourseId, updateCourse],
  );

  const listHeader = useMemo(() => {
    if (isHydratingDraft) {
      return <CgpaSkeleton />;
    }

    return (
      <View style={styles.centeredItem}>
        <CGPAHeroCard result={cgpaResult} />

        <PreviousCgpaCard
          expanded={isPreviousExpanded}
          value={previousInput}
          errorMessage={cgpaResult.previousInputError}
          onToggleExpanded={handleTogglePrevious}
          onChangeValue={handleChangePrevious}
          onReset={handleResetPrevious}
        />

        <AutoFillBanner
          isOffline={isOffline}
          isAutoFilling={isAutoFilling}
          onAutoFill={handleAutoFill}
          onClearAll={handleClearAll}
        />
      </View>
    );
  }, [
    cgpaResult,
    handleAutoFill,
    handleChangePrevious,
    handleClearAll,
    handleResetPrevious,
    handleTogglePrevious,
    isAutoFilling,
    isHydratingDraft,
    isOffline,
    isPreviousExpanded,
    previousInput,
  ]);

  const listFooter = useMemo(() => {
    if (isHydratingDraft) {
      return null;
    }

    return (
      <View style={styles.centeredItem}>
        <Pressable
          style={({ pressed }) => [
            styles.addCourseOutlineBtn,
            isAtCourseLimit && styles.addCourseDisabled,
            pressed && !isAtCourseLimit && styles.pressed,
          ]}
          android_ripple={{ color: CGPA_THEME.ripple, borderless: false }}
          onPress={addCourseRow}
          accessible={true}
          accessibilityRole="button"
          accessibilityState={{ disabled: isAtCourseLimit }}
          accessibilityLabel={
            isAtCourseLimit
              ? `Course limit of ${MAX_COURSES} reached`
              : "Add another course"
          }
        >
          <Feather
            name="plus"
            size={18}
            color={
              isAtCourseLimit
                ? CGPA_THEME.subtleText
                : CGPA_THEME.primaryBlueDark
            }
          />
          <Text
            maxFontSizeMultiplier={1.25}
            style={[
              styles.addCourseOutlineBtnText,
              isAtCourseLimit && styles.addCourseDisabledText,
            ]}
          >
            {isAtCourseLimit
              ? `Limit Reached (${MAX_COURSES})`
              : "Add Another Course"}
          </Text>
        </Pressable>
      </View>
    );
  }, [addCourseRow, isAtCourseLimit, isHydratingDraft]);

  if (isNonStudent) {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <SafeAreaView style={styles.safeContainer} edges={["top"]}>
      <StatusBar style="dark" />
      <ModalKeyboardAvoidingView style={styles.flexOne}>
        <View style={styles.header}>
          <View style={styles.headerTitlesContainer}>
            <Text
              maxFontSizeMultiplier={1.25}
              style={styles.screenTitle}
              accessibilityRole="header"
            >
              CGPA Calculator
            </Text>
            <Text maxFontSizeMultiplier={1.25} style={styles.screenSubtitle}>
              Estimate your semester results
            </Text>
          </View>

          <View style={styles.headerRightContainer}>
            <View
              style={styles.headerIllustrationWrap}
              pointerEvents="none"
              importantForAccessibility="no-hide-descendants"
            >
              <Image
                source={require("@/assets/header-bg-images/cgpa-calculator-bg.png")}
                style={styles.headerIllustration}
                contentFit="contain"
                accessible={false}
              />
            </View>

            <Pressable
              onPress={handleOpenScale}
              hitSlop={4}
              android_ripple={{ color: CGPA_THEME.ripple, borderless: false }}
              style={({ pressed }) => [
                styles.headerIconButton,
                pressed && styles.pressed,
              ]}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="View official grading scale"
            >
              <Feather
                name="help-circle"
                size={20}
                color={CGPA_THEME.deepNavy}
              />
            </Pressable>
          </View>
        </View>

        <FlatList
          ref={listRef}
          data={isHydratingDraft ? [] : courses}
          keyExtractor={keyExtractor}
          renderItem={renderCourseItem}
          ListHeaderComponent={listHeader}
          ListFooterComponent={listFooter}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: insets.bottom > 0 ? insets.bottom + 120 : 130 },
          ]}
          initialNumToRender={6}
          maxToRenderPerBatch={6}
          windowSize={5}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        />

        <GradePickerModal
          visible={!!activePickerCourseId}
          selectedGrade={activePickerGrade}
          onSelectGrade={handleSelectGrade}
          onClose={handleClosePicker}
        />

        <GradeScaleModal
          visible={isScaleModalVisible}
          onClose={handleCloseScale}
        />

        <CgpaConfirmModal
          visible={pendingConfirm !== null}
          title={
            pendingConfirm?.type === "clear"
              ? "Clear All Courses?"
              : "Replace Current Courses?"
          }
          message={
            pendingConfirm?.type === "clear"
              ? "This will reset all entered courses, grades, and previous CGPA inputs."
              : "Replace your current list with courses from your active hubs? Matching course grades will be preserved."
          }
          confirmLabel={
            pendingConfirm?.type === "clear" ? "Clear All" : "Replace"
          }
          tone={pendingConfirm?.type === "clear" ? "destructive" : "primary"}
          onCancel={handleCancelConfirm}
          onConfirm={handleConfirmAction}
        />
      </ModalKeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: CGPA_THEME.background,
  },
  flexOne: {
    flex: 1,
  },
  header: {
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: CGPA_THEME.background,
  },
  headerTitlesContainer: {
    flex: 1,
    minWidth: 0,
    paddingRight: 8,
  },
  headerRightContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headerIllustrationWrap: {
    width: 72,
    height: 54,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },
  headerIllustration: {
    width: 72,
    height: 54,
    opacity: 0.85,
  },
  headerIconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: CGPA_THEME.white,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: CGPA_THEME.borderColor,
    overflow: "hidden",
  },
  screenTitle: {
    fontFamily: titleFontFamily,
    fontSize: 24,
    fontWeight: "800",
    color: CGPA_THEME.deepNavy,
    letterSpacing: -0.4,
    lineHeight: 30,
  },
  screenSubtitle: {
    fontFamily,
    fontSize: 13,
    color: CGPA_THEME.subtleText,
    marginTop: 4,
    fontWeight: "500",
    lineHeight: 18,
    letterSpacing: -0.1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 6,
  },
  centeredItem: {
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
  },
  addCourseOutlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: CGPA_THEME.white,
    borderWidth: 1.5,
    borderColor: CGPA_THEME.primaryBlueDark,
    borderRadius: 16,
    minHeight: 50,
    marginTop: 4,
    marginBottom: 20,
    overflow: "hidden",
  },
  addCourseDisabled: {
    backgroundColor: CGPA_THEME.disabledSurface,
    borderColor: CGPA_THEME.disabledBorder,
  },
  addCourseOutlineBtnText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: CGPA_THEME.primaryBlueDark,
    includeFontPadding: false,
  },
  addCourseDisabledText: {
    color: CGPA_THEME.subtleText,
  },
  pressed: {
    opacity: 0.82,
  },
});
