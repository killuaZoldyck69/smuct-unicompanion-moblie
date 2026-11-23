import React from "react";
import { ActivityIndicator, StyleSheet, View, useWindowDimensions } from "react-native";
import { Redirect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { BENTO_COLORS } from "./constants";
import { AdminCalendarDetailView } from "./components/AdminCalendarDetailView";
import { AdminCalendarListView } from "./components/AdminCalendarListView";
import { AdminCalendarModals } from "./components/AdminCalendarModals";
import { adminCalendarSharedStyles } from "./components/adminCalendarStyles";
import { useAdminCalendarController } from "./hooks/useAdminCalendarController";

export function AdminCalendarScreen() {
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const ctrl = useAdminCalendarController();

  if (ctrl.isPending) {
    return (
      <View style={adminCalendarSharedStyles.centerBox}>
        <ActivityIndicator size="large" color={BENTO_COLORS.deepNavy} />
      </View>
    );
  }

  if (ctrl.role !== "ADMIN") {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {ctrl.currentView === "LIST" ? (
        <AdminCalendarListView
          isTablet={isTablet}
          isOffline={ctrl.isOffline}
          searchQuery={ctrl.searchQuery}
          onSearchChange={ctrl.setSearchQuery}
          selectedStatusTab={ctrl.selectedStatusTab}
          onSelectStatusTab={ctrl.setSelectedStatusTab}
          statusTabs={ctrl.statusTabs}
          calendars={ctrl.calendars}
          filteredCalendars={ctrl.filteredCalendars}
          hasMoreCalendars={ctrl.hasMoreCalendars}
          isFetchingNextCalendars={ctrl.isFetchingNextCalendars}
          isRefreshingCalendars={ctrl.isRefreshingCalendars}
          onLoadMore={ctrl.handleLoadMoreCalendars}
          onRefresh={ctrl.handleRefreshCalendars}
          isLoadingCalendars={ctrl.isLoadingCalendars}
          isErrorCalendars={ctrl.isErrorCalendars}
          onRetryCalendars={() => {
            ctrl.refetchCalendars();
          }}
          onOpenCreateChoice={() => ctrl.setIsMethodChoiceOpen(true)}
          onOpenDetail={ctrl.handleOpenDetail}
          onStatusChange={ctrl.handleStatusChange}
          onDuplicateCalendar={ctrl.handleDuplicateCalendar}
          onDeleteCalendar={(id) => ctrl.handleDeleteCalendar(id)}
          onExportCsv={ctrl.handleExportCsv}
        />
      ) : (
        <AdminCalendarDetailView
          isTablet={isTablet}
          isOffline={ctrl.isOffline}
          selectedCalendar={ctrl.selectedCalendar}
          isLoadingCalendarDetail={ctrl.isLoadingCalendarDetail}
          isErrorCalendarDetail={ctrl.isErrorCalendarDetail}
          onRetryCalendarDetail={() => {
            ctrl.refetchCalendarDetail();
          }}
          selectedCategoryFilter={ctrl.selectedCategoryFilter}
          onSelectCategoryFilter={ctrl.setSelectedCategoryFilter}
          categoryCounts={ctrl.categoryCounts}
          filteredEventsCount={ctrl.filteredEvents.length}
          weekGroups={ctrl.weekGroups}
          onBack={() => ctrl.setCurrentView("LIST")}
          onExportCsv={() => ctrl.handleExportCsv()}
          onManageCohorts={() => ctrl.setIsEditAudienceOpen(true)}
          onAddEvent={ctrl.handleOpenAddEvent}
          onImportCsv={() => ctrl.setIsCsvModalOpen(true)}
          onPreview={() => ctrl.setIsPreviewOpen(true)}
          onArchiveCalendar={ctrl.handleArchiveCalendar}
          onEditEvent={ctrl.handleOpenEditEvent}
          onPromptDeleteEvent={ctrl.promptDeleteEvent}
        />
      )}

      <AdminCalendarModals
        isTablet={isTablet}
        calendars={ctrl.calendars}
        selectedCalendarId={ctrl.selectedCalendarId}
        selectedCalendar={ctrl.selectedCalendar}
        isMethodChoiceOpen={ctrl.isMethodChoiceOpen}
        onCloseMethodChoice={() => ctrl.setIsMethodChoiceOpen(false)}
        onChooseManualCreate={() => {
          ctrl.setIsMethodChoiceOpen(false);
          ctrl.setIsManualCreateOpen(true);
        }}
        onChooseImportCsv={() => {
          ctrl.setIsMethodChoiceOpen(false);
          ctrl.setSelectedCalendarId(null);
          ctrl.setIsCsvModalOpen(true);
        }}
        onChooseDuplicate={() => {
          ctrl.setIsMethodChoiceOpen(false);
          ctrl.setIsDuplicateModalOpen(true);
        }}
        isDuplicateModalOpen={ctrl.isDuplicateModalOpen}
        onCloseDuplicateModal={() => ctrl.setIsDuplicateModalOpen(false)}
        isCloning={ctrl.isCloning}
        onDuplicateCalendar={ctrl.handleDuplicateCalendar}
        isManualCreateOpen={ctrl.isManualCreateOpen}
        onCloseManualCreate={() => ctrl.setIsManualCreateOpen(false)}
        onCreateManualCalendar={ctrl.handleCreateManualCalendar}
        isNodeInspectorOpen={ctrl.isNodeInspectorOpen}
        editingEvent={ctrl.editingEvent}
        defaultWeekNumber={ctrl.defaultWeekNumber}
        onCloseNodeInspector={() => ctrl.setIsNodeInspectorOpen(false)}
        onSaveEvent={ctrl.handleSaveEvent}
        onDeleteEvent={ctrl.handleDeleteEvent}
        isEditAudienceOpen={ctrl.isEditAudienceOpen}
        onCloseEditAudience={() => ctrl.setIsEditAudienceOpen(false)}
        onSaveAudience={ctrl.handleSaveAudience}
        isCsvModalOpen={ctrl.isCsvModalOpen}
        onCloseCsvModal={() => ctrl.setIsCsvModalOpen(false)}
        onCommitCsvImport={ctrl.handleCommitCsvImport}
        isPreviewOpen={ctrl.isPreviewOpen}
        onClosePreview={() => ctrl.setIsPreviewOpen(false)}
        confirmModal={ctrl.confirmModal}
        onCloseConfirmModal={() => ctrl.setConfirmModal(null)}
      />
    </View>
  );
}

export default AdminCalendarScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
});
