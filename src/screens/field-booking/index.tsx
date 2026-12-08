import React, { useCallback, useMemo } from "react";
import {
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import type { FieldBookingItem } from "@/services/field-service";
import { FIELD_THEME } from "./constants";
import type { TabType } from "./types";
import { useFieldBookingController } from "./hooks/use-field-booking-controller";
import { BookingHeader } from "./components/booking-header";
import { BookingTabs } from "./components/booking-tabs";
import { BookingCard } from "./components/booking-card";
import { BookingSkeletonList } from "./components/booking-skeleton";
import { BookingEmptyState } from "./components/booking-empty-state";
import {
  FieldListFooter,
  FieldStatusBanners,
} from "./components/field-status-banners";
import { BookingComposeModal } from "./components/compose/booking-compose-modal";
import { DeleteBookingModal } from "./components/delete-booking-modal";
import { PublicScheduleView } from "./components/public-schedule-view";
import { AdminRequestsView } from "./components/admin/admin-requests-view";
import { ManageGroundModal } from "./components/admin/manage-ground-modal";
import { ReserverProfileModal } from "./components/reserver-profile-modal";

interface FieldBookingProps {
  initialTab?: TabType;
}

export function FieldBooking({ initialTab }: FieldBookingProps = {}) {
  const insets = useSafeAreaInsets();
  const c = useFieldBookingController(initialTab);
  const {
    handleOpenDeleteModal,
    isDeletingBooking,
    deletingItem,
    isFetchingNextMyBookings,
    isFetchNextPageErrorMyBookings,
    hasNextMyBookings,
    myBookingsList,
    fetchNextMyBookings,
    refetchBookings,
    refetchSchedule,
    openComposeIfAllowed,
    setSelectedReserverBooking,
  } = c;

  const keyExtractor = useCallback((item: FieldBookingItem) => item.id, []);

  const renderMyBookingItem = useCallback(
    ({ item }: { item: FieldBookingItem }) => (
      <BookingCard
        item={item}
        onDelete={handleOpenDeleteModal}
        isDeleting={isDeletingBooking && deletingItem?.id === item.id}
      />
    ),
    [handleOpenDeleteModal, isDeletingBooking, deletingItem],
  );

  const handleRetryNextMyBookings = useCallback(() => {
    void fetchNextMyBookings();
  }, [fetchNextMyBookings]);

  const handleRetryMyBookings = useCallback(() => {
    void refetchBookings();
  }, [refetchBookings]);

  const handleRetrySchedule = useCallback(() => {
    void refetchSchedule();
  }, [refetchSchedule]);

  const handleOpenComposeDefault = useCallback(() => {
    openComposeIfAllowed();
  }, [openComposeIfAllowed]);

  const handleCloseReserver = useCallback(() => {
    setSelectedReserverBooking(null);
  }, [setSelectedReserverBooking]);

  const myBookingsFooterElement = useMemo(
    () => (
      <FieldListFooter
        isFetchingNextPage={isFetchingNextMyBookings}
        isFetchNextPageError={isFetchNextPageErrorMyBookings}
        hasNextPage={hasNextMyBookings}
        itemCount={myBookingsList.length}
        onRetryNextPage={handleRetryNextMyBookings}
      />
    ),
    [
      isFetchingNextMyBookings,
      isFetchNextPageErrorMyBookings,
      hasNextMyBookings,
      myBookingsList.length,
      handleRetryNextMyBookings,
    ],
  );

  // Extra clearance for bottom floating tab bar
  const listBottomPadding = Math.max(insets.bottom, 16) + 96;

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.container}>
        <BookingHeader
          isLoadingSettings={c.isLoadingSettings}
          isErrorSettings={c.isErrorSettings}
          onRetrySettings={c.refetchSettings}
          settings={c.settings}
          onBookField={c.isAdmin ? undefined : handleOpenComposeDefault}
          canBook={c.canBook}
          isAdmin={c.isAdmin}
          onManageGround={c.openManageGround}
        />

        <BookingTabs
          activeTab={c.activeTab}
          onSelectTab={c.setActiveTab}
          isAdmin={c.isAdmin}
          pendingRequestsCount={c.pendingRequestsCount}
          myBookingsCount={c.myBookingsTotal ?? c.myBookingsList.length}
          scheduleCount={c.publicSchedule.length}
        />

        <FieldStatusBanners
          isOffline={c.isOffline}
          hasCachedError={c.hasCachedListError}
          errorMessage={c.activeErrorMessage}
          onRetry={c.handleRefresh}
        />

        {c.isAdmin && c.activeTab === "REQUESTS" ? (
          <AdminRequestsView
            onApprove={c.handleApprove}
            onReject={c.handleReject}
            onDelete={c.handleOpenDeleteModal}
            onViewProfile={c.setSelectedReserverBooking}
            updatingId={c.updatingStatusId}
            updatingAction={c.updatingAction}
            deletingId={
              c.isDeletingBooking ? c.deletingItem?.id || null : null
            }
            countsData={c.countsData}
            onRefresh={c.handleRefresh}
            isOffline={c.isOffline}
            contentBottomPadding={listBottomPadding}
          />
        ) : !c.isAdmin && c.activeTab === "MY_BOOKINGS" ? (
          c.isLoadingBookings ? (
            <BookingSkeletonList />
          ) : c.isOfflineEmptyBookings ? (
            <View style={styles.centerContainer}>
              <Feather name="wifi-off" size={36} color={FIELD_THEME.slate} />
              <Text style={styles.errorTitle}>You&apos;re offline</Text>
              <Text style={styles.errorSubtitle}>
                Reconnect to the internet to load your bookings.
              </Text>
              <TouchableOpacity
                style={styles.retryButton}
                onPress={handleRetryMyBookings}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Retry loading your bookings"
              >
                <Text style={styles.retryButtonText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : c.isErrorBookings && c.myBookingsList.length === 0 ? (
            <View style={styles.centerContainer}>
              <Feather
                name="alert-circle"
                size={36}
                color={FIELD_THEME.rose}
              />
              <Text style={styles.errorTitle}>Unable to load your bookings</Text>
              <Text style={styles.errorSubtitle}>
                {c.bookingsErrorMessage}
              </Text>
              <TouchableOpacity
                style={styles.retryButton}
                onPress={handleRetryMyBookings}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Retry loading your bookings"
              >
                <Text style={styles.retryButtonText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : c.myBookingsList.length === 0 ? (
            <BookingEmptyState
              iconName="calendar"
              title="No bookings yet"
              subtitle="Reserve a university field for your next match, practice session, or event."
              actionText={c.canBook ? "Book Field" : undefined}
              onAction={handleOpenComposeDefault}
              refreshing={c.isRefetchingMyBookings}
              onRefresh={c.handleRefresh}
            />
          ) : (
            <FlatList
              data={c.myBookingsList}
              keyExtractor={keyExtractor}
              renderItem={renderMyBookingItem}
              contentContainerStyle={[
                styles.listContent,
                { paddingBottom: listBottomPadding },
              ]}
              showsVerticalScrollIndicator={false}
              onEndReached={c.handleEndReachedMyBookings}
              onEndReachedThreshold={0.4}
              ListFooterComponent={myBookingsFooterElement}
              initialNumToRender={8}
              maxToRenderPerBatch={8}
              windowSize={5}
              removeClippedSubviews={Platform.OS === "android"}
              refreshControl={
                <RefreshControl
                  refreshing={
                    c.isRefetchingMyBookings && !c.isFetchingNextMyBookings
                  }
                  onRefresh={c.handleRefresh}
                  colors={[FIELD_THEME.navy]}
                  tintColor={FIELD_THEME.navy}
                />
              }
            />
          )
        ) : c.isLoadingSchedule ? (
          <BookingSkeletonList />
        ) : c.isOfflineEmptySchedule ? (
          <View style={styles.centerContainer}>
            <Feather name="wifi-off" size={36} color={FIELD_THEME.slate} />
            <Text style={styles.errorTitle}>You&apos;re offline</Text>
            <Text style={styles.errorSubtitle}>
              Reconnect to the internet to load the public schedule.
            </Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={handleRetrySchedule}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Retry loading public schedule"
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : c.isErrorSchedule && c.publicSchedule.length === 0 ? (
          <View style={styles.centerContainer}>
            <Feather name="alert-circle" size={36} color={FIELD_THEME.rose} />
            <Text style={styles.errorTitle}>
              Unable to load public schedule
            </Text>
            <Text style={styles.errorSubtitle}>{c.scheduleErrorMessage}</Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={handleRetrySchedule}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Retry loading public schedule"
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <PublicScheduleView
            schedule={c.publicSchedule}
            isRefreshing={c.isRefetchingSchedule}
            onRefresh={c.handleRefresh}
            onBookField={c.openComposeIfAllowed}
            onPressReserver={c.setSelectedReserverBooking}
            canBook={c.isAdmin ? false : c.canBook}
            contentBottomPadding={listBottomPadding}
            todayDateKey={c.todayDateKey}
            maxBookableDateKey={c.scheduleBounds.maxBookableDateKey}
            isScheduleTruncated={c.isScheduleTruncated}
          />
        )}

        {!c.isAdmin && (
          <BookingComposeModal
            visible={c.isComposeVisible}
            initialDate={c.composeInitialDate}
            onClose={c.handleCloseCompose}
            onSuccess={c.handleComposeSuccess}
          />
        )}

        <DeleteBookingModal
          visible={Boolean(c.deletingItem)}
          item={c.deletingItem}
          onClose={c.handleCloseDeleteModal}
          onConfirm={c.handleConfirmDelete}
          isDeleting={c.isDeletingBooking}
          isOffline={c.isOffline}
        />

        {c.isAdmin && (
          <ManageGroundModal
            visible={c.isManageGroundVisible}
            settings={c.settings}
            onClose={c.handleCloseManageGround}
            onSave={c.handleSaveGroundSettings}
            isSaving={c.isUpdatingSettings}
            isOffline={c.isOffline}
          />
        )}

        <ReserverProfileModal
          visible={Boolean(c.selectedReserverBooking)}
          booking={c.selectedReserverBooking}
          onClose={handleCloseReserver}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: FIELD_THEME.canvas,
  },
  container: {
    flex: 1,
    backgroundColor: FIELD_THEME.canvas,
    width: "100%",
    maxWidth: FIELD_THEME.contentMaxWidth,
    alignSelf: "center",
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 6,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: FIELD_THEME.navy,
    marginTop: 12,
    textAlign: "center",
  },
  errorSubtitle: {
    fontSize: 13,
    color: FIELD_THEME.slate,
    marginTop: 4,
    textAlign: "center",
    lineHeight: 18,
  },
  retryButton: {
    marginTop: 16,
    minHeight: 44,
    justifyContent: "center",
    backgroundColor: FIELD_THEME.navy,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },
  retryButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: FIELD_THEME.white,
  },
});
