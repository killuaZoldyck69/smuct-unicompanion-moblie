import React, { useCallback } from "react";
import {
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
import type { CourseHubDetails } from "@/features/hubs/types";
import CourseHubSkeleton from "../components/course-hub-skeleton";
import {
  DeleteMaterialModal,
  MaterialCard,
  MaterialItem,
  MaterialsEmptyState,
  MaterialsFilterTabs,
  MaterialsHeaderAction,
  UploadMaterialModal,
  useMaterialsActions,
} from "../components/materials";

interface MaterialsTabProps {
  hubId: string;
  canManage: boolean;
  currentUserId?: string;
  readOnly?: boolean;
  myRole?: string;
  isTeacher?: boolean;
  isCR?: boolean;
  isArchived?: boolean;
  isAdmin?: boolean;
  hubDetails?: CourseHubDetails | null;
  initialSection?: string;
}

const keyExtractor = (item: MaterialItem) => item.id;

export default function MaterialsTab({
  hubId,
  canManage,
  currentUserId,
  readOnly = false,
  myRole,
  isTeacher,
  isCR,
  isArchived = false,
  isAdmin = false,
  hubDetails,
  initialSection,
}: MaterialsTabProps) {
  const insets = useSafeAreaInsets();
  const materials = useMaterialsActions({
    hubId,
    canManage,
    currentUserId,
    readOnly,
    myRole,
    isTeacher,
    initialSection,
    isCR,
    isArchived,
    isAdmin,
    hubDetails,
  });

  const renderItem = useCallback(
    ({ item, index }: { item: MaterialItem; index: number }) => (
      <MaterialCard
        item={item}
        canManage={materials.effectiveCanManage}
        currentUserId={currentUserId}
        isReadOnly={materials.effectiveReadOnly}
        isTeacher={materials.permissions.effectiveIsTeacher}
        isCR={materials.permissions.effectiveIsCR}
        onDelete={materials.handleDeletePress}
        isLast={index === materials.displayedResources.length - 1}
      />
    ),
    [
      materials.effectiveCanManage,
      currentUserId,
      materials.effectiveReadOnly,
      materials.permissions.effectiveIsTeacher,
      materials.permissions.effectiveIsCR,
      materials.handleDeletePress,
      materials.displayedResources.length,
    ],
  );

  return (
    <View style={styles.container}>
      <MaterialsFilterTabs
        activeTab={materials.activeSection}
        onTabChange={materials.setActiveSection}
      />

      {materials.isLoading ? (
        <CourseHubSkeleton variant="materials" />
      ) : materials.errorInfo && materials.resourceList.length === 0 ? (
        <View style={styles.errorContainer}>
          <View style={styles.errorIconCircle}>
            <Feather
              name={materials.isOffline ? "wifi-off" : "alert-circle"}
              size={28}
              color={colors.semantic.red.accent}
            />
          </View>
          <Text style={styles.errorTitle}>{materials.errorInfo.title}</Text>
          <Text style={styles.errorSubtitle}>{materials.errorInfo.message}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={materials.handleRefresh}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Retry loading materials"
          >
            <Feather
              name="refresh-cw"
              size={14}
              color={colors.white}
              style={{ marginRight: 6 }}
            />
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={materials.displayedResources}
          keyExtractor={keyExtractor}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={5}
          removeClippedSubviews={Platform.OS === "android"}
          renderItem={renderItem}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom + 32, 56) },
          ]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <>
              {materials.errorInfo ? (
                <View
                  style={styles.refreshErrorBanner}
                  accessibilityRole="alert"
                >
                  <Feather
                    name={materials.isOffline ? "wifi-off" : "alert-circle"}
                    size={14}
                    color={colors.semantic.red.deep}
                    style={{ marginRight: 8 }}
                    importantForAccessibility="no"
                  />
                  <Text style={styles.refreshErrorText} numberOfLines={2}>
                    {materials.errorInfo.message}
                  </Text>
                  <TouchableOpacity
                    style={styles.refreshRetryBtn}
                    onPress={materials.handleRefresh}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Retry refreshing materials"
                  >
                    <Text style={styles.refreshRetryText}>Retry</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
              <MaterialsHeaderAction
                canManage={materials.effectiveCanManage}
                activeTab={materials.activeSection}
                onUploadPress={materials.openUploadModal}
                readOnly={materials.effectiveReadOnly}
              />
            </>
          }
          ListEmptyComponent={
            <MaterialsEmptyState
              activeTab={materials.activeSection}
              canManage={materials.effectiveCanManage}
              onUploadPress={materials.openUploadModal}
              readOnly={materials.effectiveReadOnly}
              onSwitchToStudentNotes={materials.switchToStudentUpload}
            />
          }
          refreshControl={
            <RefreshControl
              refreshing={materials.isRefetching}
              onRefresh={materials.handleRefresh}
              colors={[colors.navyDeep]}
              progressBackgroundColor={colors.white}
              tintColor={colors.navyDeep}
            />
          }
        />
      )}

      {!materials.effectiveReadOnly ? (
        <>
          <UploadMaterialModal
            isVisible={materials.isUploadModalVisible}
            onClose={materials.closeUploadModal}
            onSubmit={materials.handleUploadSubmit}
            isPending={materials.isUploadingPending}
            canManage={materials.effectiveCanManage}
            initialTab={materials.activeSection}
            courseTitle={materials.courseTitle}
          />

          <DeleteMaterialModal
            isVisible={Boolean(materials.materialToDelete)}
            item={materials.materialToDelete}
            isDeleting={materials.isDeletingMaterial}
            willDeleteFromDrive={materials.willDeleteFromDrive}
            onClose={materials.closeDeleteModal}
            onConfirm={materials.handleConfirmDelete}
          />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 10,
    backgroundColor: colors.homeBackground,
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
    marginBottom: 8,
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
  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingBottom: 60,
  },
  errorIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: colors.semantic.red.softBorder,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  errorTitle: {
    fontFamily: titleFontFamily,
    fontSize: 17,
    fontWeight: "800",
    color: colors.navyInk,
    marginBottom: 8,
    textAlign: "center",
  },
  errorSubtitle: {
    fontFamily,
    fontSize: 13,
    color: colors.slate500,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 20,
  },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 48,
    backgroundColor: colors.navyInk,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.white,
  },
});
