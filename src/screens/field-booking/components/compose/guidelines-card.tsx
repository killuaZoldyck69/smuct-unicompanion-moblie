import React, { memo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { FIELD_LIMITS } from "@/features/field-booking/field-logic";
import { FIELD_THEME } from "../../constants";

export const GuidelinesCard = memo(function GuidelinesCard() {
  return (
    <View style={styles.guidelinesCard}>
      <View style={styles.guidelinesHeader}>
        <Feather
          name="info"
          size={15}
          color={FIELD_THEME.navy}
          style={styles.headerIcon}
        />
        <Text style={styles.guidelinesTitle}>Campus Ground Guidelines</Text>
      </View>
      <Text style={styles.guidelinesItem}>
        • Reservations require sports committee or admin approval.
      </Text>
      <Text style={styles.guidelinesItem}>
        • Slots must be {FIELD_LIMITS.minDurationMinutes} minutes to{" "}
        {FIELD_LIMITS.maxDurationMinutes / 60} hours long, up to{" "}
        {FIELD_LIMITS.maxAdvanceDays} days in advance.
      </Text>
      <Text style={styles.guidelinesItem}>
        • Please keep the ground clean and bring your student ID.
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  guidelinesCard: {
    backgroundColor: FIELD_THEME.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: FIELD_THEME.border,
    marginTop: 6,
  },
  guidelinesHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  headerIcon: {
    marginRight: 6,
  },
  guidelinesTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: FIELD_THEME.navy,
  },
  guidelinesItem: {
    fontSize: 11,
    color: FIELD_THEME.slate,
    lineHeight: 18,
  },
});
