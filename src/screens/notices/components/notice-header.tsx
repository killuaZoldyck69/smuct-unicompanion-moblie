import React from "react";
import { View, Text, StyleSheet, Image, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";
import { NOTICE_COLORS, fontFamily, titleFontFamily } from "../constants";

const NOTICE_HEADER_BG = require("@/assets/header-bg-images/notice-screen-bg.png");

export interface NoticeHeaderProps {
  title?: string;
  badgeText?: string;
  hasBackButton?: boolean;
  onBack?: () => void;
}

export const NoticeHeader = React.memo(function NoticeHeader({
  title = "Noticeboard",
  badgeText = "Official University Announcements",
  hasBackButton = false,
  onBack,
}: NoticeHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        {hasBackButton && (
          <TouchableOpacity
            onPress={onBack}
            style={styles.backButton}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            activeOpacity={0.7}
          >
            <Feather
              name="arrow-left"
              size={20}
              color={NOTICE_COLORS.deepNavy}
            />
          </TouchableOpacity>
        )}

        <View style={styles.titleGroup}>
          <Text style={styles.title} maxFontSizeMultiplier={1.3}>
            {title}
          </Text>
          <View style={styles.badgeRow}>
            <Text style={styles.badgeText} maxFontSizeMultiplier={1.3}>
              {badgeText}
            </Text>
          </View>
        </View>

        <View style={styles.illustrationWrap} pointerEvents="none">
          <Image
            source={NOTICE_HEADER_BG}
            style={styles.illustration}
            resizeMode="contain"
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
    backgroundColor: NOTICE_COLORS.background,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  titleGroup: {
    flex: 1,
    paddingTop: 6,
    marginRight: 8,
  },
  title: {
    fontFamily: titleFontFamily,
    fontSize: 24,
    fontWeight: "800",
    color: NOTICE_COLORS.deepNavy,
    letterSpacing: -0.4,
    lineHeight: 30,
  },
  badgeRow: {
    marginTop: 4,
  },
  badgeText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "500",
    color: NOTICE_COLORS.subtleText,
    letterSpacing: -0.1,
    lineHeight: 18,
    flexShrink: 1,
  },
  illustrationWrap: {
    width: 104,
    height: 66,
    justifyContent: "center",
    alignItems: "center",
    marginTop: -4,
  },
  illustration: {
    width: 135,
    height: 90,
    opacity: 0.9,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: NOTICE_COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    borderWidth: 1,
    borderColor: NOTICE_COLORS.subtleBorder,
    ...NOTICE_COLORS.shadow,
  },
});
