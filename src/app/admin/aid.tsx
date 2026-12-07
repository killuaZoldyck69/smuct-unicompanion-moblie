import React from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { Redirect, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { useCurrentUser } from "@/hooks/use-current-user";
import { colors } from "@/theme/colors";
import { rounded, shadows, spacing } from "@/theme/layout";

export default function AdminAidScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, isPending, isAuthenticated } = useCurrentUser();

  if (isPending) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.semantic.red.accent} />
      </View>
    );
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  if (user?.role !== "ADMIN") {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerInner}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Feather name="arrow-left" size={22} color={colors.navyDeep} />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle}>Student Aid & Welfare</Text>
            <Text style={styles.headerSubtitle}>
              Emergency Relief & Assistance
            </Text>
          </View>
          <View style={styles.headerSpacer} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom > 0 ? insets.bottom + 24 : 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Blood Aid Card */}
        <TouchableOpacity
          style={styles.featureCard}
          onPress={() => router.push("/(tabs)/admin_blood")}
          activeOpacity={0.7}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Open Emergency Blood Aid management"
        >
          <View style={[styles.iconWrap, styles.bloodIconWrap]}>
            <Feather
              name="heart"
              size={22}
              color={colors.semantic.red.accent}
            />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>Emergency Blood Aid</Text>
            <Text style={styles.cardDesc}>
              Review donor requests, urgent patient cases, and fulfilled donations.
            </Text>
          </View>
          <Feather name="chevron-right" size={20} color={colors.slate400} />
        </TouchableOpacity>

        {/* Financial Aid Card */}
        <View style={styles.infoCard}>
          <View style={[styles.iconWrap, styles.aidIconWrap]}>
            <Feather
              name="award"
              size={22}
              color={colors.semantic.emerald.accent}
            />
          </View>
          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>Tuition Waiver & Scholarships</Text>
            <Text style={styles.cardDesc}>
              University scholarship guidelines, merit waivers, and hardship funding programs.
            </Text>
            <View style={styles.statusPill}>
              <Text style={styles.statusPillText}>
                Institutional Policy Active
              </Text>
            </View>
          </View>
        </View>

        {/* Emergency Helplines */}
        <Text style={styles.sectionLabel}>EMERGENCY HELPLINE DESK</Text>
        <View style={styles.helplineCard}>
          <View style={styles.helplineRow}>
            <Feather
              name="phone-call"
              size={16}
              color={colors.semantic.blue.accent}
            />
            <Text style={styles.helplineName}>Medical Emergency Unit:</Text>
            <Text style={styles.helplineVal}>+880 1711-000000</Text>
          </View>
          <View style={styles.helplineRow}>
            <Feather
              name="phone-call"
              size={16}
              color={colors.semantic.emerald.accent}
            />
            <Text style={styles.helplineName}>Student Affairs Division:</Text>
            <Text style={styles.helplineVal}>+880 1819-000000</Text>
          </View>
          <View style={styles.helplineRow}>
            <Feather
              name="mail"
              size={16}
              color={colors.semantic.violet.accent}
            />
            <Text style={styles.helplineName}>Welfare Email:</Text>
            <Text style={styles.helplineVal}>aid@smuct.edu.bd</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.adminBackground,
  },
  container: {
    flex: 1,
    backgroundColor: colors.adminBackground,
  },
  header: {
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
  },
  headerInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.marginMobile,
    paddingVertical: 12,
    maxWidth: 780,
    width: "100%",
    alignSelf: "center",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: rounded.full,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.slate100,
  },
  headerTitleWrap: {
    alignItems: "center",
  },
  headerSpacer: {
    width: 40,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.navyInk,
  },
  headerSubtitle: {
    fontSize: 12,
    color: colors.slate500,
    marginTop: 2,
  },
  content: {
    padding: spacing.marginMobile,
    gap: spacing.gutter,
    maxWidth: 780,
    width: "100%",
    alignSelf: "center",
  },
  featureCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.marginMobile,
    borderWidth: 1,
    borderColor: colors.slate200,
    gap: 14,
    ...shadows.level1,
  },
  infoCard: {
    flexDirection: "row",
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.marginMobile,
    borderWidth: 1,
    borderColor: colors.slate200,
    gap: 14,
    ...shadows.level1,
  },
  cardBody: {
    flex: 1,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: rounded.xl,
    justifyContent: "center",
    alignItems: "center",
  },
  bloodIconWrap: {
    backgroundColor: colors.semantic.red.softBorder,
  },
  aidIconWrap: {
    backgroundColor: colors.semantic.emerald.tint,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.navyInk,
  },
  cardDesc: {
    fontSize: 13,
    color: colors.slate500,
    lineHeight: 18,
    marginTop: 4,
  },
  statusPill: {
    alignSelf: "flex-start",
    backgroundColor: colors.semantic.emerald.tint,
    paddingHorizontal: spacing.base,
    paddingVertical: 3,
    borderRadius: rounded.md,
    marginTop: spacing.base,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.semantic.emerald.darker,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.8,
    color: colors.slate500,
    marginTop: spacing.base,
  },
  helplineCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: spacing.marginMobile,
    borderWidth: 1,
    borderColor: colors.slate200,
    gap: spacing.stackMd,
    ...shadows.level1,
  },
  helplineRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.base,
  },
  helplineName: {
    fontSize: 13,
    color: colors.slate600,
    fontWeight: "500",
    flexShrink: 1,
  },
  helplineVal: {
    fontSize: 13,
    color: colors.navyInk,
    fontWeight: "700",
    marginLeft: "auto",
    flexShrink: 1,
  },
});
