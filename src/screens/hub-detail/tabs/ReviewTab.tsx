import React, { useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  ReviewTabProps,
  BENTO,
  fontFamily,
  classifyReviewsError,
  resolveReviewPermissions,
  useReviewTab,
  ReviewMetricsCard,
  MyReviewCard,
  ReviewPromptCard,
  ReviewCard,
  ReviewFormModal,
  ConfigureReviewModal,
  DeleteReviewModal,
} from "../components/reviews";
import CourseHubSkeleton from "../components/course-hub-skeleton";

export default function ReviewTab({
  hubId,
  isTeacher = false,
  isAdmin = false,
  isArchived = false,
  myRole,
  readOnly = false,
  canManage = false,
  canSubmit = true,
}: ReviewTabProps) {
  const insets = useSafeAreaInsets();
  const {
    allReviews,
    otherReviews,
    averageRating,
    totalReviews,
    ratingDistribution,
    isReviewOpen,
    reviewQuestions,
    hasSubmitted,
    myReview,
    isLoading,
    isError,
    error,
    isOffline,
    isRefetching,
    handleRefresh,

    // Student Review Form Modal
    isSubmitModalVisible,
    isEditMode,
    rating,
    setRating,
    comment,
    setComment,
    answers,
    setAnswers,
    isFormSubmitting,
    handleOpenCreateModal,
    handleOpenEditModal,
    handleCloseSubmitModal,
    handleSubmitOrEditReview,

    // Teacher Settings Modal
    isSettingsModalVisible,
    settingsOpen,
    setSettingsOpen,
    customQuestions,
    newQuestionText,
    setNewQuestionText,
    isSavingSettings,
    handleOpenSettingsModal,
    handleCloseSettingsModal,
    handleSaveSettings,
    handleAddQuestion,
    handleRemoveQuestion,

    // Delete Modal
    isDeleteModalVisible,
    setIsDeleteModalVisible,
    isDeletingReview,
    handleDeleteReview,
  } = useReviewTab({ hubId });

  const permissions = useMemo(
    () =>
      resolveReviewPermissions({
        myRole,
        isTeacher,
        isAdmin,
        isArchived: Boolean(isArchived || readOnly),
        isReviewOpen,
      }),
    [myRole, isTeacher, isAdmin, isArchived, readOnly, isReviewOpen],
  );

  const canConfigure = Boolean(canManage && permissions.canConfigureSettings);
  const showAllReviewsFeed = permissions.effectiveIsTeacher || permissions.isAdmin;
  const displayedReviews = showAllReviewsFeed ? allReviews : otherReviews;
  const showStudentControls = Boolean(canSubmit && permissions.canShowStudentActions);
  const errorInfo = isError ? classifyReviewsError(error) : null;

  return (
    <View style={styles.container}>
      {isError && allReviews.length === 0 && !myReview && errorInfo ? (
        <View style={styles.errorContainer}>
          <View style={styles.errorIconBox}>
            <Feather
              name={isOffline ? "wifi-off" : "alert-circle"}
              size={28}
              color="#dc2626"
            />
          </View>
          <Text style={styles.errorTitle}>{errorInfo.title}</Text>
          <Text style={styles.errorSubtitle}>{errorInfo.message}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={handleRefresh}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Retry loading evaluations"
          >
            <Feather name="refresh-cw" size={14} color="#ffffff" style={{ marginRight: 6 }} />
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={displayedReviews}
          keyExtractor={(item) => item.id}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={5}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom + 32, 56) },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={handleRefresh}
              tintColor="#0f172a"
            />
          }
          ListHeaderComponent={
            <>
              {/* 1. TOP METRICS & EVALUATION STATUS BENTO */}
              <ReviewMetricsCard
                isTeacher={showAllReviewsFeed}
                canConfigure={canConfigure}
                isReviewOpen={isReviewOpen}
                averageRating={averageRating}
                totalReviews={totalReviews}
                ratingDistribution={ratingDistribution}
                onOpenSettings={handleOpenSettingsModal}
              />

              {/* 2. STUDENT ACTIONS & PINNED "YOUR REVIEW" CARD */}
              {showStudentControls && (
                <View style={styles.studentSection}>
                  {hasSubmitted || myReview ? (
                    myReview ? (
                      <MyReviewCard
                        myReview={myReview}
                        reviewQuestions={reviewQuestions}
                        canEdit={permissions.canEditMyReview}
                        canDelete={permissions.canDeleteMyReview}
                        onEdit={handleOpenEditModal}
                        onDelete={() => setIsDeleteModalVisible(true)}
                      />
                    ) : null
                  ) : (
                    <ReviewPromptCard
                      isReviewOpen={permissions.canCreateReview}
                      onOpenCreate={handleOpenCreateModal}
                    />
                  )}
                </View>
              )}

              {/* 3. PEER REVIEWS SECTION HEADER */}
              <View style={styles.feedHeaderRow}>
                <Text style={styles.feedHeading}>
                  {showAllReviewsFeed
                    ? `Student Feedback (${allReviews.length})`
                    : `Peer Feedback (${otherReviews.length})`}
                </Text>
                <Text style={styles.feedSubheading}>Anonymous & randomized</Text>
              </View>
            </>
          }
          renderItem={({ item }) => (
            <ReviewCard item={item} reviewQuestions={reviewQuestions} />
          )}
          ListEmptyComponent={
            isLoading ? (
              <CourseHubSkeleton variant="review" />
            ) : (
              <View style={styles.emptyContainer}>
                <View style={styles.emptyIconBox}>
                  <Feather name="message-square" size={28} color="#94a3b8" />
                </View>
                <Text style={styles.emptyTitle}>No Reviews Yet</Text>
                <Text style={styles.emptySubtitle}>
                  {showAllReviewsFeed
                    ? "When students complete course evaluation, aggregated anonymous feedback will appear here in random order."
                    : "No other student reviews have been shared yet. Your feedback helps build the community!"}
                </Text>
              </View>
            )
          }
        />
      )}

      {/* 4. STUDENT SUBMIT / EDIT MODAL */}
      {showStudentControls && (
        <ReviewFormModal
          isVisible={isSubmitModalVisible}
          isEditMode={isEditMode}
          rating={rating}
          setRating={setRating}
          comment={comment}
          setComment={setComment}
          answers={answers}
          setAnswers={setAnswers}
          reviewQuestions={reviewQuestions}
          isSubmitting={isFormSubmitting}
          onClose={handleCloseSubmitModal}
          onSubmit={handleSubmitOrEditReview}
        />
      )}

      {/* 5. TEACHER CONFIGURE MODAL (ACTIVE TEACHER ONLY) */}
      {canConfigure && (
        <ConfigureReviewModal
          isVisible={isSettingsModalVisible}
          settingsOpen={settingsOpen}
          setSettingsOpen={setSettingsOpen}
          customQuestions={customQuestions}
          newQuestionText={newQuestionText}
          setNewQuestionText={setNewQuestionText}
          isSaving={isSavingSettings}
          onAddQuestion={handleAddQuestion}
          onRemoveQuestion={handleRemoveQuestion}
          onClose={handleCloseSettingsModal}
          onSave={handleSaveSettings}
        />
      )}

      {/* 6. DELETE REVIEW CONFIRMATION MODAL */}
      {permissions.canDeleteMyReview && (
        <DeleteReviewModal
          isVisible={isDeleteModalVisible}
          isDeleting={isDeletingReview}
          onClose={() => {
            if (!isDeletingReview) setIsDeleteModalVisible(false);
          }}
          onDelete={handleDeleteReview}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BENTO.canvas,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 40,
  },
  studentSection: {
    marginBottom: 16,
  },
  feedHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    marginTop: 4,
    paddingHorizontal: 4,
  },
  feedHeading: {
    fontFamily,
    fontSize: 14,
    fontWeight: "800",
    color: "#0f172a",
  },
  feedSubheading: {
    fontFamily,
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
  },
  emptyContainer: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 30,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(15, 23, 42, 0.06)",
    marginTop: 8,
    ...BENTO.shadow,
  },
  emptyIconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "#f8fafc",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emptyTitle: {
    fontFamily,
    fontSize: 15,
    fontWeight: "800",
    color: "#0f172a",
    marginBottom: 4,
  },
  emptySubtitle: {
    fontFamily,
    fontSize: 12,
    color: "#64748b",
    textAlign: "center",
    lineHeight: 18,
    paddingHorizontal: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  errorIconBox: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#fef2f2",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  errorTitle: {
    fontFamily,
    fontSize: 17,
    fontWeight: "800",
    color: "#0f172a",
    marginBottom: 6,
    textAlign: "center",
  },
  errorSubtitle: {
    fontFamily,
    fontSize: 13,
    color: "#64748b",
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 18,
  },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0f172a",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 9999,
  },
  retryBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: "#ffffff",
  },
});
