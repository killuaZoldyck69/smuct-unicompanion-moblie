import React from "react";
import { StyleProp, StyleSheet, Text, TextStyle, View } from "react-native";
import type { SemesterDisplayParts } from "@/utils/academic-ordinal";

interface SemesterOrdinalTextProps {
  parts: SemesterDisplayParts;
  baseStyle: StyleProp<TextStyle>;
  supStyle: StyleProp<TextStyle>;
}

export const SemesterOrdinalText = React.memo(function SemesterOrdinalText({
  parts,
  baseStyle,
  supStyle,
}: SemesterOrdinalTextProps) {
  return (
    <View style={styles.row}>
      <Text style={baseStyle} maxFontSizeMultiplier={1.25}>
        {parts.numberPart}
      </Text>
      {!!parts.suffix && (
        <Text style={supStyle} maxFontSizeMultiplier={1.25}>
          {parts.suffix}
        </Text>
      )}
      <Text style={baseStyle} maxFontSizeMultiplier={1.25}>
        {parts.trailingText}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
});
