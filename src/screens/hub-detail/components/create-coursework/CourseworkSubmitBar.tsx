import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import type { DriveBatchUploadProgress } from "@/hooks/use-google-drive";
import { DriveUploadProgressCard } from "../DriveUploadProgressCard";
import { BENTO, fontFamily } from "./constants";

interface Props {
  onSubmit: () => void;
  isFormValid: boolean;
  isPending: boolean;
  isUploading: boolean;
  uploadProgress?: DriveBatchUploadProgress | null;
  bottomInset: number;
  label?: string;
}

export const CourseworkSubmitBar: React.FC<Props> = ({
  onSubmit,
  isFormValid,
  isPending,
  isUploading,
  uploadProgress = null,
  bottomInset,
  label = "Publish Coursework",
}) => {
  const isDisabled = !isFormValid || isPending || isUploading;

  return (
    <View
      style={[
        styles.bottomBar,
        {
          paddingBottom: Math.max(bottomInset + 12, 20),
        },
      ]}
    >
      <DriveUploadProgressCard progress={uploadProgress} />
      <TouchableOpacity
        onPress={onSubmit}
        disabled={isDisabled}
        style={[styles.publishBtn, isDisabled && styles.publishBtnDisabled]}
        activeOpacity={0.85}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        {isPending || isUploading ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <ActivityIndicator size="small" color={BENTO.card} />
            <Text style={styles.publishBtnText}>
              {isUploading
                ? uploadProgress
                  ? `Uploading ${uploadProgress.overallPercent}%`
                  : "Uploading Files..."
                : "Saving..."}
            </Text>
          </View>
        ) : (
          <>
            <Feather
              name="check"
              size={16}
              color={!isDisabled ? BENTO.card : BENTO.subtleText}
              style={{ marginRight: 8 }}
            />
            <Text
              style={[
                styles.publishBtnText,
                isDisabled && styles.publishBtnTextDisabled,
              ]}
            >
              {label}
            </Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  bottomBar: {
    backgroundColor: BENTO.card,
    borderTopWidth: 1,
    borderTopColor: BENTO.border,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  publishBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BENTO.navy,
    borderRadius: 14,
    paddingVertical: 14,
  },
  publishBtnDisabled: {
    backgroundColor: colors.slate200,
  },
  publishBtnText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: BENTO.card,
  },
  publishBtnTextDisabled: {
    color: BENTO.subtleText,
  },
});
