import React, { useCallback } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/theme/colors";
import { fontFamily, titleFontFamily } from "@/theme/typography";
import type { CourseHubDetails, HubAnnouncementItem } from "@/features/hubs/types";
import AnnouncementCard from "../components/announcement-card";
import CreateAnnouncementModal from "../components/create-announcement-modal";
import DeleteAnnouncementModal from "../components/delete-announcement-modal";
import CourseHubSkeleton from "../components/course-hub-skeleton";
import { useStreamActions } from "../components/stream/useStreamActions";

interface StreamTabProps {
  hubId: string;
  canManage: boolean;
  canPostAnnouncement?: boolean;
  currentUserId?: string;
  myRole?: string;
  isTeacher?: boolean;
  isCR?: boolean;
  isArchived?: boolean;
  isAdmin?: boolean;
  hubDetails?: CourseHubDetails | null;
}

const keyExtractor = (item: HubAnnouncementItem) => item.id;

export default function StreamTab({
  hubId,
  canManage,
  canPostAnnouncement,
  currentUserId,
  myRole,
  isTeacher,
  isCR,
  isArchived = false,
  isAdmin = false,
  hubDetails,
}: StreamTabProps) {
  const insets = useSafeAreaInsets();
  const stream = useStreamActions({
    hubId,
    canManage,
    canPostAnnouncement,
    currentUserId,
    myRole,
    isTeacher,
    isCR,
    isArchived,
    isAdmin,
    hubDetails,
  });

  const renderAnnouncementItem = useCallback(
    ({ item }: { item: HubAnnouncementItem }) => (
      <AnnouncementCard
        item={item}
        currentUserId={currentUserId}
        myRole={myRole}
        isTeacher={stream.permissions.effectiveIsTeacher}
        isCR={stream.permissions.effectiveIsCR}
        isArchived={stream.effectiveArchived}
        isAdmin={isAdmin}
        onAddComment={stream.handleAddComment}
        onEditComment={stream.handleEditComment}
        onDeleteComment={stream.handleDeleteComment}
        isAddingComment={stream.isCommentBusy}
        onEditPress={stream.openEditComposer}
        onDeletePress={stream.openDeleteConfirm}
      />
    ),
    [
      currentUserId,
      myRole,
      stream.permissions.effectiveIsTeacher,
      stream.permissions.effectiveIsCR,
      stream.effectiveArchived,
      isAdmin,
      stream.handleAddComment,
      stream.handleEditComment,
      stream.handleDeleteComment,
      stream.isCommentBusy,
      stream.openEditComposer,
      stream.openDeleteConfirm,
    ],
  );

  return (
    <View style={styles.container}>
      {stream.isLoading ? (
        <CourseHubSkeleton variant="stream" />
      ) : stream.streamErrorInfo && stream.announcementList.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={[styles.emptyIconBox, styles.errorIconBox]}>
            <Feather
              name={stream.isOffline ? "wifi-off" : "alert-circle"}
              size={30}
              color={colors.semantic.red.accent}
            />
          </View>
          <Text style={styles.emptyTitle}>{stream.streamErrorInfo.title}</Text>
          <Text style={styles.emptySubtitle}>
            {stream.streamErrorInfo.message}
          </Text>
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={() => void stream.refetch()}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Retry loading announcements"
          >
            <Feather
              name="refresh-cw"
              size={15}
              color={colors.white}
              style={{ marginRight: 6 }}
            />
            <Text style={styles.emptyActionText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : stream.announcementList.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconBox}>
            <Feather name="bell" size={32} color={colors.slate400} />
          </View>
          <Text style={styles.emptyTitle}>No Announcements Yet</Text>
          <Text style={styles.emptySubtitle}>
            {stream.canPost
              ? "Keep students informed by posting lecture updates, notices, and routine changes."
              : "Faculty and CRs will broadcast urgent updates, schedule notices, and exam routines here."}
          </Text>
          {stream.canPost && (
            <TouchableOpacity
              style={styles.emptyActionBtn}
              onPress={stream.openCreateComposer}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Create Announcement"
            >
              <Feather
                name="plus"
                size={16}
                color={colors.white}
                style={{ marginRight: 6 }}
              />
              <Text style={styles.emptyActionText}>Create Announcement</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          data={stream.announcementList}
          keyExtractor={keyExtractor}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={5}
          removeClippedSubviews={Platform.OS === "android"}
          keyboardShouldPersistTaps="handled"
          onEndReached={stream.handleLoadMore}
          onEndReachedThreshold={0.4}
          ListHeaderComponent={
            <>
              {stream.streamErrorInfo ? (
                <View
                  style={styles.refreshErrorBanner}
                  accessibilityRole="alert"
                >
                  <Feather
                    name={stream.isOffline ? "wifi-off" : "alert-circle"}
                    size={14}
                    color={colors.semantic.red.deep}
                    style={{ marginRight: 8 }}
                    importantForAccessibility="no"
                  />
                  <Text style={styles.refreshErrorText} numberOfLines={2}>
                    {stream.streamErrorInfo.message}
                  </Text>
                  <TouchableOpacity
                    style={styles.refreshRetryBtn}
                    onPress={() => void stream.refetch()}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Retry refreshing announcements"
                  >
                    <Text style={styles.refreshRetryText}>Retry</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
              {stream.canPost ? (
                <View style={styles.headerActionRow}>
                  <TouchableOpacity
                    style={styles.newAnnouncementBtn}
                    onPress={stream.openCreateComposer}
                    activeOpacity={0.85}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="New Announcement"
                  >
                    <Feather
                      name="plus"
                      size={15}
                      color={colors.white}
                      style={{ marginRight: 6 }}
                      importantForAccessibility="no"
                    />
                    <Text style={styles.newAnnouncementBtnText}>
                      New Announcement
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </>
          }
          ListFooterComponent={
            stream.isFetchingNextPage ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={colors.navyDeep} />
              </View>
            ) : stream.isFetchNextPageError ? (
              <View style={styles.footerErrorCard}>
                <Text style={styles.footerErrorText}>
                  {stream.isOffline
                    ? "You're offline. Connect to load older announcements."
                    : "Could not load older announcements."}
                </Text>
                <TouchableOpacity
                  style={styles.refreshRetryBtn}
                  onPress={stream.handleRetryNextPage}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Retry loading older announcements"
                >
                  <Text style={styles.refreshRetryText}>Retry</Text>
                </TouchableOpacity>
              </View>
            ) : null
          }
          renderItem={renderAnnouncementItem}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom + 32, 56) },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={stream.isRefetching}
              onRefresh={() => void stream.refetch()}
              colors={[colors.navyDeep]}
              progressBackgroundColor={colors.white}
              tintColor={colors.navyDeep}
            />
          }
        />
      )}

      {stream.canPost ? (
        <>
          <CreateAnnouncementModal
            isVisible={stream.isComposerVisible}
            onClose={stream.closeComposer}
            onSubmit={
              stream.editingItem
                ? stream.handleUpdateAnnouncement
                : stream.handleCreateAnnouncement
            }
            isPending={stream.isComposerPending}
            initialData={stream.editingItem}
            courseTitle={stream.courseTitle}
          />

          <DeleteAnnouncementModal
            isVisible={Boolean(stream.deletingItem)}
            onClose={stream.closeDeleteConfirm}
            onConfirm={stream.handleConfirmDelete}
            announcementContent={stream.deletingItem?.content}
            isPending={stream.isDeletePending}
            willDeleteFromDrive={stream.willDeleteFromDrive}
          />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 8,
  },
  headerActionRow: {
    marginBottom: 12,
    marginTop: 4,
    flexDirection: "row",
    justifyContent: "flex-start",
  },
  newAnnouncementBtn: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    backgroundColor: colors.navyInk,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 2,
  },
  newAnnouncementBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.white,
    letterSpacing: -0.1,
  },
  listContent: {
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    paddingHorizontal: 16,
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
    marginBottom: 10,
    marginTop: 4,
  },
  refreshErrorText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    color: colors.semantic.red.darkText,
    marginRight: 8,
  },
  refreshRetryBtn: {
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.semantic.red.softBorder,
    justifyContent: "center",
    alignItems: "center",
  },
  refreshRetryText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: colors.semantic.red.deep,
  },
  footerLoader: {
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  footerErrorCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    backgroundColor: colors.semantic.red.tint,
    borderWidth: 1,
    borderColor: colors.semantic.red.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 8,
  },
  footerErrorText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    color: colors.semantic.red.darkText,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
    paddingTop: 60,
  },
  emptyIconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.slate100,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  errorIconBox: {
    backgroundColor: colors.semantic.red.softBorder,
  },
  emptyTitle: {
    fontFamily: titleFontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: colors.navyInk,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontFamily,
    fontSize: 13,
    color: colors.slate500,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 20,
  },
  emptyActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 48,
    backgroundColor: colors.navyInk,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  emptyActionText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "800",
    color: colors.white,
  },
});
