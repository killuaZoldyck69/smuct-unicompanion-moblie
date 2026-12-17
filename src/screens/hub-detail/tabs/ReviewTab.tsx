import React, { useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/theme/colors";

import {
  ReviewItem,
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

const reviewKeyExtractor = (item: ReviewItem) => item.id;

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
  const errorInfo = isError ? classifyReviewsError(error, isOffline) : null;

  const handleOpenDeleteModal = useCallback(() => {
    setIsDeleteModalVisible(true);
  }, [setIsDeleteModalVisible]);

  const handleCloseDeleteModal = useCallback(() => {
    if (!isDeletingReview) setIsDeleteModalVisible(false);
  }, [isDeletingReview, setIsDeleteModalVisible]);

  const renderReviewItem = useCallback(
    ({ item }: { item: ReviewItem }) => (
      <ReviewCard item={item} reviewQuestions={reviewQuestions} />
    ),
    [reviewQuestions],
  );

  return (
    <View style={styles.container}>
      {isLoading ? (
        <CourseHubSkeleton variant="review" />
      ) : isError && allReviews.length === 0 && !myReview && errorInfo ? (
        <View style={styles.errorContainer}>
          <View style={styles.errorIconBox}>
            <Feather
              name={isOffline ? "wifi-off" : "alert-circle"}
              size={28}
              color={colors.semantic.red.accent}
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
            <Feather name="refresh-cw" size={14} color={colors.white} style={{ marginRight: 6 }} />
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={displayedReviews}
          keyExtractor={reviewKeyExtractor}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={5}
          removeClippedSubviews={Platform.OS === "android"}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom + 32, 56) },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={handleRefresh}
              colors={[colors.navyDeep]}
              progressBackgroundColor={colors.white}
              tintColor={colors.navyDeep}
            />
          }
          ListHeaderComponent={
            <>
              {errorInfo && (allReviews.length > 0 || Boolean(myReview)) ? (
                <View style={styles.refreshErrorBanner} accessibilityRole="alert">
                  <Text style={styles.refreshErrorText} numberOfLines={2}>
                    {errorInfo.message}
                  </Text>
                  <TouchableOpacity
                    style={styles.refreshRetryBtn}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    onPress={handleRefresh}
                    accessibilityRole="button"
                    accessibilityLabel="Retry refreshing evaluations"
                  >
                    <Text style={styles.refreshRetryText}>Retry</Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              <ReviewMetricsCard
                isTeacher={showAllReviewsFeed}
                canConfigure={canConfigure}
                isReviewOpen={isReviewOpen}
                averageRating={averageRating}
                totalReviews={totalReviews}
                ratingDistribution={ratingDistribution}
                onOpenSettings={handleOpenSettingsModal}
              />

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
                        onDelete={handleOpenDeleteModal}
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
          renderItem={renderReviewItem}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconBox}>
                <Feather name="message-square" size={28} color={colors.slate400} />
              </View>
              <Text style={styles.emptyTitle}>No Reviews Yet</Text>
              <Text style={styles.emptySubtitle}>
                {showAllReviewsFeed
                  ? "When students complete course evaluation, aggregated anonymous feedback will appear here in random order."
                  : "No other student reviews have been shared yet. Your feedback helps build the community!"}
              </Text>
            </View>
          }
        />
      )}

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

      {permissions.canDeleteMyReview && (
        <DeleteReviewModal
          isVisible={isDeleteModalVisible}
          isDeleting={isDeletingReview}
          onClose={handleCloseDeleteModal}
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
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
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
    color: colors.navyInk,
  },
  feedSubheading: {
    fontFamily,
    fontSize: 11,
    color: colors.slate500,
    fontWeight: "600",
  },
  refreshErrorBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.red.tint,
    borderWidth: 1,
    borderColor: colors.semantic.red.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 12,
  },
  refreshErrorText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    color: colors.semantic.red.darkText,
    marginRight: 8,
  },
  refreshRetryBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: colors.semantic.red.softBorder,
  },
  refreshRetryText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: colors.semantic.red.darkText,
  },
  emptyContainer: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 30,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.navyAlpha06,
    marginTop: 8,
    ...BENTO.shadow,
  },
  emptyIconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.slate50,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emptyTitle: {
    fontFamily,
    fontSize: 15,
    fontWeight: "800",
    color: colors.navyInk,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontFamily,
    fontSize: 12,
    color: colors.slate500,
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
    backgroundColor: colors.semantic.red.tint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  errorTitle: {
    fontFamily,
    fontSize: 17,
    fontWeight: "800",
    color: colors.navyInk,
    marginBottom: 6,
    textAlign: "center",
  },
  errorSubtitle: {
    fontFamily,
    fontSize: 13,
    color: colors.slate500,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 18,
  },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 46,
    backgroundColor: colors.navyInk,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 9999,
  },
  retryBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.white,
  },
});
