import React from "react";
import { View, Text, StyleSheet, Pressable, useWindowDimensions } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { fontFamily } from "../constants";

interface ActionTilesRowProps {
  onAddEvent: () => void;
  onImport: () => void;
  onPreview: () => void;
  onArchive: () => void;
  isArchived?: boolean;
}

export const ActionTilesRow: React.FC<ActionTilesRowProps> = ({
  onAddEvent,
  onImport,
  onPreview,
  onArchive,
  isArchived = false,
}) => {
  const { width } = useWindowDimensions();
  const isCompact = width < 360;

  return (
    <View style={[styles.container, isCompact && styles.containerCompact]}>
      {/* 1. Add Event (Emerald) */}
      <Pressable
        style={({ pressed }) => [
          styles.tile,
          styles.addTile,
          isCompact && styles.tileCompact,
          pressed && styles.tilePressed,
        ]}
        android_ripple={{ color: "rgba(4, 120, 87, 0.14)" }}
        hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
        onPress={onAddEvent}
        accessible={true}
        accessibilityRole="button"
        accessibilityState={{ selected: false }}
        accessibilityLabel="Add Event"
      >
        <View style={styles.iconWrap}>
          <Feather name="plus-circle" size={17} color={colors.semantic.emerald.darker} />
        </View>
        <Text
          style={[styles.tileText, { color: colors.semantic.emerald.darker }]}
          numberOfLines={1}
          maxFontSizeMultiplier={1.2}
        >
          Add Event
        </Text>
      </Pressable>

      {/* 2. Import (Violet) */}
      <Pressable
        style={({ pressed }) => [
          styles.tile,
          styles.importTile,
          isCompact && styles.tileCompact,
          pressed && styles.tilePressed,
        ]}
        android_ripple={{ color: "rgba(109, 40, 217, 0.14)" }}
        hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
        onPress={onImport}
        accessible={true}
        accessibilityRole="button"
        accessibilityState={{ selected: false }}
        accessibilityLabel="Import CSV"
      >
        <View style={styles.iconWrap}>
          <Feather name="file-text" size={17} color={colors.semantic.violet.deep} />
        </View>
        <Text
          style={[styles.tileText, { color: colors.semantic.violet.deep }]}
          numberOfLines={1}
          maxFontSizeMultiplier={1.2}
        >
          Import
        </Text>
      </Pressable>

      {/* 3. Preview (Sky) */}
      <Pressable
        style={({ pressed }) => [
          styles.tile,
          styles.previewTile,
          isCompact && styles.tileCompact,
          pressed && styles.tilePressed,
        ]}
        android_ripple={{ color: "rgba(3, 105, 161, 0.14)" }}
        hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
        onPress={onPreview}
        accessible={true}
        accessibilityRole="button"
        accessibilityState={{ selected: false }}
        accessibilityLabel="Preview student view"
      >
        <View style={styles.iconWrap}>
          <Feather name="eye" size={17} color={colors.semantic.sky.deep} />
        </View>
        <Text
          style={[styles.tileText, { color: colors.semantic.sky.deep }]}
          numberOfLines={1}
          maxFontSizeMultiplier={1.2}
        >
          Preview
        </Text>
      </Pressable>

      {/* 4. Archive / Restore (Slate / Amber) */}
      <Pressable
        style={({ pressed }) => [
          styles.tile,
          isArchived ? styles.restoreTile : styles.archiveTile,
          isCompact && styles.tileCompact,
          pressed && styles.tilePressed,
        ]}
        android_ripple={{
          color: isArchived ? "rgba(180, 83, 9, 0.14)" : "rgba(71, 85, 105, 0.14)",
        }}
        hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
        onPress={onArchive}
        accessible={true}
        accessibilityRole="button"
        accessibilityState={{ selected: false }}
        accessibilityLabel={isArchived ? "Restore calendar" : "Archive calendar"}
      >
        <View style={styles.iconWrap}>
          <Feather
            name={isArchived ? "rotate-ccw" : "archive"}
            size={17}
            color={isArchived ? colors.semantic.amber.deep : colors.slate600}
          />
        </View>
        <Text
          style={[
            styles.tileText,
            { color: isArchived ? colors.semantic.amber.deep : colors.slate600 },
          ]}
          numberOfLines={1}
          maxFontSizeMultiplier={1.2}
        >
          {isArchived ? "Restore" : "Archive"}
        </Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  containerCompact: {
    flexWrap: "wrap",
  },
  tile: {
    flex: 1,
    minHeight: 68,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    overflow: "hidden",
  },
  tileCompact: {
    flexGrow: 1,
    flexBasis: "47%",
    minWidth: "46%",
  },
  tilePressed: {
    opacity: 0.85,
  },
  addTile: {
    backgroundColor: colors.semantic.emerald.tint,
    borderColor: colors.semantic.emerald.mintBorderStrong,
  },
  importTile: {
    backgroundColor: colors.semantic.violet.tint,
    borderColor: colors.semantic.violet.border,
  },
  previewTile: {
    backgroundColor: colors.semantic.sky.tint,
    borderColor: colors.semantic.sky.border,
  },
  archiveTile: {
    backgroundColor: colors.adminBackground,
    borderColor: colors.slate200,
  },
  restoreTile: {
    backgroundColor: colors.semantic.amber.tint,
    borderColor: colors.semantic.amber.border,
  },
  iconWrap: {
    marginBottom: 4,
  },
  tileText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "700",
    includeFontPadding: false,
  },
});
