import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import {
  formatAlumniBatchDisplay,
  isSafeAlumniImageUrl,
} from "@/features/alumni/alumni-logic";
import { BENTO, fontFamily } from "../constants";
import { AlumniItem } from "../types";
import { getDeptTheme, getInitials } from "../utils";

interface AlumniCardProps {
  item: AlumniItem;
  onSelect: (item: AlumniItem) => void;
  isAdmin?: boolean;
  onEdit?: (item: AlumniItem) => void;
  onDelete?: (item: AlumniItem) => void;
}

export const AlumniCard: React.FC<AlumniCardProps> = React.memo(
  ({ item, onSelect, isAdmin = false, onEdit, onDelete }) => {
    const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);

    const role = item.currentPosition || "Alumni";
    const company = item.currentCompany;
    const year = item.graduationYear;
    const batch = item.batch;
    const deptTheme = getDeptTheme(item.department);
    const imageUrl = item.image || null;
    const hasImage =
      isSafeAlumniImageUrl(imageUrl) && failedImageUrl !== imageUrl;

    const hasAdminActions = isAdmin && Boolean(onEdit || onDelete);
    const hasBothAdminActions = Boolean(onEdit && onDelete);

    const handleSelect = useCallback(() => {
      onSelect(item);
    }, [item, onSelect]);

    const handleEdit = useCallback(() => {
      onEdit?.(item);
    }, [item, onEdit]);

    const handleDelete = useCallback(() => {
      onDelete?.(item);
    }, [item, onDelete]);

    const roleCompany = [role, company].filter(Boolean).join(" · ");
    const batchDisplay = formatAlumniBatchDisplay(batch, year);
    const tertiaryDisplay = item.studentId
      ? `${batchDisplay} · ID: ${item.studentId}`
      : batchDisplay;

    return (
      <View style={styles.card}>
        <TouchableOpacity
          style={styles.cardPressable}
          activeOpacity={0.7}
          onPress={handleSelect}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={`Alumni: ${item.name}, ${roleCompany}. ${batchDisplay}. Tap to view profile.`}
        >
          <View style={styles.avatarWrap}>
            {hasImage ? (
              <Image
                source={{ uri: imageUrl! }}
                style={styles.avatarImg}
                contentFit="cover"
                cachePolicy="memory-disk"
                transition={150}
                onError={() => setFailedImageUrl(imageUrl)}
              />
            ) : (
              <View
                style={[
                  styles.avatarFallback,
                  {
                    backgroundColor: deptTheme.bg,
                    borderColor: deptTheme.border,
                  },
                ]}
              >
                <Text style={[styles.avatarInitial, { color: deptTheme.text }]}>
                  {getInitials(item.name)}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.infoCol}>
            <View style={styles.topRow}>
              <Text style={styles.name} numberOfLines={1}>
                {item.name}
              </Text>
              <View
                style={[styles.deptBadge, { backgroundColor: deptTheme.bg }]}
              >
                <Text style={[styles.deptBadgeText, { color: deptTheme.text }]}>
                  {deptTheme.badge}
                </Text>
              </View>
            </View>

            <Text style={styles.roleCompany} numberOfLines={1}>
              {roleCompany}
            </Text>

            <View style={styles.bottomRow}>
              <Text style={styles.batchText} numberOfLines={1}>
                {tertiaryDisplay}
              </Text>

              {hasAdminActions ? (
                <View
                  style={[
                    styles.adminActionSpacer,
                    !hasBothAdminActions && styles.adminActionSpacerSingle,
                  ]}
                  accessible={false}
                  importantForAccessibility="no-hide-descendants"
                />
              ) : !isAdmin ? (
                <View style={styles.chevronWrap}>
                  <Feather
                    name="chevron-right"
                    size={15}
                    color={BENTO.placeholder}
                  />
                </View>
              ) : null}
            </View>
          </View>
        </TouchableOpacity>

        {hasAdminActions && (
          <View style={styles.adminActionGroup}>
            {onEdit && (
              <TouchableOpacity
                style={styles.adminEditBtn}
                onPress={handleEdit}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Edit ${item.name}`}
                activeOpacity={0.7}
              >
                <Feather name="edit-2" size={13} color={BENTO.navy} />
              </TouchableOpacity>
            )}
            {onDelete && (
              <TouchableOpacity
                style={styles.adminDeleteBtn}
                onPress={handleDelete}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Delete ${item.name}`}
                activeOpacity={0.7}
              >
                <Feather name="trash-2" size={13} color={BENTO.rose} />
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  card: {
    position: "relative",
    backgroundColor: BENTO.card,
    borderRadius: 20,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: BENTO.borderSubtle,
    ...Platform.select({
      ios: {
        shadowColor: BENTO.navy,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.02,
        shadowRadius: 4,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  cardPressable: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  avatarWrap: {
    marginRight: 14,
  },
  avatarImg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: BENTO.borderCard,
  },
  avatarFallback: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: {
    fontFamily,
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  infoCol: {
    flex: 1,
    justifyContent: "center",
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 3,
  },
  name: {
    fontFamily,
    fontSize: 15.5,
    fontWeight: "700",
    color: BENTO.textPrimary,
    letterSpacing: -0.2,
    flex: 1,
    marginRight: 8,
  },
  deptBadge: {
    paddingHorizontal: 9,
    paddingVertical: 2.5,
    borderRadius: 12,
  },
  deptBadgeText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
  },
  roleCompany: {
    fontFamily,
    fontSize: 13,
    fontWeight: "500",
    color: BENTO.slate,
    lineHeight: 18,
    marginBottom: 2,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 3,
  },
  batchText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "400",
    color: BENTO.textMuted,
    flex: 1,
    marginRight: 8,
  },
  chevronWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  adminActionSpacer: {
    width: 72,
    height: 32,
  },
  adminActionSpacerSingle: {
    width: 32,
  },
  adminActionGroup: {
    position: "absolute",
    right: 16,
    bottom: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    zIndex: 1,
  },
  adminEditBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: BENTO.slateSubtle,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BENTO.border,
  },
  adminDeleteBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: BENTO.roseBg,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BENTO.roseBorder,
  },
});
