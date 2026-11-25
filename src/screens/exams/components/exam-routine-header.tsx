import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { ExamTheme, fontFamily, titleFontFamily } from "../theme";

interface HeaderProps {
  theme: ExamTheme;
}

export const ExamRoutineHeader = React.memo(function ExamRoutineHeader({
  theme,
}: HeaderProps) {
  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.topRow}>
        <View style={styles.titleGroup}>
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={1.25}
            style={[styles.title, { color: theme.textPrimary }]}
          >
            Exam Routines
          </Text>
          <Text
            numberOfLines={2}
            maxFontSizeMultiplier={1.3}
            style={[styles.subtitle, { color: theme.textSecondary }]}
          >
            Upcoming midterms &amp; finals schedule
          </Text>
        </View>

        <View
          style={styles.illustrationWrap}
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
        >
          <Image
            source={require("@/assets/header-bg-images/exam-routine-screen-bg.png")}
            style={styles.illustration}
            contentFit="contain"
            accessible={false}
          />
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  titleGroup: {
    flex: 1,
    flexShrink: 1,
    paddingTop: 4,
  },
  title: {
    fontFamily: titleFontFamily,
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.4,
    lineHeight: 30,
  },
  subtitle: {
    fontFamily,
    fontSize: 13,
    fontWeight: "500",
    marginTop: 4,
    lineHeight: 18,
    letterSpacing: -0.1,
  },
  illustrationWrap: {
    width: 108,
    height: 64,
    marginLeft: 8,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  illustration: {
    width: 108,
    height: 64,
    opacity: 0.85,
  },
});
