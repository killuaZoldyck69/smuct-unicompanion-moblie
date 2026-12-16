import React from "react";
import {
  Platform,
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";
import { colors } from "@/theme/colors";

interface BusPressableProps extends Omit<PressableProps, "style"> {
  containerStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  rippleColor?: string;
  children: React.ReactNode;
}

export function BusPressable({
  containerStyle,
  style,
  rippleColor = colors.navyAlpha08,
  children,
  ...rest
}: BusPressableProps) {
  return (
    <View style={[styles.clip, containerStyle]}>
      <Pressable
        android_ripple={{ color: rippleColor }}
        style={({ pressed }) => [
          style,
          pressed && Platform.OS !== "android" && styles.pressed,
        ]}
        {...rest}
      >
        {children}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: {
    overflow: "hidden",
  },
  pressed: {
    opacity: 0.74,
  },
});
