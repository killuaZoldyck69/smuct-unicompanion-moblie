import React from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Pressable,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import type { BusScheduleItem } from "@/features/bus/types";
import { ADMIN_BUS_THEME, fontFamily, titleFontFamily } from "../constants";

interface BusDeleteModalProps {
  route: BusScheduleItem | null;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const BusDeleteModal = React.memo(function BusDeleteModal({
  route,
  isDeleting,
  onCancel,
  onConfirm,
}: BusDeleteModalProps) {
  return (
    <Modal
      visible={Boolean(route)}
      animationType="fade"
      transparent={true}
      statusBarTranslucent={true}
      onRequestClose={() => {
        if (!isDeleting) {
          onCancel();
        }
      }}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => {
            if (!isDeleting) {
              onCancel();
            }
          }}
          accessible={false}
        />

        {route ? (
          <View style={styles.dialogCard}>
            <View style={styles.iconCircle}>
              <Feather
                name="trash-2"
                size={26}
                color={colors.semantic.red.accent}
              />
            </View>

            <Text style={styles.title}>Delete Bus Route?</Text>
            <Text style={styles.desc}>
              This permanently removes this shuttle route from student and teacher schedules.
            </Text>

            <View style={styles.summaryBox}>
              <Text style={styles.summaryRoute} numberOfLines={2}>
                {route.route}
              </Text>
              <Text style={styles.summaryMeta}>
                {route.departureTime} • {route.busNumber}
              </Text>
            </View>

            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={onCancel}
                disabled={isDeleting}
                activeOpacity={0.8}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Cancel route deletion"
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.confirmBtn, isDeleting && styles.disabledBtn]}
                onPress={onConfirm}
                disabled={isDeleting}
                activeOpacity={0.85}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Confirm deleting ${route.route}`}
              >
                {isDeleting ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.confirmText}>Delete Route</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.scrimDark,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  dialogCard: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: colors.white,
    borderRadius: ADMIN_BUS_THEME.cardRadius,
    padding: 24,
    alignItems: "center",
    ...ADMIN_BUS_THEME.heroShadow,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.semantic.red.tint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  title: {
    fontFamily: titleFontFamily,
    fontSize: 19,
    fontWeight: "800",
    color: colors.onSurface,
    marginBottom: 6,
    textAlign: "center",
  },
  desc: {
    fontFamily,
    fontSize: 13,
    lineHeight: 19,
    color: colors.slate500,
    textAlign: "center",
    marginBottom: 16,
  },
  summaryBox: {
    width: "100%",
    backgroundColor: colors.slate50,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.slate200,
    marginBottom: 20,
    alignItems: "center",
  },
  summaryRoute: {
    fontFamily: titleFontFamily,
    fontSize: 14,
    fontWeight: "800",
    color: colors.onSurface,
    textAlign: "center",
  },
  summaryMeta: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: colors.slate500,
    marginTop: 3,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  cancelBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: colors.slate700,
  },
  confirmBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: colors.semantic.red.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "800",
    color: colors.white,
  },
  disabledBtn: {
    opacity: 0.65,
  },
});
