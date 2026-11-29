import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { Feather } from "@expo/vector-icons";
import LottieView from "lottie-react-native";
import { useRouter } from "expo-router";
import {
  Animated,
  Easing,
  Platform,
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import { useUnreadNotificationCount } from "@/features/notifications/useNotifications";
import { colors } from "@/theme/colors";

const CAT_FPS = 60;
const CAT_TOTAL_FRAMES = 479;
const CAT_LOOP_DURATION_MS = (CAT_TOTAL_FRAMES / CAT_FPS) * 1000;
const CALLOUT_SHOW_START_FRAME = 85;
const CALLOUT_SHOW_FULL_FRAME = 92;
const CALLOUT_HIDE_START_FRAME = 354;
const CALLOUT_HIDE_END_FRAME = 361;

interface NotificationBellProps {
  style?: StyleProp<ViewStyle>;
  iconColor?: string;
  iconSize?: number;
  catSize?: number;
  accessibilityLabel?: string;
  useCatAnimation?: boolean;
}

export const NotificationBell = React.memo(function NotificationBell({
  style,
  iconColor = colors.navyDeep,
  iconSize = 20,
  catSize = 144,
  accessibilityLabel = "Notifications",
  useCatAnimation = false,
}: NotificationBellProps) {
  const router = useRouter();
  const { data: unreadCount = 0 } = useUnreadNotificationCount();
  const frameAnim = useRef(new Animated.Value(0)).current;
  const loopAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  const startBadgeCycle = useCallback(() => {
    loopAnimRef.current?.stop();
    frameAnim.setValue(0);

    const loopAnim = Animated.loop(
      Animated.timing(frameAnim, {
        toValue: CAT_TOTAL_FRAMES,
        duration: CAT_LOOP_DURATION_MS,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== "web",
      }),
    );

    loopAnimRef.current = loopAnim;
    loopAnim.start();
  }, [frameAnim]);

  useEffect(() => {
    if (!useCatAnimation) {
      loopAnimRef.current?.stop();
      frameAnim.setValue(0);
      return;
    }

    startBadgeCycle();

    return () => {
      loopAnimRef.current?.stop();
    };
  }, [useCatAnimation, startBadgeCycle, frameAnim]);

  const catBadgeAnimatedStyle = useMemo(() => {
    const opacity = frameAnim.interpolate({
      inputRange: [
        0,
        CALLOUT_SHOW_START_FRAME,
        CALLOUT_SHOW_FULL_FRAME,
        CALLOUT_HIDE_START_FRAME,
        CALLOUT_HIDE_END_FRAME,
        CAT_TOTAL_FRAMES,
      ],
      outputRange: [0, 0, 1, 1, 0, 0],
      extrapolate: "clamp",
    });

    const scale = frameAnim.interpolate({
      inputRange: [
        0,
        CALLOUT_SHOW_START_FRAME,
        CALLOUT_SHOW_FULL_FRAME,
        CALLOUT_HIDE_START_FRAME,
        CALLOUT_HIDE_END_FRAME,
        CAT_TOTAL_FRAMES,
      ],
      outputRange: [0.6, 0.6, 1, 1, 0.6, 0.6],
      extrapolate: "clamp",
    });

    return {
      opacity,
      transform: [{ scale }],
    };
  }, [frameAnim]);

  return (
    <TouchableOpacity
      onPress={() => router.push("/(tabs)/notifications")}
      style={[styles.button, style]}
      activeOpacity={0.7}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={
        unreadCount > 0
          ? `${accessibilityLabel}, ${unreadCount} unread`
          : accessibilityLabel
      }
    >
      {useCatAnimation ? (
        <View
          pointerEvents="none"
          style={[styles.catAnimation, { width: catSize, height: catSize }]}
        >
          <LottieView
            source={require("@/assets/icons/cat.json")}
            autoPlay
            loop
            resizeMode="contain"
            style={{ width: catSize, height: catSize }}
            webStyle={{ width: catSize, height: catSize }}
            onAnimationLoaded={startBadgeCycle}
            onAnimationLoop={startBadgeCycle}
          />
        </View>
      ) : (
        <Feather name="bell" size={iconSize} color={iconColor} />
      )}
      {unreadCount > 0 && (
        <Animated.View
          style={[
            styles.badge,
            useCatAnimation && styles.catBadge,
            useCatAnimation &&
              catSize !== 144 && {
                right: Math.round(38 * (catSize / 144)),
              },
            useCatAnimation && catBadgeAnimatedStyle,
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              useCatAnimation && styles.catBadgeText,
            ]}
            maxFontSizeMultiplier={1.1}
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </Text>
        </Animated.View>
      )}
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  button: {
    position: "relative",
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  catAnimation: {
    width: 144,
    height: 144,
  },
  badge: {
    position: "absolute",
    top: -1,
    right: -2,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 100,
    backgroundColor: colors.semantic.red.solid,
    borderWidth: 1.5,
    borderColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  catBadge: {
    top: 4,
    right: 38,
    backgroundColor: "transparent",
    borderWidth: 0.5,
    borderColor: colors.slate400,
  },
  badgeText: { color: colors.white, fontSize: 9, fontWeight: "800" },
  catBadgeText: { color: colors.navyInk },
});
