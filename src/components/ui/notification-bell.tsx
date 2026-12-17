import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import {
  AccessibilityInfo,
  Animated,
  AppState,
  AppStateStatus,
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import { useUnreadNotificationCount } from "@/features/notifications/useNotifications";
import { colors } from "@/theme/colors";
import { CatLottie } from "./cat-lottie";
import {
  CAT_CLOUD_OPACITY_INPUT_RANGE,
  CAT_CLOUD_OPACITY_OUTPUT_RANGE,
  CAT_CLOUD_SCALE_INPUT_RANGE,
  CAT_CLOUD_SCALE_OUTPUT_RANGE,
  computeCatCloudBox,
  formatNotificationCount,
} from "./notification-bell-logic";

const NAV_LOCK_MS = 400;
const BELL_HIT_SLOP = { top: 4, bottom: 4, left: 4, right: 4 } as const;

interface NotificationBellProps {
  style?: StyleProp<ViewStyle>;
  iconColor?: string;
  iconSize?: number;
  catSize?: number;
  accessibilityLabel?: string;
  useCatAnimation?: boolean;
}

interface AnimatedCatBellProps {
  catSize: number;
  unreadCount: number;
}

const AnimatedCatBell = React.memo(function AnimatedCatBell({
  catSize,
  unreadCount,
}: AnimatedCatBellProps) {
  const progressAnim = useRef(new Animated.Value(0)).current;
  const [isScreenFocused, setIsScreenFocused] = useState(true);
  const [isAppActive, setIsAppActive] = useState(
    AppState.currentState === "active",
  );

  useFocusEffect(
    useCallback(() => {
      setIsScreenFocused(true);
      return () => {
        setIsScreenFocused(false);
      };
    }, []),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener(
      "change",
      (nextState: AppStateStatus) => {
        setIsAppActive(nextState === "active");
      },
    );
    return () => {
      subscription.remove();
    };
  }, []);

  const isPlaying = isScreenFocused && isAppActive;
  const catCloudBox = useMemo(() => computeCatCloudBox(catSize), [catSize]);

  const catBadgeAnimatedStyle = useMemo(() => {
    const opacity = progressAnim.interpolate({
      inputRange: CAT_CLOUD_OPACITY_INPUT_RANGE,
      outputRange: CAT_CLOUD_OPACITY_OUTPUT_RANGE,
      extrapolate: "clamp",
    });

    const scale = progressAnim.interpolate({
      inputRange: CAT_CLOUD_SCALE_INPUT_RANGE,
      outputRange: CAT_CLOUD_SCALE_OUTPUT_RANGE,
      extrapolate: "clamp",
    });

    return {
      opacity,
      transform: [{ scale }],
    };
  }, [progressAnim]);

  const catCountLabel = formatNotificationCount(unreadCount, {
    showZero: true,
  });

  return (
    <View
      pointerEvents="none"
      style={[styles.catAnimation, { width: catSize, height: catSize }]}
    >
      <CatLottie
        size={catSize}
        isPlaying={isPlaying}
        progressAnim={progressAnim}
      />

      {catCountLabel !== null && (
        <Animated.View
          style={[
            styles.catCloudOverlay,
            catCloudBox,
            catBadgeAnimatedStyle,
          ]}
        >
          <Text
            style={[
              styles.catBadgeText,
              unreadCount === 0 && styles.catBadgeTextZero,
            ]}
            maxFontSizeMultiplier={1.1}
            numberOfLines={1}
          >
            {catCountLabel}
          </Text>
        </Animated.View>
      )}
    </View>
  );
});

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
  const [reduceMotionEnabled, setReduceMotionEnabled] = useState(false);

  const navLockRef = useRef(false);
  const navUnlockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (navUnlockTimerRef.current) {
        clearTimeout(navUnlockTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!useCatAnimation) {
      setReduceMotionEnabled(false);
      return;
    }

    let isMounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (isMounted) setReduceMotionEnabled(Boolean(enabled));
      })
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      (enabled) => {
        if (isMounted) setReduceMotionEnabled(Boolean(enabled));
      },
    );

    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, [useCatAnimation]);

  const handlePress = useCallback(() => {
    if (navLockRef.current) return;
    navLockRef.current = true;
    if (navUnlockTimerRef.current) {
      clearTimeout(navUnlockTimerRef.current);
    }
    navUnlockTimerRef.current = setTimeout(() => {
      navLockRef.current = false;
    }, NAV_LOCK_MS);
    router.push("/(tabs)/notifications");
  }, [router]);

  const shouldRenderCat = useCatAnimation && !reduceMotionEnabled;
  const bellCountLabel = formatNotificationCount(unreadCount, {
    showZero: false,
  });

  return (
    <TouchableOpacity
      onPress={handlePress}
      style={[styles.button, style]}
      hitSlop={BELL_HIT_SLOP}
      activeOpacity={0.7}
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={
        unreadCount > 0
          ? `${accessibilityLabel}, ${unreadCount} unread`
          : `${accessibilityLabel}, no unread notifications`
      }
      accessibilityHint="Opens notifications inbox"
    >
      {shouldRenderCat ? (
        <AnimatedCatBell catSize={catSize} unreadCount={unreadCount} />
      ) : (
        <>
          <Feather name="bell" size={iconSize} color={iconColor} />
          {bellCountLabel !== null && (
            <View style={styles.badge}>
              <Text style={styles.badgeText} maxFontSizeMultiplier={1.1}>
                {bellCountLabel}
              </Text>
            </View>
          )}
        </>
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
    position: "relative",
    width: 144,
    height: 144,
  },
  catCloudOverlay: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -1,
    right: -2,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: 100,
    backgroundColor: colors.semantic.red.accent,
    borderWidth: 1.5,
    borderColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    color: colors.white,
    fontSize: 9,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  catBadgeText: {
    color: colors.navyInk,
    fontSize: 10,
    fontWeight: "800",
    textAlign: "center",
    includeFontPadding: false,
    fontVariant: ["tabular-nums"],
  },
  catBadgeTextZero: {
    color: colors.slate600,
  },
});
