import React from "react";
import { View, Text, TouchableOpacity, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";

import type { DriveBatchUploadProgress } from "@/hooks/use-google-drive";
import { DriveUploadProgressCard } from "../../DriveUploadProgressCard";
import { styles } from "./styles";

interface SubmissionBottomBarProps {
  isClosed: boolean;
  isLateActive: boolean;
  isSubmitDisabled: boolean;
  isSubmitting: boolean;
  uploadProgress?: DriveBatchUploadProgress | null;
  hasPreviousSubmission: boolean;
  canUnsubmit?: boolean;
  isUnsubmitting?: boolean;
  onSubmit: () => void;
  onUnsubmit?: () => void;
}

export const SubmissionBottomBar: React.FC<SubmissionBottomBarProps> = React.memo(
  ({
    isClosed,
    isLateActive,
    isSubmitDisabled,
    isSubmitting,
    uploadProgress = null,
    hasPreviousSubmission,
    canUnsubmit = false,
    isUnsubmitting = false,
    onSubmit,
    onUnsubmit,
  }) => {
    const insets = useSafeAreaInsets();

    return (
      <View
        style={[
          styles.fixedBottomBar,
          { paddingBottom: Math.max(insets.bottom + 12, 20) },
        ]}
      >
        <DriveUploadProgressCard progress={uploadProgress} />
        {canUnsubmit && onUnsubmit ? (
          <TouchableOpacity
            style={[
              styles.submitButton,
              { backgroundColor: colors.semantic.amber.deep },
            ]}
            onPress={onUnsubmit}
            disabled={isUnsubmitting}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Unsubmit coursework"
          >
            {isUnsubmitting ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.submitButtonText}>Unsubmit</Text>
            )}
          </TouchableOpacity>
        ) : (
        <TouchableOpacity
          style={[
            styles.submitButton,
            isClosed
              ? styles.submitButtonClosed
              : isLateActive
              ? styles.submitButtonLate
              : undefined,
            isSubmitDisabled && !isClosed && styles.submitButtonDisabled,
          ]}
          onPress={onSubmit}
          disabled={isSubmitDisabled}
          activeOpacity={0.85}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={
            isClosed
              ? "Submissions closed"
              : isLateActive
              ? "Submit late"
              : hasPreviousSubmission
              ? "Resubmit coursework"
              : "Submit coursework"
          }
        >
          {isSubmitting ? (
            <View style={styles.buttonInnerRow}>
              <ActivityIndicator
                size="small"
                color={colors.white}
                style={uploadProgress ? { marginRight: 8 } : undefined}
              />
              {uploadProgress ? (
                <Text style={styles.submitButtonText}>
                  Uploading {uploadProgress.overallPercent}%
                </Text>
              ) : null}
            </View>
          ) : isClosed ? (
            <View style={styles.buttonInnerRow}>
              <Feather name="lock" size={15} color={colors.white} style={{ marginRight: 6 }} />
              <Text style={styles.submitButtonText}>Submissions Closed</Text>
            </View>
          ) : isLateActive ? (
            <View style={styles.buttonInnerRow}>
              <Feather name="clock" size={15} color={colors.white} style={{ marginRight: 6 }} />
              <Text style={styles.submitButtonText}>
                {hasPreviousSubmission ? "Resubmit (Late)" : "Submit Late"}
              </Text>
            </View>
          ) : (
            <Text style={styles.submitButtonText}>
              {hasPreviousSubmission ? "Resubmit" : "Submit"}
            </Text>
          )}
        </TouchableOpacity>
        )}
      </View>
    );
  }
);
