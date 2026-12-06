import React, { useMemo, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  TextInput,
  RefreshControl,
  Platform,
  Image,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { EVENT_SEARCH_MAX_LENGTH } from "@/features/events/event-logic";
import { CampusEventItem } from "@/services/event-service";
import { BENTO_COLORS } from "./constants";
import { styles } from "./events-screen-styles";
import { useEventsController } from "./hooks/use-events-controller";
import { EventCard } from "./components/event-card";
import { EventTabFilters } from "./components/event-tab-filters";
import { EventFilterModal } from "./components/event-filter-modal";
import { EventDetailModal } from "./components/event-detail-modal";
import { EventStatusBanners } from "./components/event-status-banners";
import { CreateEventModal } from "./components/create-event-modal";
import { DeleteEventModal } from "./components/delete-event-modal";
import {
  EventSkeleton,
  EventError,
  EventEmpty,
  EventListFooter,
} from "./components/event-states";

export { BENTO_COLORS } from "./constants";
export {
  formatEventDate,
  formatEventTime,
  getEventDateComponents,
  safeShareEvent,
  safeCopyEvent,
} from "./utils";

export interface EventsScreenProps {
  hasBackButton?: boolean;
  isStackScreen?: boolean;
  headerTitle?: string;
  headerSubtitle?: string;
}

const eventKeyExtractor = (item: CampusEventItem) => item.id;

export function EventsScreen({
  hasBackButton = false,
  isStackScreen = false,
  headerTitle,
  headerSubtitle,
}: EventsScreenProps = {}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    isAdmin,
    isOffline,
    activeTab,
    setActiveTab,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    debouncedSearch,
    events,
    counts,
    isDataLoading,
    isError,
    showCachedRefreshError,
    isRefreshing,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    activeSelectedEvent,
    setSelectedEvent,
    isCreateOpen,
    editingEvent,
    eventToDelete,
    isDeleting,
    setIsSavingEvent,
    isFilterModalOpen,
    onRefresh,
    handleRetryRefetch,
    handleRetryNextPage,
    handleMomentumScrollBegin,
    handleEndReached,
    handleChangeSearch,
    handleClearSearch,
    handleClearCategory,
    handleResetFilters,
    handleOpenFilterModal,
    handleCloseFilterModal,
    handleOpenCreate,
    handleCloseCreate,
    handleEventSaved,
    handleCloseDetail,
    handleEditEvent,
    handleRequestDelete,
    handleCancelDelete,
    handleConfirmDelete,
  } = useEventsController();

  const renderItem = useCallback(
    ({ item, index }: { item: CampusEventItem; index: number }) => (
      <EventCard
        item={item}
        index={index}
        onPress={setSelectedEvent}
        isAdmin={isAdmin}
        onEdit={handleEditEvent}
        onDelete={handleRequestDelete}
      />
    ),
    [isAdmin, setSelectedEvent, handleEditEvent, handleRequestDelete],
  );

  const ListEmpty = useMemo(() => {
    if (isDataLoading) {
      return <EventSkeleton />;
    }
    if (isError) {
      return <EventError onRetry={handleRetryRefetch} />;
    }
    return (
      <EventEmpty
        searchQuery={debouncedSearch}
        category={selectedCategory}
        activeTab={activeTab}
        onReset={handleResetFilters}
      />
    );
  }, [
    isDataLoading,
    isError,
    debouncedSearch,
    selectedCategory,
    activeTab,
    handleRetryRefetch,
    handleResetFilters,
  ]);

  const ListFooter = useMemo(
    () => (
      <EventListFooter
        isFetchingNextPage={isFetchingNextPage}
        isFetchNextPageError={isFetchNextPageError}
        hasNextPage={Boolean(hasNextPage)}
        hasEvents={events.length > 0}
        bottomInset={insets.bottom}
        isAdmin={isAdmin}
        onRetryNextPage={handleRetryNextPage}
      />
    ),
    [
      isFetchingNextPage,
      isFetchNextPageError,
      hasNextPage,
      events.length,
      insets.bottom,
      isAdmin,
      handleRetryNextPage,
    ],
  );

  const fabBottom = isStackScreen
    ? insets.bottom > 0
      ? insets.bottom + 20
      : 28
    : insets.bottom > 0
      ? insets.bottom + 88
      : 100;

  return (
    <SafeAreaView
      style={styles.safeContainer}
      edges={["top", "left", "right"]}
    >
      <ExpoStatusBar style="dark" />
      <View style={styles.screenBody}>
        <View style={styles.fixedTopSection}>
          <View style={styles.heroRow}>
            {hasBackButton && (
              <TouchableOpacity
                onPress={() => router.back()}
                style={styles.backButton}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                activeOpacity={0.7}
              >
                <Feather
                  name="arrow-left"
                  size={20}
                  color={BENTO_COLORS.deepNavy}
                />
              </TouchableOpacity>
            )}

            <View style={styles.heroTitleGroup}>
              <Text style={styles.screenTitle}>
                {headerTitle || "Campus Events"}
              </Text>
              <Text style={styles.screenSubtitle}>
                {headerSubtitle || "Programs, Fests & Workshops"}
              </Text>
            </View>

            <View style={styles.heroIllustrationWrap} pointerEvents="none">
              <Image
                source={require("@/assets/header-bg-images/event-screen-bg-2.png")}
                style={styles.heroIllustration}
                resizeMode="contain"
                accessible={false}
              />
            </View>
          </View>

          <View style={styles.searchRow}>
            <View style={styles.searchBarWrapper}>
              <Feather
                name="search"
                size={16}
                color={BENTO_COLORS.subtleText}
                style={styles.searchIcon}
              />
              <TextInput
                style={styles.searchInput}
                placeholder="Search events by title, venue, or keyword..."
                placeholderTextColor={BENTO_COLORS.subtleText}
                value={searchQuery}
                onChangeText={handleChangeSearch}
                maxLength={EVENT_SEARCH_MAX_LENGTH}
                returnKeyType="search"
                accessible={true}
                accessibilityLabel="Search campus events"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity
                  onPress={handleClearSearch}
                  style={styles.clearInputBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Clear search query"
                >
                  <Feather
                    name="x-circle"
                    size={16}
                    color={BENTO_COLORS.subtleText}
                  />
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              onPress={handleOpenFilterModal}
              style={[
                styles.filterBtn,
                selectedCategory !== "ALL" && styles.filterBtnActive,
              ]}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Filter campus events by category"
              activeOpacity={0.8}
            >
              <Feather
                name="filter"
                size={18}
                color={
                  selectedCategory !== "ALL"
                    ? BENTO_COLORS.white
                    : BENTO_COLORS.deepNavy
                }
              />
              {selectedCategory !== "ALL" && <View style={styles.activeDot} />}
            </TouchableOpacity>
          </View>

          <EventStatusBanners
            isOffline={isOffline}
            showCachedRefreshError={showCachedRefreshError}
            onRetryRefresh={handleRetryRefetch}
            debouncedSearch={debouncedSearch}
            selectedCategory={selectedCategory}
            onClearSearch={handleClearSearch}
            onClearCategory={handleClearCategory}
          />

          <EventTabFilters
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            counts={counts}
          />
        </View>

        <FlatList<CampusEventItem>
          data={events}
          keyExtractor={eventKeyExtractor}
          renderItem={renderItem}
          ListEmptyComponent={ListEmpty}
          ListFooterComponent={ListFooter}
          contentContainerStyle={[
            styles.listContent,
            events.length === 0 && styles.emptyListContent,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          onMomentumScrollBegin={handleMomentumScrollBegin}
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.5}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              colors={[BENTO_COLORS.deepNavy]}
              tintColor={BENTO_COLORS.deepNavy}
            />
          }
          removeClippedSubviews={Platform.OS === "android"}
          initialNumToRender={6}
          maxToRenderPerBatch={8}
          windowSize={5}
        />

        {isAdmin && (
          <TouchableOpacity
            style={[styles.fab, { bottom: fabBottom }]}
            onPress={handleOpenCreate}
            activeOpacity={0.85}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Create new campus event"
          >
            <Feather
              name="plus"
              size={18}
              color={BENTO_COLORS.white}
              style={styles.fabIcon}
            />
            <Text style={styles.fabText} maxFontSizeMultiplier={1.2}>
              Create Event
            </Text>
          </TouchableOpacity>
        )}

        <EventDetailModal
          event={activeSelectedEvent}
          onClose={handleCloseDetail}
          onEdit={handleEditEvent}
          onDelete={handleRequestDelete}
        />

        {isAdmin && (
          <CreateEventModal
            visible={isCreateOpen}
            onClose={handleCloseCreate}
            onSuccess={handleEventSaved}
            onPendingChange={setIsSavingEvent}
            eventToEdit={editingEvent}
          />
        )}

        {isAdmin && (
          <DeleteEventModal
            visible={!!eventToDelete}
            event={eventToDelete}
            isDeleting={isDeleting}
            onClose={handleCancelDelete}
            onConfirm={handleConfirmDelete}
          />
        )}

        <EventFilterModal
          visible={isFilterModalOpen}
          onClose={handleCloseFilterModal}
          selectedCategory={selectedCategory}
          onApplyCategory={setSelectedCategory}
        />
      </View>
    </SafeAreaView>
  );
}
