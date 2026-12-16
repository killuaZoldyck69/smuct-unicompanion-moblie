import React, { useEffect, useRef } from "react";
import { View, StyleSheet, Animated, Easing, Platform } from "react-native";
import LottieView from "lottie-react-native";
import { SPLASH_COLORS, SPLASH_DURATION_MS, SPLASH_STRINGS } from "../constants";
import { SplashLoadingBarProps } from "../types";

const GIBLI_ICON_SOURCE = require("@/assets/icons/Gibli-Tribute.json");

const BAR_WIDTH = 170;
const BAR_HEIGHT = 5;
const ICON_SIZE = 56;
const ICON_VISIBLE_HEIGHT = 34;

export const SplashLoadingBar = React.memo(function SplashLoadingBar({
  durationMs = SPLASH_DURATION_MS,
  onComplete,
}: SplashLoadingBarProps) {
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.timing(progressAnim, {
      toValue: 1,
      duration: durationMs,
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
      useNativeDriver: Platform.OS !== "web",
    });

    animation.start(({ finished }) => {
      if (finished && onComplete) {
        onComplete();
      }
    });

    return () => {
      animation.stop();
    };
  }, [durationMs, onComplete, progressAnim]);

  // Translate from -BAR_WIDTH to 0 for a performant native-driven fill
  const translateX = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-BAR_WIDTH, 0],
  });

  const iconTranslateX = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-ICON_SIZE / 2, BAR_WIDTH - ICON_SIZE / 2],
  });

  return (
    <View
      style={styles.container}
      accessible={true}
      accessibilityRole="progressbar"
      accessibilityLabel={SPLASH_STRINGS.ACCESSIBILITY_LABEL}
    >
      <View pointerEvents="none" style={styles.iconTrack}>
        <Animated.View
          style={[
            styles.iconWrapper,
            {
              transform: [{ translateX: iconTranslateX }],
            },
          ]}
        >
          <View style={styles.iconMirror}>
            <LottieView
              source={GIBLI_ICON_SOURCE}
              autoPlay
              loop
              resizeMode="contain"
              style={styles.iconLottie}
              webStyle={styles.iconLottie}
            />
          </View>
        </Animated.View>
      </View>

      <View style={styles.track}>
        <Animated.View
          style={[
            styles.fill,
            {
              transform: [{ translateX }],
            },
          ]}
        />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 6,
    paddingBottom: 12,
  },
  iconTrack: {
    width: BAR_WIDTH,
    height: ICON_VISIBLE_HEIGHT,
    justifyContent: "center",
    marginBottom: 2,
  },
  iconWrapper: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  iconMirror: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    transform: [{ scaleX: -1 }],
  },
  iconLottie: {
    width: ICON_SIZE,
    height: ICON_SIZE,
  },
  track: {
    width: BAR_WIDTH,
    height: BAR_HEIGHT,
    backgroundColor: SPLASH_COLORS.progressTrack,
    borderRadius: BAR_HEIGHT / 2,
    overflow: "hidden",
  },
  fill: {
    width: BAR_WIDTH,
    height: "100%",
    backgroundColor: SPLASH_COLORS.progressBar,
    borderRadius: BAR_HEIGHT / 2,
  },
});
