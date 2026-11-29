import React, { useEffect } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { colors } from "@/theme/colors";

function normalizeSingleParam(value?: string | string[]): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();
  return trimmed ? trimmed : undefined;
}

/**
 * HubAssessmentsScreen (Legacy Deep-Link Forwarder)
 *
 * Forwards legacy deep links and notifications targeting `/hub/[id]/assessments`
 * directly into the unified Course Hub details screen with the Classwork tab active
 * and the specific coursework modal open (via `assessmentId`).
 */
export default function HubAssessmentsScreen() {
  const { id, assessmentId } = useLocalSearchParams<{
    id?: string | string[];
    assessmentId?: string | string[];
  }>();
  const router = useRouter();

  const resolvedHubId = normalizeSingleParam(id);
  const resolvedAssessmentId = normalizeSingleParam(assessmentId);

  useEffect(() => {
    if (resolvedHubId) {
      router.replace({
        pathname: "/hub/[id]",
        params: {
          id: resolvedHubId,
          tab: "classwork",
          fromNotification: "true",
          ...(resolvedAssessmentId ? { assessmentId: resolvedAssessmentId } : {}),
        },
      });
    } else {
      router.replace("/(tabs)/hubs");
    }
  }, [resolvedHubId, resolvedAssessmentId, router]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.navyDeep} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.homeBackground,
  },
});
