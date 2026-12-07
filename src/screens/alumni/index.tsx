import React, { useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Platform,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";

import { BENTO, fontFamily } from "./constants";
import { AlumniItem } from "./types";
import { useAlumniController } from "./hooks/use-alumni-controller";
import { AlumniHeader } from "./components/alumni-header";
import { AlumniFilters } from "./components/alumni-filters";
import {
  AlumniStatusBanners,
  AlumniListFooter,
} from "./components/alumni-status-banners";
import { AlumniFilterModal } from "./components/alumni-filter-modal";
import { AlumniAddChoiceModal } from "./components/alumni-add-choice-modal";
import { AlumniCard } from "./components/alumni-card";
import { AlumniSkeletons } from "./components/alumni-skeletons";
import { AlumniProfileModal } from "./components/alumni-profile-modal";
import { AlumniFormModal } from "./components/alumni-form-modal";
import { AlumniDeleteModal } from "./components/alumni-delete-modal";
import { AlumniCsvModal } from "./components/alumni-csv-modal";

export interface AlumniScreenProps {
  headerTitle?: string;
  headerSubtitle?: string;
}

const keyExtractor = (item: AlumniItem) => item.id;

export const AlumniScreen: React.FC<AlumniScreenProps> = ({
  headerTitle = "Alumni Network",
  headerSubtitle,
}) => {
  const insets = useSafeAreaInsets();
  const {
    isAdmin,
    isOffline,
    searchQuery,
    setSearchQuery,
    selectedDepartment,
    setSelectedDepartment,
    activeSelectedAlumni,
    isRefreshing,
    isFilterModalOpen,
    isAddChoiceModalOpen,
    formModalState,
    deleteModalState,
    isCsvModalVisible,
    alumniList,
    totalCount,
    isLoading,
    isError,
    showCachedRefreshError,
    isFetchingNextPage,
    isFetchNextPageError,
    isSavingAlumni,
    isDeletingAlumni,
    isImportingCsv,
    handleRefresh,
    handleRetryRefresh,
    handleSelectAlumni,
    handleCloseProfileModal,
    handleResetFilters,
    handleClearDepartment,
    handleOpenFilterModal,
    handleCloseFilterModal,
    handleOpenAddChoice,
    handleCloseAddChoice,
    handleEndReached,
    handleRetryNextPage,
    handleSelectCsvFromChoice,
    handleSelectManualFromChoice,
    handleCloseFormModal,
    handleCloseDeleteModal,
    handleCloseCsvModal,
    handleOpenEdit,
    handleOpenDelete,
    handleSaveAlumni,
    handleConfirmDelete,
    handleImportCsv,
  } = useAlumniController();

  const isAnyModalOpen =
    isFilterModalOpen ||
    isAddChoiceModalOpen ||
    formModalState.visible ||
    deleteModalState.visible ||
    isCsvModalVisible ||
    Boolean(activeSelectedAlumni);

  const renderItem = useCallback(
    ({ item }: { item: AlumniItem }) => (
      <AlumniCard
        item={item}
        onSelect={handleSelectAlumni}
        isAdmin={isAdmin}
        onEdit={handleOpenEdit}
        onDelete={handleOpenDelete}
      />
    ),
    [handleSelectAlumni, isAdmin, handleOpenEdit, handleOpenDelete],
  );

  const renderFooter = useCallback(
    () => (
      <AlumniListFooter
        isFetchingNextPage={isFetchingNextPage}
        isFetchNextPageError={isFetchNextPageError}
        onRetryNextPage={handleRetryNextPage}
      />
    ),
    [isFetchingNextPage, isFetchNextPageError, handleRetryNextPage],
  );

  const listBottomPadding =
    72 + (insets.bottom > 0 ? insets.bottom + 16 : 24) + (isAdmin ? 48 : 20);

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ExpoStatusBar style="dark" />
      <View style={styles.container}>
        <View style={styles.contentMax}>
          <AlumniHeader
            totalCount={totalCount}
            filteredCount={totalCount}
            title={headerTitle}
            subtitle={headerSubtitle}
          />

          <AlumniFilters
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedDepartment={selectedDepartment}
            onClearDepartment={handleClearDepartment}
            onOpenFilterModal={handleOpenFilterModal}
          />

          <AlumniStatusBanners
            isOffline={isOffline}
            showCachedRefreshError={showCachedRefreshError}
            onRetryRefresh={handleRetryRefresh}
          />

          {isLoading ? (
            <AlumniSkeletons />
          ) : isError && alumniList.length === 0 ? (
            <View style={styles.centerBox}>
              <View style={styles.errorIcon}>
                <Feather name="alert-circle" size={22} color={BENTO.rose} />
              </View>
              <Text style={styles.errorTitle}>Unable to load alumni</Text>
              <Text style={styles.errorSubtitle}>
                Please check your connection and try again.
              </Text>
              <TouchableOpacity
                style={styles.retryBtn}
                onPress={handleRetryRefresh}
                activeOpacity={0.8}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Retry loading alumni"
              >
                <Feather
                  name="refresh-cw"
                  size={14}
                  color={BENTO.white}
                  style={styles.btnIcon}
                />
                <Text style={styles.retryBtnText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          ) : alumniList.length === 0 ? (
            <ScrollView
              contentContainerStyle={styles.emptyContainer}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={handleRefresh}
                  colors={[BENTO.navy]}
                />
              }
            >
              <View style={styles.emptyIcon}>
                <Feather name="search" size={22} color={BENTO.slate} />
              </View>
              <Text style={styles.emptyTitle}>No alumni found</Text>
              <Text style={styles.emptySubtitle}>
                {searchQuery.trim() || selectedDepartment
                  ? "Try another name, company, or department."
                  : "No alumni profiles have been registered in the network yet."}
              </Text>

              {Boolean(
                searchQuery.trim().length > 0 || selectedDepartment !== null,
              ) ? (
                <TouchableOpacity
                  style={styles.clearFiltersBtn}
                  onPress={handleResetFilters}
                  activeOpacity={0.8}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Clear search and filters"
                >
                  <Feather
                    name="x"
                    size={14}
                    color={BENTO.white}
                    style={styles.btnIcon}
                  />
                  <Text style={styles.clearFiltersBtnText}>Clear Filters</Text>
                </TouchableOpacity>
              ) : null}
            </ScrollView>
          ) : (
            <FlatList
              data={alumniList}
              keyExtractor={keyExtractor}
              renderItem={renderItem}
              ListFooterComponent={renderFooter}
              onEndReached={handleEndReached}
              onEndReachedThreshold={0.4}
              contentContainerStyle={[
                styles.listContent,
                { paddingBottom: listBottomPadding },
              ]}
              showsVerticalScrollIndicator={false}
              initialNumToRender={8}
              maxToRenderPerBatch={8}
              windowSize={5}
              removeClippedSubviews={Platform.OS === "android"}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={handleRefresh}
                  colors={[BENTO.navy]}
                />
              }
            />
          )}
        </View>

        {isAdmin && !isAnyModalOpen && (
          <TouchableOpacity
            style={[
              styles.fabAddBtn,
              {
                bottom: insets.bottom > 0 ? insets.bottom + 88 : 100,
              },
            ]}
            onPress={handleOpenAddChoice}
            activeOpacity={0.85}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Add new alumnus"
          >
            <Feather name="plus" size={18} color={BENTO.white} />
            <Text style={styles.fabAddText}>Add Alumnus</Text>
          </TouchableOpacity>
        )}

        <AlumniFilterModal
          visible={isFilterModalOpen}
          onClose={handleCloseFilterModal}
          selectedDepartment={selectedDepartment}
          onApplyDepartment={setSelectedDepartment}
        />

        <AlumniProfileModal
          alumni={activeSelectedAlumni}
          onClose={handleCloseProfileModal}
          isAdmin={isAdmin}
          onEdit={handleOpenEdit}
          onDelete={handleOpenDelete}
        />

        {isAdmin && (
          <>
            <AlumniAddChoiceModal
              visible={isAddChoiceModalOpen}
              onClose={handleCloseAddChoice}
              onSelectCsv={handleSelectCsvFromChoice}
              onSelectManualForm={handleSelectManualFromChoice}
            />

            <AlumniFormModal
              visible={formModalState.visible}
              alumni={formModalState.alumni}
              isSaving={isSavingAlumni}
              onSave={handleSaveAlumni}
              onClose={handleCloseFormModal}
            />

            <AlumniDeleteModal
              visible={deleteModalState.visible}
              alumni={deleteModalState.alumni}
              isDeleting={isDeletingAlumni}
              onConfirm={handleConfirmDelete}
              onClose={handleCloseDeleteModal}
            />

            <AlumniCsvModal
              visible={isCsvModalVisible}
              isImporting={isImportingCsv}
              onImport={handleImportCsv}
              onClose={handleCloseCsvModal}
            />
          </>
        )}
      </View>
    </SafeAreaView>
  );
};

export default AlumniScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: BENTO.canvas,
  },
  container: {
    flex: 1,
    backgroundColor: BENTO.canvas,
  },
  contentMax: {
    flex: 1,
    width: "100%",
    maxWidth: 780,
    alignSelf: "center",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 40,
  },
  centerBox: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  errorIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: BENTO.roseBg,
    borderWidth: 1,
    borderColor: BENTO.roseBorder,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  errorTitle: {
    fontSize: 16,
    fontFamily,
    fontWeight: "700",
    color: BENTO.navy,
    marginBottom: 4,
    textAlign: "center",
  },
  errorSubtitle: {
    fontSize: 13,
    fontFamily,
    fontWeight: "400",
    color: BENTO.slate,
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 16,
    maxWidth: 280,
  },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO.navy,
    paddingHorizontal: 18,
    minHeight: 44,
    paddingVertical: 10,
    borderRadius: 12,
  },
  btnIcon: {
    marginRight: 6,
  },
  retryBtnText: {
    fontSize: 13,
    fontFamily,
    fontWeight: "600",
    color: BENTO.white,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
    paddingBottom: 60,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: BENTO.card,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: BENTO.border,
  },
  emptyTitle: {
    fontSize: 16,
    fontFamily,
    fontWeight: "700",
    color: BENTO.navy,
    marginBottom: 4,
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: 13,
    fontFamily,
    fontWeight: "400",
    color: BENTO.slate,
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 16,
    maxWidth: 260,
  },
  clearFiltersBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO.navy,
    paddingHorizontal: 16,
    minHeight: 44,
    paddingVertical: 9,
    borderRadius: 12,
  },
  clearFiltersBtnText: {
    fontSize: 12.5,
    fontFamily,
    fontWeight: "600",
    color: BENTO.white,
  },
  fabAddBtn: {
    position: "absolute",
    right: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: BENTO.navy,
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: 30,
    ...Platform.select({
      ios: {
        shadowColor: BENTO.navy,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  fabAddText: {
    fontSize: 14,
    fontFamily,
    fontWeight: "700",
    color: BENTO.white,
  },
});
