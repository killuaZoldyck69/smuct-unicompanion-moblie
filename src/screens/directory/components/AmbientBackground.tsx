import React from "react";
import { View, StyleSheet } from "react-native";
import { colors } from "@/theme/colors";

interface AmbientBackgroundProps {
  topInset: number;
}

export const AmbientBackground = React.memo(
  ({ topInset }: AmbientBackgroundProps) => {
    return (
      <>
        <View pointerEvents="none" style={styles.ambientTopLeft} />
        <View
          pointerEvents="none"
          style={[styles.ambientTopRight, { top: topInset + 4 }]}
        />
      </>
    );
  },
);

const styles = StyleSheet.create({
  ambientTopLeft: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 145,
    height: 120,
    borderBottomRightRadius: 85,
    borderBottomLeftRadius: 15,
    backgroundColor: colors.auth.cornerPurple,
    opacity: 0.85,
  },
  ambientTopRight: {
    position: "absolute",
    right: -25,
    width: 125,
    height: 125,
    borderRadius: 62.5,
    backgroundColor: colors.semantic.amber.soft,
    opacity: 0.85,
  },
});
