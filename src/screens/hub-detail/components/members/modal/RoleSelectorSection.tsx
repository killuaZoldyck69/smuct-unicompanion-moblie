import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { HubRole } from "@/types/member.types";
import { colors } from "@/theme/colors";
import { BENTO, fontFamily, ROLE_CONFIG } from "../constants";

interface RoleSelectorSectionProps {
  currentRole: HubRole;
  availableRoles: HubRole[];
  pendingRole?: HubRole | null;
  isPending: boolean;
  onSelectRole: (role: HubRole) => void;
}

const ROLE_HINT: Partial<Record<HubRole, string>> = {
  STUDENT: "Regular member",
  CR: "Class representative",
};

export const RoleSelectorSection = React.memo(function RoleSelectorSection({
  currentRole,
  availableRoles,
  pendingRole = null,
  isPending,
  onSelectRole,
}: RoleSelectorSectionProps) {
  return (
    <View style={styles.sectionWrap}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        Hub role
      </Text>

      <View style={styles.roleRow} accessibilityRole="radiogroup">
        {availableRoles.map((role) => {
          const isCurrent = currentRole === role;
          const isUpdatingThis = isPending && pendingRole === role;
          const roleMeta = ROLE_CONFIG[role] || ROLE_CONFIG.STUDENT;
          const isDisabled = isPending || isCurrent;

          return (
            <Pressable
              key={role}
              disabled={isDisabled}
              onPress={() => onSelectRole(role)}
              android_ripple={{ color: colors.navyAlpha08 }}
              style={({ pressed }) => [
                styles.roleCard,
                isCurrent && styles.roleCardCurrent,
                pressed && !isDisabled && styles.roleCardPressed,
                isPending && !isUpdatingThis && !isCurrent && styles.roleCardDimmed,
              ]}
              accessibilityRole="radio"
              accessibilityLabel={
                isCurrent
                  ? `${roleMeta.title}, current role`
                  : `Set role to ${roleMeta.title}`
              }
              accessibilityState={{
                checked: isCurrent,
                disabled: isDisabled,
                busy: isUpdatingThis,
              }}
            >
              <View style={styles.cardTop}>
                <View
                  style={[styles.roleIcon, { backgroundColor: roleMeta.bg }]}
                >
                  <Feather
                    name={roleMeta.icon}
                    size={16}
                    color={roleMeta.color}
                    importantForAccessibility="no"
                  />
                </View>

                {isUpdatingThis ? (
                  <ActivityIndicator size="small" color={BENTO.navy} />
                ) : (
                  <View
                    style={[styles.radio, isCurrent && styles.radioChecked]}
                  >
                    {isCurrent ? (
                      <Feather
                        name="check"
                        size={12}
                        color={colors.white}
                        importantForAccessibility="no"
                      />
                    ) : null}
                  </View>
                )}
              </View>

              <Text
                style={[styles.roleTitle, isCurrent && styles.roleTitleCurrent]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.25}
              >
                {roleMeta.title}
              </Text>
              <Text
                style={styles.roleHint}
                numberOfLines={1}
                maxFontSizeMultiplier={1.25}
              >
                {isCurrent ? "Current role" : ROLE_HINT[role] || "Tap to assign"}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  sectionWrap: {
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
  roleRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  roleCard: {
    flex: 1,
    minWidth: 136,
    minHeight: 96,
    backgroundColor: BENTO.card,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: BENTO.border,
    padding: 12,
    overflow: "hidden",
  },
  roleCardCurrent: {
    backgroundColor: BENTO.mintSoft,
    borderColor: colors.semantic.emerald.light,
  },
  roleCardPressed: {
    opacity: 0.85,
  },
  roleCardDimmed: {
    opacity: 0.55,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  roleIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.slate300,
    alignItems: "center",
    justifyContent: "center",
  },
  radioChecked: {
    backgroundColor: colors.semantic.emerald.accent,
    borderColor: colors.semantic.emerald.accent,
  },
  roleTitle: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: BENTO.navy,
    includeFontPadding: false,
  },
  roleTitleCurrent: {
    color: BENTO.mintText,
  },
  roleHint: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "500",
    color: BENTO.slate,
    marginTop: 2,
    includeFontPadding: false,
  },
});
