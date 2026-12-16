import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { BENTO, fontFamily } from "../constants";

interface ProfileSectionProps {
  title: string;
  children: React.ReactNode;
}

export function ProfileSection({ title, children }: ProfileSectionProps) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.sectionCard}>{children}</View>
    </View>
  );
}

export interface InfoRowAction {
  icon: keyof typeof Feather.glyphMap;
  accessibilityLabel: string;
  onPress: () => void;
}

interface InfoRowProps {
  icon: keyof typeof Feather.glyphMap;
  iconColor?: string;
  iconBg?: string;
  label: string;
  value: string;
  isPlaceholder?: boolean;
  multiline?: boolean;
  isLast?: boolean;
  action?: InfoRowAction;
}

export const InfoRow = React.memo(function InfoRow({
  icon,
  iconColor = BENTO.slate,
  iconBg = colors.slate100,
  label,
  value,
  isPlaceholder = false,
  multiline = false,
  isLast = false,
  action,
}: InfoRowProps) {
  return (
    <View
      style={[styles.row, !isLast && styles.rowDivider]}
      accessible={!action}
      accessibilityLabel={!action ? `${label}: ${value}` : undefined}
    >
      <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
        <Feather
          name={icon}
          size={15}
          color={iconColor}
          importantForAccessibility="no"
        />
      </View>

      <View style={styles.textCol}>
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        <Text
          style={[styles.value, isPlaceholder && styles.valuePlaceholder]}
          numberOfLines={multiline ? 3 : 1}
          selectable={!isPlaceholder}
        >
          {value}
        </Text>
      </View>

      {action && !isPlaceholder ? (
        <Pressable
          onPress={action.onPress}
          style={({ pressed }) => [
            styles.actionBtn,
            pressed && styles.actionBtnPressed,
          ]}
          android_ripple={{ color: colors.navyAlpha08, borderless: true }}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={action.accessibilityLabel}
        >
          <Feather
            name={action.icon}
            size={15}
            color={BENTO.blueText}
            importantForAccessibility="no"
          />
        </Pressable>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  section: {
    marginTop: 18,
  },
  sectionTitle: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    color: BENTO.slate,
    letterSpacing: 0.7,
    textTransform: "uppercase",
    marginBottom: 8,
    marginLeft: 4,
  },
  sectionCard: {
    backgroundColor: BENTO.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BENTO.border,
    paddingHorizontal: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 56,
    paddingVertical: 10,
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.navyAlpha06,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  label: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "600",
    color: BENTO.slate,
  },
  value: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: BENTO.navy,
    marginTop: 2,
    lineHeight: 19,
  },
  valuePlaceholder: {
    fontWeight: "500",
    fontStyle: "italic",
    color: BENTO.slate,
  },
  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: BENTO.blueSoft,
    borderWidth: 1,
    borderColor: BENTO.blueBorder,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 10,
  },
  actionBtnPressed: {
    opacity: 0.7,
  },
});
