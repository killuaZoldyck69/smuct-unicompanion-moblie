import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AcademicCalendarItem } from "@/services/calendar-service";
import { colors } from "@/theme/colors";
import { fontFamily } from "../constants";

interface CalendarActionsSheetProps {
  visible: boolean;
  calendar: AcademicCalendarItem;
  onClose: () => void;
  onOpenDetail: (id: string) => void;
  onDuplicate: (id: string) => void;
  onExportCsv?: (id: string, semester: string, academicYear?: number) => void;
  onPublish: () => void;
  onRevert: () => void;
  onArchive: () => void;
  onDelete: () => void;
}

export const CalendarActionsSheet: React.FC<CalendarActionsSheetProps> = ({
  visible,
  calendar,
  onClose,
  onOpenDetail,
  onDuplicate,
  onExportCsv,
  onPublish,
  onRevert,
  onArchive,
  onDelete,
}) => {
  const insets = useSafeAreaInsets();
  const isPub = calendar.status === "PUBLISHED";
  const isDraft = calendar.status === "DRAFT";
  const isArchived = calendar.status === "ARCHIVED";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <Pressable
        style={[styles.modalOverlay, { paddingTop: Math.max(insets.top, 24) }]}
        onPress={onClose}
      >
        <View
          style={[styles.menuSheet, { paddingBottom: Math.max(insets.bottom + 16, 24) }]}
          onStartShouldSetResponder={() => true}
        >
          <View style={styles.menuHeader}>
            <View style={styles.headerTextCol}>
              <Text style={styles.menuTitle} numberOfLines={1}>
                {calendar.title}
              </Text>
              <Text style={styles.menuSubtitle}>
                {calendar.semester} {calendar.academicYear || ""} • {calendar.status}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [styles.closeBtn, pressed && styles.btnPressed]}
              android_ripple={{ color: "rgba(15, 23, 42, 0.1)", borderless: true }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Close actions menu"
            >
              <Feather name="x" size={18} color={colors.navyInk} />
            </Pressable>
          </View>

          <Pressable
            style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
            android_ripple={{ color: "rgba(15, 23, 42, 0.06)" }}
            onPress={() => {
              onClose();
              onOpenDetail(calendar.id);
            }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Open Timeline and Schedule"
          >
            <Feather name="calendar" size={16} color={colors.navyInk} />
            <Text style={styles.menuItemText}>Open Timeline & Schedule</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
            android_ripple={{ color: "rgba(15, 23, 42, 0.06)" }}
            onPress={() => {
              onClose();
              onDuplicate(calendar.id);
            }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Clone to New Draft"
          >
            <Feather name="copy" size={16} color={colors.navyInk} />
            <Text style={styles.menuItemText}>Clone to New Draft</Text>
          </Pressable>

          {onExportCsv && (
            <Pressable
              style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
              android_ripple={{ color: "rgba(3, 105, 161, 0.08)" }}
              onPress={() => {
                onClose();
                onExportCsv(calendar.id, calendar.semester, calendar.academicYear);
              }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Export Schedule CSV"
            >
              <Feather name="download" size={16} color={colors.semantic.sky.deep} />
              <Text style={[styles.menuItemText, { color: colors.semantic.sky.deep }]}>
                Export Schedule CSV
              </Text>
            </Pressable>
          )}

          {isDraft && (
            <Pressable
              style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
              android_ripple={{ color: "rgba(4, 120, 87, 0.08)" }}
              onPress={onPublish}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Publish to Students"
            >
              <Feather name="check-circle" size={16} color={colors.semantic.emerald.darker} />
              <Text style={[styles.menuItemText, { color: colors.semantic.emerald.darker }]}>
                Publish to Students
              </Text>
            </Pressable>
          )}

          {isPub && (
            <Pressable
              style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
              android_ripple={{ color: "rgba(180, 83, 9, 0.08)" }}
              onPress={onRevert}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Revert to Draft"
            >
              <Feather name="corner-up-left" size={16} color={colors.semantic.amber.deep} />
              <Text style={[styles.menuItemText, { color: colors.semantic.amber.deep }]}>
                Revert to Draft
              </Text>
            </Pressable>
          )}

          {isArchived ? (
            <>
              <Pressable
                style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
                android_ripple={{ color: "rgba(3, 105, 161, 0.08)" }}
                onPress={onRevert}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Restore to Draft"
              >
                <Feather name="rotate-ccw" size={16} color={colors.semantic.sky.deep} />
                <Text style={[styles.menuItemText, { color: colors.semantic.sky.deep }]}>
                  Restore to Draft
                </Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
                android_ripple={{ color: "rgba(4, 120, 87, 0.08)" }}
                onPress={onPublish}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Publish Directly"
              >
                <Feather name="send" size={16} color={colors.semantic.emerald.darker} />
                <Text style={[styles.menuItemText, { color: colors.semantic.emerald.darker }]}>
                  Publish Directly
                </Text>
              </Pressable>
            </>
          ) : (
            <Pressable
              style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
              android_ripple={{ color: "rgba(71, 85, 105, 0.08)" }}
              onPress={onArchive}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Archive Calendar"
            >
              <Feather name="archive" size={16} color={colors.slate600} />
              <Text style={styles.menuItemText}>Archive Calendar</Text>
            </Pressable>
          )}

          <Pressable
            style={({ pressed }) => [
              styles.menuItem,
              { borderBottomWidth: 0 },
              pressed && styles.menuItemPressed,
            ]}
            android_ripple={{ color: "rgba(220, 38, 38, 0.08)" }}
            onPress={onDelete}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Delete Calendar"
          >
            <Feather name="trash-2" size={16} color={colors.semantic.red.accent} />
            <Text style={[styles.menuItemText, { color: colors.semantic.red.accent }]}>
              Delete Calendar
            </Text>
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    justifyContent: "flex-end",
  },
  menuSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 18,
  },
  menuHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
    marginBottom: 8,
  },
  headerTextCol: {
    flex: 1,
    marginRight: 8,
  },
  menuTitle: {
    fontFamily,
    fontSize: 16,
    fontWeight: "800",
    color: colors.navyInk,
  },
  menuSubtitle: {
    fontFamily,
    fontSize: 11,
    color: colors.slate600,
    marginTop: 2,
    fontWeight: "500",
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.slate100,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  btnPressed: {
    opacity: 0.85,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.adminBackground,
    gap: 12,
  },
  menuItemPressed: {
    backgroundColor: colors.adminBackground,
  },
  menuItemText: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "600",
    color: colors.navyInk,
  },
});
