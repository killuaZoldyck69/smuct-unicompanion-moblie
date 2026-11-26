import React, { useEffect, useRef } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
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
import { colors } from "@/theme/colors";
import type { AssessmentData, AssessmentSubmission } from "./types";
import { bulkGradingStyles as styles } from "./bulk-grading/styles";
import { BulkQuickActionsMenu } from "./bulk-grading/BulkQuickActionsMenu";
import { BulkStudentGradeCard } from "./bulk-grading/BulkStudentGradeCard";
import { useBulkGrading } from "./bulk-grading/useBulkGrading";
import type { BulkGradeEntry, BulkHubMember } from "./bulk-grading/types";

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

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      presentationStyle={Platform.OS === "ios" ? "pageSheet" : "fullScreen"}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      onRequestClose={onClose}
    >
      <ExpoStatusBar style="dark" />
      <SafeAreaView style={styles.safeContainer} edges={["top", "bottom"]}>
        <View style={styles.headerBar}>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={onClose}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Close bulk mark modal"
          >
            <Feather name="x" size={20} color="#0f172a" />
          </TouchableOpacity>

          <View style={styles.headerCenterCol}>
            <View style={styles.headerTitleRow}>
              <Feather
                name="layers"
                size={16}
                color="#2563eb"
                style={{ marginRight: 6 }}
              />
              <Text style={styles.headerTitleText}>Bulk Mark Input</Text>
            </View>
            <Text style={styles.headerSubtitleText} numberOfLines={1}>
              {assessment.title} • Max Marks: {assessment.totalMarks}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.quickActionTriggerBtn}
            onPress={() => setShowQuickActionMenu((prev) => !prev)}
            activeOpacity={0.7}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Quick actions menu"
          >
            <Feather name="more-vertical" size={20} color="#475569" />
          </TouchableOpacity>
        </View>

        {showQuickActionMenu && (
          <BulkQuickActionsMenu
            totalMarks={assessment.totalMarks}
            isOffline={isOffline}
            isConfirmingReset={isConfirmingReset}
            onFillFullMarks={() => handleFillUngraded(assessment.totalMarks)}
            onFillMissingZero={handleFillMissingWithZero}
            onResetChanges={handleResetChanges}
          />
        )}

        <View style={styles.searchSection}>
          <View style={styles.searchBox}>
            <Feather
              name="search"
              size={16}
              color="#94a3b8"
              style={{ marginRight: 8 }}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search student by name or ID..."
              placeholderTextColor="#94a3b8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              clearButtonMode="while-editing"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearchQuery("")}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather name="x-circle" size={16} color="#94a3b8" />
              </TouchableOpacity>
            )}
          </View>
        </View>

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
                    style={[styles.pillText, selected && styles.pillTextActive]}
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
          style={styles.keyboardContainer}
          keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
        >
          <FlatList
            data={filteredStudents}
            keyExtractor={(st) => st.studentId}
            style={styles.listScrollView}
            contentContainerStyle={styles.listScrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={true}
            initialNumToRender={10}
            maxToRenderPerBatch={10}
            windowSize={5}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Feather name="search" size={36} color="#cbd5e1" />
                <Text style={styles.emptyTitle}>No Students Found</Text>
                <Text style={styles.emptySubtitle}>
                  No students matched your search or selected filter.
                </Text>
              </View>
            }
            renderItem={({ item, index }) => {
              const currentGrade = gradesState[item.studentId] || {
                marks: "",
                feedback: "",
              };
              return (
                <BulkStudentGradeCard
                  item={item}
                  index={index}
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
            }}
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
              <Text style={styles.bottomStatsSubtitle}>
                {modifiedEntries.length > 0
                  ? `${modifiedEntries.length} student${modifiedEntries.length > 1 ? "s" : ""} modified`
                  : "All marks up to date"}
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.saveAllBtn,
                (modifiedEntries.length === 0 ||
                  invalidEntriesCount > 0 ||
                  isPending) &&
                  styles.saveAllBtnDisabled,
              ]}
              onPress={handleSaveAll}
              disabled={
                modifiedEntries.length === 0 ||
                invalidEntriesCount > 0 ||
                isPending
              }
              activeOpacity={0.8}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Save all bulk marks"
            >
              {isPending ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Feather
                    name="check"
                    size={16}
                    color="#ffffff"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.saveAllBtnText}>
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
  );
};
