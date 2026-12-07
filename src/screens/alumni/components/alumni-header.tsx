import React from "react";
import { View, Text, StyleSheet, Image } from "react-native";
import { BENTO, fontFamily, titleFontFamily } from "../constants";

interface AlumniHeaderProps {
  totalCount?: number;
  filteredCount?: number;
  title?: string;
  subtitle?: string;
}

export const AlumniHeader: React.FC<AlumniHeaderProps> = React.memo(
  ({
    totalCount = 0,
    filteredCount,
    title = "Alumni Network",
    subtitle,
  }) => {
    const displayCount =
      typeof filteredCount === "number" ? filteredCount : totalCount;

    const defaultSubtitle =
      displayCount > 0
        ? `${displayCount} verified graduates`
        : "Connect with SMUCT graduates";

    return (
      <View style={styles.header}>
        <View style={styles.headerLeftCol}>
          <Text style={styles.screenTitle}>{title}</Text>
          <Text style={styles.screenSubtitle}>
            {subtitle || defaultSubtitle}
          </Text>
        </View>

        <View style={styles.headerIllustrationWrap} pointerEvents="none">
          <Image
            source={require("@/assets/header-bg-images/alumni-screen-bg.png")}
            style={styles.headerIllustration}
            resizeMode="contain"
            accessible={false}
          />
        </View>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: BENTO.canvas,
  },
  headerLeftCol: {
    flex: 1,
    alignItems: "flex-start",
  },
  screenTitle: {
    fontFamily: titleFontFamily,
    fontSize: 24,
    fontWeight: "800",
    color: BENTO.navy,
    letterSpacing: -0.4,
    lineHeight: 30,
  },
  screenSubtitle: {
    fontFamily,
    fontSize: 13,
    color: BENTO.slate,
    marginTop: 4,
    fontWeight: "500",
    lineHeight: 18,
    letterSpacing: -0.1,
  },
  headerIllustrationWrap: {
    width: 112,
    height: 72,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  headerIllustration: {
    width: 112,
    height: 72,
    opacity: 0.85,
  },
});
