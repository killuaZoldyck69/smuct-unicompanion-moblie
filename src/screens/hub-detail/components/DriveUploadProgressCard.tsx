import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import type { DriveBatchUploadProgress } from "@/hooks/use-google-drive";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";
import { formatFileSize } from "@/utils/file-format";

interface DriveUploadProgressCardProps {
  progress: DriveBatchUploadProgress | null;
}

export const DriveUploadProgressCard: React.FC<DriveUploadProgressCardProps> =
  React.memo(({ progress }) => {
    const animatedPercent = useRef(new Animated.Value(0)).current;
    const hasProgress = Boolean(progress);
    const targetPercent = progress
      ? Math.max(0, Math.min(100, progress.overallPercent))
      : 0;

    useEffect(() => {
      if (!hasProgress) {
        animatedPercent.setValue(0);
        return;
      }
      const anim = Animated.timing(animatedPercent, {
        toValue: targetPercent,
        duration: 180,
        useNativeDriver: false,
      });
      anim.start();
      return () => anim.stop();
    }, [animatedPercent, hasProgress, targetPercent]);

    if (!progress) {
      return null;
    }

    const isFinalizing =
      progress.phase === "finalizing" || progress.overallPercent >= 96;
    const barWidth = animatedPercent.interpolate({
      inputRange: [0, 100],
      outputRange: ["0%", "100%"],
      extrapolate: "clamp",
    });

    const bytesText =
      progress.fileTotalBytes > 0
        ? `${formatFileSize(progress.fileBytesSent)} / ${formatFileSize(progress.fileTotalBytes)}`
        : progress.fileBytesSent > 0
          ? formatFileSize(progress.fileBytesSent)
          : null;

    return (
      <View
        style={styles.card}
        accessible={true}
        accessibilityRole="progressbar"
        accessibilityLiveRegion="polite"
        accessibilityLabel={`Uploading ${progress.fileName}`}
        accessibilityValue={{ min: 0, max: 100, now: targetPercent }}
      >
        <View style={styles.topRow}>
          <View
            style={[
              styles.iconBox,
              isFinalizing ? styles.iconBoxSuccess : styles.iconBoxUploading,
            ]}
          >
            <Feather
              name={isFinalizing ? "check-circle" : "upload-cloud"}
              size={14}
              color={
                isFinalizing
                  ? colors.semantic.emerald.accent
                  : colors.semantic.blue.accent
              }
            />
          </View>

          <View style={styles.titleCol}>
            <View style={styles.fileHeaderRow}>
              <Text style={styles.fileName} numberOfLines={1}>
                {progress.fileName}
              </Text>
              {progress.totalFiles > 1 ? (
                <View style={styles.countPill}>
                  <Text style={styles.countPillText}>
                    {progress.fileIndex}/{progress.totalFiles}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>

          <Text
            style={[
              styles.percentText,
              isFinalizing && styles.percentTextSuccess,
            ]}
          >
            {targetPercent}%
          </Text>
        </View>

        <View style={styles.track}>
          <Animated.View
            style={[
              styles.fill,
              isFinalizing ? styles.fillSuccess : styles.fillUploading,
              { width: barWidth },
            ]}
          />
        </View>

        <View style={styles.bottomRow}>
          <Text style={styles.phaseText} numberOfLines={1}>
            {progress.message}
          </Text>
          {bytesText ? <Text style={styles.bytesText}>{bytesText}</Text> : null}
        </View>
      </View>
    );
  });

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.slate50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.slate200,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    gap: 7,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconBox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBoxUploading: {
    backgroundColor: colors.semantic.blue.tint,
    borderWidth: 1,
    borderColor: colors.semantic.blue.border,
  },
  iconBoxSuccess: {
    backgroundColor: colors.semantic.emerald.softTint,
    borderWidth: 1,
    borderColor: colors.semantic.emerald.mintBorder,
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
  },
  fileHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  fileName: {
    flexShrink: 1,
    fontFamily,
    fontSize: 12.5,
    fontWeight: "700",
    color: colors.slate800,
  },
  countPill: {
    backgroundColor: colors.slate200,
    borderRadius: 9999,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
  },
  countPillText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "700",
    color: colors.slate700,
    fontVariant: ["tabular-nums"],
  },
  percentText: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "800",
    color: colors.semantic.blue.accent,
    fontVariant: ["tabular-nums"],
  },
  percentTextSuccess: {
    color: colors.semantic.emerald.accent,
  },
  track: {
    height: 7,
    borderRadius: 9999,
    backgroundColor: colors.slate200,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 9999,
  },
  fillUploading: {
    backgroundColor: colors.semantic.blue.accent,
  },
  fillSuccess: {
    backgroundColor: colors.semantic.emerald.solid,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  phaseText: {
    flex: 1,
    fontFamily,
    fontSize: 11,
    fontWeight: "500",
    color: colors.slate600,
  },
  bytesText: {
    fontFamily,
    fontSize: 11,
    fontWeight: "600",
    color: colors.slate500,
    fontVariant: ["tabular-nums"],
  },
});
