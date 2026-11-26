import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { colors } from "@/theme/colors";
import { fontFamily } from "../constants";

interface InstructorBlockProps {
  name: string;
  image?: string | null;
}

export const InstructorBlock = React.memo(function InstructorBlock({
  name,
  image,
}: InstructorBlockProps) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [image]);

  // Compute clean initials for fallback
  const initials = React.useMemo(() => {
    if (!name || name.trim().length === 0) return "F";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
    }
    return name.charAt(0).toUpperCase();
  }, [name]);

  return (
    <View style={styles.container}>
      {/* Instructor Avatar */}
      {image && !imageError ? (
        <Image
          source={{ uri: image }}
          style={styles.avatar}
          contentFit="cover"
          cachePolicy="memory-disk"
          onError={() => setImageError(true)}
        />
      ) : (
        <View style={styles.avatarFallback}>
          <Text style={styles.fallbackText}>{initials}</Text>
        </View>
      )}

      {/* Subtle Vertical Divider */}
      <View style={styles.verticalDivider} />

      {/* Text Info */}
      <View style={styles.textColumn}>
        <Text style={styles.label}>INSTRUCTOR</Text>
        <Text style={styles.name} numberOfLines={1}>
          {name || "Faculty Member"}
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.navyAlpha05,
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 3,
    elevation: 1,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.slate200,
  },
  avatarFallback: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
  },
  fallbackText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "800",
    color: colors.slate800,
  },
  verticalDivider: {
    width: 1,
    height: 24,
    backgroundColor: colors.slate200,
    marginHorizontal: 12,
  },
  textColumn: {
    flex: 1,
  },
  label: {
    fontFamily,
    fontSize: 10,
    fontWeight: "700",
    color: colors.slate500,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  name: {
    fontFamily,
    fontSize: 14.5,
    fontWeight: "800",
    color: colors.navyInk,
    lineHeight: 19,
  },
});
