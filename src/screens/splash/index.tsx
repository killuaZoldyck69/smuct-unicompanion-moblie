import React, { useEffect, useRef } from "react";
import {
  View,
  StyleSheet,
  Animated,
  TouchableOpacity,
  Platform,
  useWindowDimensions,
} from "react-native";
import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SPLASH_COLORS, SPLASH_DURATION_MS } from "./constants";
import { BackgroundDecorations } from "./components/background-decorations";
import { FloatingDots } from "./components/floating-dots";
import { BrandHeader } from "./components/brand-header";
import { SplashLoadingBar } from "./components/splash-loading-bar";
import { useSplashFlow } from "./hooks/use-splash-flow";

// Proportional illustration dimensions matching native 1456x1080 aspect ratio
const ILLUSTRATION_ASPECT_RATIO = 1456 / 1080;

export default function SplashScreen() {
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const illustrationWidth = Math.min(screenWidth * 0.92, 390);
  const illustrationHeight = illustrationWidth / ILLUSTRATION_ASPECT_RATIO;
  const { handleLoadingComplete, handleSkip } = useSplashFlow();

  // Entrance animations for a buttery-smooth aesthetic
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const contentScaleAnim = useRef(new Animated.Value(0.97)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 450,
        useNativeDriver: Platform.OS !== "web",
      }),
      Animated.spring(contentScaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: Platform.OS !== "web",
      }),
    ]).start();
  }, [fadeAnim, contentScaleAnim]);

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* Decorative Pastel Corner Waves & Gradients */}
      <BackgroundDecorations />

      {/* Floating Animated Light Red, Yellow, Blue, Green, Purple Dots */}
      <FloatingDots />

      {/* Main Foreground Interactive Content */}
      <TouchableOpacity
        activeOpacity={1}
        onPress={handleSkip}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel="Continue to app"
        style={[
          styles.contentWrapper,
          {
            paddingTop: insets.top + (screenHeight < 700 ? 6 : 14),
            paddingBottom: Math.max(insets.bottom + 12, 28),
          },
        ]}
      >
        <Animated.View
          style={[
            styles.animatedContainer,
            {
              opacity: fadeAnim,
              transform: [{ scale: contentScaleAnim }],
            },
          ]}
        >
          {/* Main Visual Group: Brand Header directly coupled with Illustration */}
          <View style={styles.mainContent}>
            <BrandHeader />

            <View style={styles.illustrationWrapper}>
              <Image
                source={require("@/assets/splash-screen-bg.png")}
                style={{
                  width: illustrationWidth,
                  height: illustrationHeight,
                }}
                contentFit="contain"
                accessible={true}
                accessibilityLabel="Campus life illustration with student and university building"
              />
            </View>
          </View>

          {/* Bottom Loading Bar */}
          <View style={styles.bottomSection}>
            <SplashLoadingBar
              durationMs={SPLASH_DURATION_MS}
              onComplete={handleLoadingComplete}
            />
          </View>
        </Animated.View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: SPLASH_COLORS.background,
  },
  contentWrapper: {
    flex: 1,
    zIndex: 10,
  },
  animatedContainer: {
    flex: 1,
    justifyContent: "space-between",
    alignItems: "center",
  },
  mainContent: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  illustrationWrapper: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 14,
    paddingHorizontal: 8,
  },
  bottomSection: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: 8,
  },
});
