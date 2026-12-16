import React, { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { colors } from "@/theme/colors";
import { fontFamily } from "@/theme/typography";

WebBrowser.maybeCompleteAuthSession();

export default function GoogleDriveOAuthCallbackScreen() {
  const router = useRouter();

  useEffect(() => {
    WebBrowser.maybeCompleteAuthSession();
    if (typeof window !== "undefined" && Boolean(window.opener)) {
      return;
    }
    const timer = setTimeout(() => {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/(tabs)/hubs");
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [router]);

  return (
    <SafeAreaView style={styles.container}>
      <ExpoStatusBar style="dark" />
      <ActivityIndicator size="large" color={colors.navyDeep} />
      <Text style={styles.label} accessibilityLiveRegion="polite">
        Completing Google Drive connection...
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.homeBackground,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  label: {
    fontFamily,
    fontSize: 14,
    fontWeight: "600",
    color: colors.slate600,
    textAlign: "center",
  },
});
