import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import {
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

  const isPlaying = useCatAnimation && isScreenFocused && isAppActive;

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
  const bellCountLabel = formatNotificationCount(unreadCount, {
    showZero: false,
  });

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
          : `${accessibilityLabel}, no unread notifications`
      }
    >
      {useCatAnimation ? (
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
    backgroundColor: colors.semantic.red.solid,
    borderWidth: 1.5,
    borderColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: colors.white, fontSize: 9, fontWeight: "800" },
  catBadgeText: {
    color: colors.navyInk,
    fontSize: 10,
    fontWeight: "800",
    textAlign: "center",
    includeFontPadding: false,
  },
  catBadgeTextZero: {
    color: colors.slate600,
  },
});
