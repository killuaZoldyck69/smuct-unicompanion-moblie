import React from "react";
import { StyleSheet, View } from "react-native";
import { CGPA_THEME } from "../constants";

export const CgpaSkeleton = React.memo(function CgpaSkeleton() {
  return (
    <View
      style={styles.stack}
      accessible={true}
      accessibilityLabel="Loading calculator"
    >
      <View style={styles.hero} />
      <View style={styles.banner} />
      <View style={styles.banner} />
      <View style={styles.courseCard} />
    </View>
  );
});

const styles = StyleSheet.create({
  stack: {
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
    gap: 14,
  },
  hero: {
    height: 168,
    borderRadius: CGPA_THEME.cardRadius,
    backgroundColor: CGPA_THEME.surfaceMuted,
  },
  banner: {
    height: 64,
    borderRadius: CGPA_THEME.innerCardRadius,
    backgroundColor: CGPA_THEME.surfaceMuted,
  },
  courseCard: {
    height: 176,
    borderRadius: CGPA_THEME.innerCardRadius,
    backgroundColor: CGPA_THEME.surfaceMuted,
  },
});
