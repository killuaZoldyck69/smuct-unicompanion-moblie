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
import { StatusBar } from "expo-status-bar";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { NotificationBell } from "@/components/ui/notification-bell";
import {
  fontFamily,
  titleFontFamily,
} from "@/screens/campus-hub/shared/design-tokens";
import type { ComplaintItem } from "@/services/complaint-service";
import { COMPLAINT_THEME } from "./constants";
import { useComplaintsController } from "./hooks/use-complaints-controller";
import { ComplaintHeroStats } from "./components/complaint-hero-stats";
import { ComplaintCard } from "./components/complaint-card";
import {
  ComplaintLoadingSkeleton,
  ComplaintStatsLoadingSkeleton,
} from "./components/complaint-loading-skeleton";
import { ComplaintComposeModal } from "./components/complaint-compose-modal";
import { ComplaintDeleteModal } from "./components/complaint-delete-modal";
import {
  ComplaintListFooter,
  ComplaintStatusBanners,
} from "./components/complaint-status-banners";

export function ComplaintsScreen() {
  const insets = useSafeAreaInsets();
  const listBottomPadding =
    72 + (insets.bottom > 0 ? insets.bottom + 16 : 24) + 16;

  const {
    activeFilter,
    setActiveFilter,
    complaints,
    stats,
    isOffline,
    isListLoading,
    isStatsInitialLoading,
    isListError,
    errorMessage,
    isManualRefreshing,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    isComposeVisible,
    complaintToEdit,
    complaintToDelete,
    handleRefresh,
    handleLoadMore,
    handleRetryNextPage,
    handleOpenCompose,
    handleOpenEdit,
    handleCloseCompose,
    handleOpenDelete,
    handleCloseDelete,
    notifyAfterModalClose,
  } = useComplaintsController();

  const renderItem = useCallback(
    ({ item }: { item: ComplaintItem }) => (
      <ComplaintCard
        item={item}
        onEdit={handleOpenEdit}
        onDelete={handleOpenDelete}
      />
    ),
    [handleOpenEdit, handleOpenDelete],
  );

  const keyExtractor = useCallback((item: ComplaintItem) => item.id, []);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StatusBar style="dark" />

      {/* Top Header with Action Icons */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.title}>My Complaints</Text>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={[styles.headerIconBtn, styles.headerAddBtn]}
            onPress={handleOpenCompose}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="File new complaint"
            activeOpacity={0.8}
          >
            <Feather name="plus" size={20} color={COMPLAINT_THEME.white} />
          </TouchableOpacity>

          <NotificationBell
            style={styles.headerIconBtn}
            iconSize={19}
            accessibilityLabel="View notifications"
          />
        </View>
      </View>

      {/* Hero Stats Card / Filter Tabs */}
      {isStatsInitialLoading ? (
        <ComplaintStatsLoadingSkeleton />
      ) : (
        <ComplaintHeroStats
          stats={stats}
          activeFilter={activeFilter}
          onSelectFilter={setActiveFilter}
        />
      )}

      {/* Offline & Cached Refresh Banners */}
      <ComplaintStatusBanners
        isOffline={isOffline}
        hasCachedError={isListError && complaints.length > 0}
        errorMessage={errorMessage}
        onRetry={handleRefresh}
      />

      {/* Main List */}
      {isListLoading ? (
        <ComplaintLoadingSkeleton />
      ) : isListError && complaints.length === 0 ? (
        <View style={styles.errorContainer}>
          <View style={styles.errorIconCircle}>
            <Feather
              name="alert-triangle"
              size={32}
              color={COMPLAINT_THEME.statusRejected.accent}
            />
          </View>
          <Text style={styles.errorTitle}>Failed to Load Complaints</Text>
          <Text style={styles.errorSubtitle}>{errorMessage}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={handleRefresh}
            activeOpacity={0.8}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Retry loading complaints"
          >
            <Feather
              name="refresh-cw"
              size={15}
              color={COMPLAINT_THEME.white}
            />
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={complaints}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          style={styles.list}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: listBottomPadding },
            complaints.length === 0 && styles.listEmpty,
          ]}
          showsVerticalScrollIndicator={false}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={5}
          removeClippedSubviews={Platform.OS === "android"}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl
              refreshing={isManualRefreshing}
              onRefresh={handleRefresh}
              colors={[COMPLAINT_THEME.accent]}
            />
          }
          ListFooterComponent={
            <ComplaintListFooter
              isFetchingNextPage={isFetchingNextPage}
              isFetchNextPageError={isFetchNextPageError}
              hasNextPage={hasNextPage}
              itemCount={complaints.length}
              onRetryNextPage={handleRetryNextPage}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconCircle}>
                <Feather
                  name={activeFilter === "ALL" ? "file-text" : "filter"}
                  size={36}
                  color={COMPLAINT_THEME.textMuted}
                />
              </View>
              <Text style={styles.emptyTitle}>
                {activeFilter === "ALL"
                  ? "No Complaints Filed Yet"
                  : `No ${activeFilter.toLowerCase()} complaints`}
              </Text>
              <Text style={styles.emptySubtitle}>
                {activeFilter === "ALL"
                  ? "Need to report an issue or campus grievance? Submit a ticket directly to administration."
                  : `You do not have any ${activeFilter.toLowerCase()} complaints under this status.`}
              </Text>

              {activeFilter === "ALL" && (
                <TouchableOpacity
                  style={styles.emptyCtaBtn}
                  onPress={handleOpenCompose}
                  activeOpacity={0.8}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="File a complaint"
                >
                  <Feather
                    name="plus"
                    size={16}
                    color={COMPLAINT_THEME.white}
                  />
                  <Text style={styles.emptyCtaText}>File a Complaint</Text>
                </TouchableOpacity>
              )}
            </View>
          }
        />
      )}

      {/* Compose & Edit Modal */}
      <ComplaintComposeModal
        visible={isComposeVisible}
        complaintToEdit={complaintToEdit}
        onClose={handleCloseCompose}
        onSuccessToast={notifyAfterModalClose}
      />

      {/* Delete Confirmation Modal */}
      <ComplaintDeleteModal
        visible={Boolean(complaintToDelete)}
        complaint={complaintToDelete}
        onClose={handleCloseDelete}
        onSuccessToast={notifyAfterModalClose}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COMPLAINT_THEME.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: COMPLAINT_THEME.background,
    maxWidth: COMPLAINT_THEME.contentMaxWidth,
    width: "100%",
    alignSelf: "center",
  },
  headerLeft: {
    flex: 1,
    justifyContent: "center",
  },
  title: {
    fontFamily: titleFontFamily,
    fontSize: 24,
    fontWeight: "800",
    color: COMPLAINT_THEME.textPrimary,
    letterSpacing: -0.4,
    lineHeight: 30,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginLeft: 8,
  },
  headerIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COMPLAINT_THEME.surface,
    justifyContent: "center",
    alignItems: "center",
    ...COMPLAINT_THEME.shadow,
  },
  headerAddBtn: {
    backgroundColor: COMPLAINT_THEME.accent,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 20,
    maxWidth: COMPLAINT_THEME.contentMaxWidth,
    width: "100%",
    alignSelf: "center",
  },
  listEmpty: {
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 40,
  },
  emptyIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COMPLAINT_THEME.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COMPLAINT_THEME.borderSubtle,
    ...COMPLAINT_THEME.shadow,
  },
  emptyTitle: {
    fontFamily,
    fontSize: 17,
    fontWeight: "800",
    color: COMPLAINT_THEME.textPrimary,
    marginBottom: 6,
    textAlign: "center",
  },
  emptySubtitle: {
    fontFamily,
    fontSize: 13,
    color: COMPLAINT_THEME.textMuted,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 20,
  },
  emptyCtaBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COMPLAINT_THEME.accent,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: COMPLAINT_THEME.pillRadius,
    ...COMPLAINT_THEME.heroShadow,
  },
  emptyCtaText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: COMPLAINT_THEME.white,
  },
  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    maxWidth: COMPLAINT_THEME.contentMaxWidth,
    width: "100%",
    alignSelf: "center",
  },
  errorIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COMPLAINT_THEME.statusRejected.bg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  errorTitle: {
    fontFamily,
    fontSize: 17,
    fontWeight: "800",
    color: COMPLAINT_THEME.textPrimary,
    marginBottom: 6,
    textAlign: "center",
  },
  errorSubtitle: {
    fontFamily,
    fontSize: 13,
    color: COMPLAINT_THEME.textMuted,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 18,
  },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COMPLAINT_THEME.accent,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: COMPLAINT_THEME.pillRadius,
    ...COMPLAINT_THEME.shadow,
  },
  retryBtnText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: COMPLAINT_THEME.white,
  },
});

export { AdminComplaintsScreen } from "./admin-complaints";
