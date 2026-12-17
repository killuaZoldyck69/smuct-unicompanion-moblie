import React, { useCallback, useEffect, useRef } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { toastConfig } from "@/components/ui/toast-config";
import { ModalKeyboardAvoidingView } from "@/components/ui/modal-keyboard-avoider";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { colors } from "@/theme/colors";
import type { AssessmentData, AssessmentSubmission } from "./types";
import { bulkGradingStyles as styles } from "./bulk-grading/styles";
import { BulkQuickActionsMenu } from "./bulk-grading/BulkQuickActionsMenu";
import { BulkStudentGradeCard } from "./bulk-grading/BulkStudentGradeCard";
import { useBulkGrading } from "./bulk-grading/useBulkGrading";
import type {
  BulkGradeEntry,
  BulkHubMember,
  BulkStudentRowItem,
} from "./bulk-grading/types";

const bulkStudentKeyExtractor = (st: BulkStudentRowItem) => st.studentId;

export type { BulkGradeEntry };

interface BulkGradingModalProps {
  isVisible: boolean;
  onClose: () => void;
  assessment: AssessmentData;
  submissions: AssessmentSubmission[];
  hubMembers?: BulkHubMember[];
  isOffline?: boolean;
  isPending: boolean;
  onSaveBulk: (grades: BulkGradeEntry[]) => Promise<void> | void;
}

export const BulkGradingModal: React.FC<BulkGradingModalProps> = ({
  isVisible,
  onClose,
  assessment,
  submissions,
  hubMembers = [],
  isOffline = false,
  isPending,
  onSaveBulk,
}) => {
  const insets = useSafeAreaInsets();
  const hasInitializedRef = useRef(false);

  useModalStatusBar(isVisible, "dark-content", "dark-content");
  const nativeVisible = useStatusBarSyncedModalVisible(isVisible);

  const {
    searchQuery,
    setSearchQuery,
    activeTab,
    setActiveTab,
    gradesState,
    expandedStudentId,
    showQuickActionMenu,
    setShowQuickActionMenu,
    isConfirmingReset,
    allStudents,
    filteredStudents,
    filterTabs,
    modifiedEntries,
    invalidEntriesCount,
    totalGradedCount,
    ungradedCount,
    missingCount,
    initializeGrades,
    handleMarksChange,
    handleFeedbackChange,
    handleApplyPresetFeedback,
    handleToggleExpand,
    handleFillUngraded,
    handleFillMissingWithZero,
    handleResetChanges,
    handleSaveAll,
  } = useBulkGrading({
    assessment,
    submissions,
    hubMembers,
    isOffline,
    isPending,
    onClose,
    onSaveBulk,
  });

  // Initialize once per modal open so background refetches never overwrite unsaved edits.
  useEffect(() => {
    if (!isVisible) {
      hasInitializedRef.current = false;
      return;
    }
    if (hasInitializedRef.current) return;
    hasInitializedRef.current = true;
    initializeGrades();
  }, [isVisible, initializeGrades]);

  const progressPercent =
    allStudents.length > 0
      ? Math.round((totalGradedCount / allStudents.length) * 100)
      : 0;
  const hasUnsavedChanges =
    modifiedEntries.length > 0 || invalidEntriesCount > 0;
  const saveDisabled =
    modifiedEntries.length === 0 || invalidEntriesCount > 0 || isPending;

  const renderStudentItem = useCallback(
    ({ item }: { item: BulkStudentRowItem }) => {
      const currentGrade = gradesState[item.studentId] || {
        marks: "",
        feedback: "",
      };
      return (
        <BulkStudentGradeCard
          item={item}
          totalMarks={assessment.totalMarks}
          isOffline={isOffline}
          marksVal={currentGrade.marks}
          feedbackVal={currentGrade.feedback}
          isExpanded={expandedStudentId === item.studentId}
          onChangeMarks={handleMarksChange}
          onChangeFeedback={handleFeedbackChange}
          onApplyPresetFeedback={handleApplyPresetFeedback}
          onToggleExpand={handleToggleExpand}
        />
      );
    },
    [
      assessment.totalMarks,
      expandedStudentId,
      gradesState,
      handleApplyPresetFeedback,
      handleFeedbackChange,
      handleMarksChange,
      handleToggleExpand,
      isOffline,
    ],
  );

  return (
    <>
      {isVisible && (
        <>
          <ExpoStatusBar style="dark" />
          <StatusBar
            barStyle="dark-content"
            backgroundColor="transparent"
            translucent={true}
          />
        </>
      )}
      <Modal
        visible={nativeVisible}
        animationType="slide"
        presentationStyle={Platform.OS === "ios" ? "pageSheet" : "fullScreen"}
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        onRequestClose={onClose}
      >
        <SafeAreaView
          style={styles.safeContainer}
          edges={["top"]}
          accessibilityViewIsModal={true}
        >
          <View style={styles.headerBar}>
            <View style={styles.headerCenterCol}>
              <View style={styles.headerTitleRow}>
                <View style={styles.headerIconBadge}>
                  <Feather
                    name="layers"
                    size={14}
                    color={colors.semantic.blue.accent}
                  />
                </View>
                <Text style={styles.headerTitleText}>Bulk Mark Input</Text>
              </View>
              <Text style={styles.headerSubtitleText} numberOfLines={1}>
                {assessment.title} • Max Marks: {assessment.totalMarks}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.closeBtn}
              onPress={onClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Close bulk mark modal"
            >
              <Feather name="x" size={19} color={colors.navyInk} />
            </TouchableOpacity>
          </View>

          <View style={styles.searchSection}>
            <View style={styles.searchBox}>
              <Feather name="search" size={16} color={colors.slate400} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search student by name or ID..."
                placeholderTextColor={colors.slate400}
                value={searchQuery}
                onChangeText={setSearchQuery}
                clearButtonMode="while-editing"
                accessibilityLabel="Search students by name or ID"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearchQuery("")}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Clear student search"
                >
                  <Feather name="x-circle" size={16} color={colors.slate400} />
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              style={[
                styles.quickActionTriggerBtn,
                showQuickActionMenu && styles.quickActionTriggerBtnActive,
              ]}
              onPress={() => setShowQuickActionMenu((prev) => !prev)}
              activeOpacity={0.75}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Batch quick actions menu"
              accessibilityState={{ expanded: showQuickActionMenu }}
            >
              <Feather
                name="more-vertical"
                size={19}
                color={showQuickActionMenu ? colors.white : colors.slate700}
              />
            </TouchableOpacity>
          </View>

          {showQuickActionMenu && (
            <BulkQuickActionsMenu
              totalMarks={assessment.totalMarks}
              ungradedCount={ungradedCount}
              missingCount={missingCount}
              modifiedCount={modifiedEntries.length}
              hasUnsavedChanges={hasUnsavedChanges}
              isOffline={isOffline}
              isConfirmingReset={isConfirmingReset}
              onFillFullMarks={() => handleFillUngraded(assessment.totalMarks)}
              onFillMissingZero={handleFillMissingWithZero}
              onResetChanges={handleResetChanges}
              onClose={() => setShowQuickActionMenu(false)}
            />
          )}

          <View style={styles.filterPillsRow} accessibilityRole="tablist">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterPillsContent}
            >
              {filterTabs.map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <Pressable
                    key={tab.id}
                    style={[styles.pill, selected && styles.pillActive]}
                    hitSlop={4}
                    android_ripple={{
                      color: selected
                        ? colors.whiteAlpha20
                        : colors.navyAlpha08,
                      borderless: false,
                    }}
                    onPress={() => setActiveTab(tab.id)}
                    accessible
                    accessibilityRole="tab"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`${tab.label} filter, ${tab.count}`}
                  >
                    <Text
                      style={[
                        styles.pillText,
                        selected && styles.pillTextActive,
                      ]}
                      maxFontSizeMultiplier={1.2}
                    >
                      {tab.label} ({tab.count})
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <ModalKeyboardAvoidingView
            enabled={isVisible}
            statusBarTranslucent={true}
            style={styles.keyboardContainer}
            keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
          >
            <FlatList
              data={filteredStudents}
              keyExtractor={bulkStudentKeyExtractor}
              style={styles.listScrollView}
              contentContainerStyle={styles.listScrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={true}
              initialNumToRender={10}
              maxToRenderPerBatch={10}
              windowSize={5}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Feather name="search" size={36} color={colors.slate300} />
                  <Text style={styles.emptyTitle}>No Students Found</Text>
                  <Text style={styles.emptySubtitle}>
                    No students matched your search or selected filter.
                  </Text>
                </View>
              }
              renderItem={renderStudentItem}
            />

            <View
              style={[
                styles.bottomDockedBar,
                { paddingBottom: Math.max(insets.bottom, 14) },
              ]}
            >
              <View style={styles.bottomStatsCol}>
                <Text style={styles.bottomStatsTitle}>
                  {totalGradedCount} of {allStudents.length} Graded
                </Text>
                <Text
                  style={[
                    styles.bottomStatsSubtitle,
                    modifiedEntries.length > 0 &&
                      styles.bottomStatsSubtitleDirty,
                    invalidEntriesCount > 0 && styles.bottomStatsSubtitleError,
                  ]}
                >
                  {invalidEntriesCount > 0
                    ? `${invalidEntriesCount} invalid mark${invalidEntriesCount > 1 ? "s" : ""} — fix to save`
                    : modifiedEntries.length > 0
                      ? `${modifiedEntries.length} student${modifiedEntries.length > 1 ? "s" : ""} modified`
                      : "All marks up to date"}
                </Text>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${progressPercent}%` },
                    ]}
                  />
                </View>
              </View>

              <TouchableOpacity
                style={[
                  styles.saveAllBtn,
                  saveDisabled && styles.saveAllBtnDisabled,
                ]}
                onPress={handleSaveAll}
                disabled={saveDisabled}
                activeOpacity={0.8}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Save all bulk marks"
                accessibilityState={{ disabled: saveDisabled, busy: isPending }}
              >
                {isPending ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <>
                    <Feather
                      name="check"
                      size={16}
                      color={saveDisabled ? colors.slate600 : colors.white}
                    />
                    <Text
                      style={[
                        styles.saveAllBtnText,
                        saveDisabled && styles.saveAllBtnTextDisabled,
                      ]}
                    >
                      Save{" "}
                      {modifiedEntries.length > 0
                        ? `(${modifiedEntries.length})`
                        : "Grades"}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </ModalKeyboardAvoidingView>
        </SafeAreaView>
        {isVisible && (
          <Toast config={toastConfig} topOffset={Math.max(insets.top + 8, 44)} />
        )}
      </Modal>
    </>
  );
};
