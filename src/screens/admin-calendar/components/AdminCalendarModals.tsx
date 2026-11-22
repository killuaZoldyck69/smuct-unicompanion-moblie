import React from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/theme/colors";
import {
  AcademicCalendarItem,
  AcademicEventItem,
  CreateAcademicCalendarInput,
  CreateEventInput,
  UpdateEventInput,
} from "@/services/calendar-service";
import { BENTO_COLORS, fontFamily } from "../constants";
import { AcademicCalendarScreen } from "../../academic-calendar";
import { AdminConfirmModal } from "./AdminConfirmModal";
import { CreateCalendarModal } from "./CreateCalendarModal";
import { CalendarMetaInput, CsvImportModal } from "./CsvImportModal";
import { EditAudienceModal } from "./EditAudienceModal";
import { NodeInspectorModal } from "./NodeInspectorModal";
import { adminCalendarSharedStyles } from "./adminCalendarStyles";
import type { AdminConfirmState } from "../hooks/useAdminCalendarController";

interface AdminCalendarModalsProps {
  isTablet: boolean;
  calendars: AcademicCalendarItem[];
  selectedCalendarId: string | null;
  selectedCalendar?: AcademicCalendarItem | null;
  isMethodChoiceOpen: boolean;
  onCloseMethodChoice: () => void;
  onChooseManualCreate: () => void;
  onChooseImportCsv: () => void;
  onChooseDuplicate: () => void;
  isDuplicateModalOpen: boolean;
  onCloseDuplicateModal: () => void;
  isCloning: boolean;
  onDuplicateCalendar: (id: string) => void;
  isManualCreateOpen: boolean;
  onCloseManualCreate: () => void;
  onCreateManualCalendar: (payload: CreateAcademicCalendarInput) => Promise<string | undefined>;
  isNodeInspectorOpen: boolean;
  editingEvent: AcademicEventItem | null;
  defaultWeekNumber?: number | null;
  onCloseNodeInspector: () => void;
  onSaveEvent: (payload: CreateEventInput | UpdateEventInput) => Promise<void>;
  onDeleteEvent: (eventId: string, title: string) => Promise<boolean>;
  isEditAudienceOpen: boolean;
  onCloseEditAudience: () => void;
  onSaveAudience: (payload: {
    title?: string;
    semester?: string;
    academicYear?: number;
    targetFaculties: string[];
    targetPrograms: string[];
    semesterDuration: string;
    targetBatch: string;
  }) => Promise<void>;
  isCsvModalOpen: boolean;
  onCloseCsvModal: () => void;
  onCommitCsvImport: (csvContent: string, meta?: CalendarMetaInput) => Promise<void>;
  isPreviewOpen: boolean;
  onClosePreview: () => void;
  confirmModal: AdminConfirmState | null;
  onCloseConfirmModal: () => void;
}

export const AdminCalendarModals: React.FC<AdminCalendarModalsProps> = ({
  isTablet,
  calendars,
  selectedCalendarId,
  selectedCalendar,
  isMethodChoiceOpen,
  onCloseMethodChoice,
  onChooseManualCreate,
  onChooseImportCsv,
  onChooseDuplicate,
  isDuplicateModalOpen,
  onCloseDuplicateModal,
  isCloning,
  onDuplicateCalendar,
  isManualCreateOpen,
  onCloseManualCreate,
  onCreateManualCalendar,
  isNodeInspectorOpen,
  editingEvent,
  defaultWeekNumber,
  onCloseNodeInspector,
  onSaveEvent,
  onDeleteEvent,
  isEditAudienceOpen,
  onCloseEditAudience,
  onSaveAudience,
  isCsvModalOpen,
  onCloseCsvModal,
  onCommitCsvImport,
  isPreviewOpen,
  onClosePreview,
  confirmModal,
  onCloseConfirmModal,
}) => {
  const insets = useSafeAreaInsets();

  return (
    <>
      <Modal
        visible={isMethodChoiceOpen}
        transparent
        animationType="fade"
        onRequestClose={onCloseMethodChoice}
        statusBarTranslucent={true}
      >
        <View style={[styles.modalOverlay, { paddingTop: Math.max(insets.top, 24) }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onCloseMethodChoice} />

          <View
            style={[
              styles.choiceSheet,
              isTablet && styles.tabletSheet,
              { paddingBottom: Math.max(insets.bottom + 20, 28) },
            ]}
          >
            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.sheetTitle}>Create Academic Calendar</Text>
                <Text style={styles.sheetSubtitle}>
                  Choose how you want to build this semester.
                </Text>
              </View>
              <Pressable
                onPress={onCloseMethodChoice}
                style={({ pressed }) => [
                  styles.closeBtn,
                  pressed && adminCalendarSharedStyles.btnPressed,
                ]}
                android_ripple={{ color: "rgba(15, 23, 42, 0.1)", borderless: true }}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Close dialog"
              >
                <Feather name="x" size={18} color={colors.navyInk} />
              </Pressable>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.methodOption,
                pressed && adminCalendarSharedStyles.btnPressed,
              ]}
              android_ripple={{ color: "rgba(15, 23, 42, 0.06)" }}
              onPress={onChooseManualCreate}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Create Manually"
            >
              <View style={[styles.methodIconBox, { backgroundColor: colors.semantic.sky.soft }]}>
                <Feather name="edit-3" size={20} color={colors.semantic.sky.deep} />
              </View>
              <View style={styles.flexOne}>
                <Text style={styles.methodTitle}>Create Manually</Text>
                <Text style={styles.methodDesc}>
                  Build calendar from scratch and add individual events.
                </Text>
              </View>
              <Feather name="chevron-right" size={16} color={colors.slate500} />
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.methodOption,
                pressed && adminCalendarSharedStyles.btnPressed,
              ]}
              android_ripple={{ color: "rgba(15, 23, 42, 0.06)" }}
              onPress={onChooseImportCsv}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Import CSV"
            >
              <View
                style={[styles.methodIconBox, { backgroundColor: colors.semantic.emerald.border }]}
              >
                <Feather
                  name="upload-cloud"
                  size={20}
                  color={colors.semantic.emerald.darker}
                />
              </View>
              <View style={styles.flexOne}>
                <Text style={styles.methodTitle}>Import CSV</Text>
                <Text style={styles.methodDesc}>
                  Bulk upload your complete semester schedule from CSV.
                </Text>
              </View>
              <Feather name="chevron-right" size={16} color={colors.slate500} />
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.methodOption,
                pressed && adminCalendarSharedStyles.btnPressed,
              ]}
              android_ripple={{ color: "rgba(15, 23, 42, 0.06)" }}
              onPress={onChooseDuplicate}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Duplicate Existing Calendar"
            >
              <View style={[styles.methodIconBox, { backgroundColor: colors.semantic.amber.soft }]}>
                <Feather name="copy" size={20} color={colors.semantic.amber.deep} />
              </View>
              <View style={styles.flexOne}>
                <Text style={styles.methodTitle}>Duplicate Existing</Text>
                <Text style={styles.methodDesc}>
                  Clone an existing semester&apos;s calendar into a fresh Draft.
                </Text>
              </View>
              <Feather name="chevron-right" size={16} color={colors.slate500} />
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={isDuplicateModalOpen}
        transparent
        animationType="slide"
        onRequestClose={onCloseDuplicateModal}
        statusBarTranslucent={true}
      >
        <View style={[styles.modalOverlay, { paddingTop: Math.max(insets.top, 24) }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onCloseDuplicateModal} />

          <View
            style={[
              styles.choiceSheet,
              isTablet && styles.tabletSheet,
              { paddingBottom: Math.max(insets.bottom + 20, 28) },
            ]}
          >
            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.sheetTitle}>Clone Calendar</Text>
                <Text style={styles.sheetSubtitle}>
                  Select a semester to duplicate as a new draft
                </Text>
              </View>
              <Pressable
                onPress={onCloseDuplicateModal}
                style={({ pressed }) => [
                  styles.closeBtn,
                  pressed && adminCalendarSharedStyles.btnPressed,
                ]}
                android_ripple={{ color: "rgba(15, 23, 42, 0.1)", borderless: true }}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Close clone dialog"
              >
                <Feather name="x" size={18} color={colors.navyInk} />
              </Pressable>
            </View>

            <ScrollView style={styles.cloneListScroll}>
              {calendars.map((cal) => (
                <Pressable
                  key={cal.id}
                  style={({ pressed }) => [
                    styles.cloneRow,
                    isCloning && { opacity: 0.6 },
                    pressed && adminCalendarSharedStyles.btnPressed,
                  ]}
                  android_ripple={{ color: "rgba(15, 23, 42, 0.06)" }}
                  onPress={() => onDuplicateCalendar(cal.id)}
                  disabled={isCloning}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isCloning }}
                  accessibilityLabel={`Clone ${cal.title}`}
                >
                  <View style={styles.flexOne}>
                    <Text style={styles.cloneTitle}>{cal.title}</Text>
                    <Text style={styles.cloneSub}>
                      {cal.semester} {cal.academicYear ? `• AY ${cal.academicYear}` : ""} •{" "}
                      {cal.events?.length || 0} events
                    </Text>
                  </View>
                  <View style={styles.clonePill}>
                    <Text style={styles.clonePillText}>Clone</Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <CreateCalendarModal
        visible={isManualCreateOpen}
        onClose={onCloseManualCreate}
        onCreate={onCreateManualCalendar}
      />

      <NodeInspectorModal
        visible={isNodeInspectorOpen}
        editingEvent={editingEvent}
        defaultWeekNumber={defaultWeekNumber}
        onClose={onCloseNodeInspector}
        onSave={onSaveEvent}
        onDelete={onDeleteEvent}
      />

      {selectedCalendar && (
        <EditAudienceModal
          visible={isEditAudienceOpen}
          calendar={selectedCalendar}
          onClose={onCloseEditAudience}
          onSave={onSaveAudience}
        />
      )}

      <CsvImportModal
        visible={isCsvModalOpen}
        calendarId={selectedCalendarId}
        calendarSemester={selectedCalendar?.semester}
        onClose={onCloseCsvModal}
        onImportSuccess={onCommitCsvImport}
      />

      <Modal
        visible={isPreviewOpen}
        animationType="slide"
        onRequestClose={onClosePreview}
        statusBarTranslucent={true}
      >
        <View
          style={[
            styles.previewRoot,
            { paddingBottom: insets.bottom },
          ]}
        >
          <View
            style={[
              styles.previewBanner,
              { paddingTop: Math.max(insets.top + 8, 24) },
            ]}
          >
            <View style={styles.previewBannerLeft}>
              <Feather name="eye" size={15} color={colors.semantic.sky.deep} />
              <Text style={styles.previewBannerText} maxFontSizeMultiplier={1.2}>
                Student View Preview
              </Text>
            </View>
            <Pressable
              style={({ pressed }) => [
                styles.closePreviewBtn,
                pressed && adminCalendarSharedStyles.btnPressed,
              ]}
              android_ripple={{ color: "rgba(255, 255, 255, 0.2)" }}
              onPress={onClosePreview}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Close student preview"
            >
              <Text style={styles.closePreviewBtnText} maxFontSizeMultiplier={1.2}>
                Close
              </Text>
            </Pressable>
          </View>
          <AcademicCalendarScreen
            previewCalendar={selectedCalendar}
            onClosePreview={onClosePreview}
          />
        </View>
      </Modal>

      {confirmModal && (
        <AdminConfirmModal
          visible={confirmModal.visible}
          onClose={onCloseConfirmModal}
          onConfirm={confirmModal.onConfirm}
          variant={confirmModal.variant}
          title={confirmModal.title}
          targetBadge={confirmModal.targetBadge}
          targetBadgeIcon={confirmModal.targetBadgeIcon}
          message={confirmModal.message}
          confirmLabel={confirmModal.confirmLabel}
        />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  flexOne: { flex: 1 },
  cloneListScroll: { maxHeight: 340 },
  tabletSheet: {
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.4)",
    justifyContent: "flex-end",
  },
  choiceSheet: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 30,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
    marginBottom: 10,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0f172a",
  },
  sheetSubtitle: {
    fontSize: 12,
    color: "#64748b",
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#f1f5f9",
    justifyContent: "center",
    alignItems: "center",
  },
  methodOption: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    backgroundColor: "#f8fafc",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 10,
  },
  methodIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  methodTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0f172a",
    marginBottom: 2,
  },
  methodDesc: {
    fontSize: 11,
    color: "#64748b",
    lineHeight: 15,
  },
  cloneRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  cloneTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0f172a",
  },
  cloneSub: {
    fontSize: 11,
    color: "#64748b",
    marginTop: 2,
  },
  clonePill: {
    backgroundColor: "#fef3c7",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  clonePillText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#b45309",
  },
  previewRoot: {
    flex: 1,
    backgroundColor: BENTO_COLORS.background,
  },
  previewBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.semantic.sky.soft,
    paddingTop: 12,
    paddingBottom: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.semantic.sky.border,
  },
  previewBannerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  previewBannerText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.semantic.sky.deep,
    includeFontPadding: false,
  },
  closePreviewBtn: {
    minHeight: 34,
    backgroundColor: colors.semantic.sky.deep,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  closePreviewBtnText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: colors.white,
    includeFontPadding: false,
  },
});
