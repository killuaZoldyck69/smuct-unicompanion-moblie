import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { bulkGradingStyles as styles } from "./styles";

interface BulkQuickActionsMenuProps {
  totalMarks: number;
  isOffline: boolean;
  isConfirmingReset: boolean;
  onFillFullMarks: () => void;
  onFillMissingZero: () => void;
  onResetChanges: () => void;
}

export function BulkQuickActionsMenu({
  totalMarks,
  isOffline,
  isConfirmingReset,
  onFillFullMarks,
  onFillMissingZero,
  onResetChanges,
}: BulkQuickActionsMenuProps) {
  return (
    <View style={styles.quickActionDropdown}>
      <Text style={styles.quickActionHeading}>Batch Quick Actions</Text>
      <View style={styles.quickActionButtonsRow}>
        <TouchableOpacity
          style={styles.quickActionOption}
          onPress={onFillFullMarks}
        >
          <Feather
            name="award"
            size={14}
            color="#16a34a"
            style={{ marginRight: 6 }}
          />
          <Text style={styles.quickActionOptionText}>
            Fill Ungraded with Full ({totalMarks})
          </Text>
        </TouchableOpacity>

        {!isOffline && (
          <TouchableOpacity
            style={styles.quickActionOption}
            onPress={onFillMissingZero}
          >
            <Feather
              name="user-x"
              size={14}
              color="#ef4444"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.quickActionOptionText}>Fill Missing with 0</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.quickActionOption}
          onPress={onResetChanges}
        >
          <Feather
            name="rotate-ccw"
            size={14}
            color={isConfirmingReset ? "#dc2626" : "#64748b"}
            style={{ marginRight: 6 }}
          />
          <Text
            style={[
              styles.quickActionOptionText,
              isConfirmingReset && { color: "#dc2626" },
            ]}
          >
            {isConfirmingReset
              ? "Tap again to confirm reset"
              : "Reset All Changes"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
