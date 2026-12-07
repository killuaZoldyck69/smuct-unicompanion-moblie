import React, { useEffect, useState } from "react";
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import {
  BLOOD_GROUPS,
  BLOOD_THEME,
  DEFAULT_BLOOD_FILTERS,
  fontFamily,
} from "../constants";

export interface BloodFilterState {
  urgency: string; // "ALL" | "High" | "Medium" | "Standard"
  status: string; // "ALL" | "ACTIVE" | "FULFILLED"
  bloodGroup: string; // "ALL" | "A_POSITIVE" | ...
  myPostsOnly: boolean;
}

interface BloodFilterModalProps {
  visible: boolean;
  onClose: () => void;
  filters: BloodFilterState;
  onApply: (newFilters: BloodFilterState) => void;
  counts?: {
    total?: number;
    active?: number;
    urgent?: number;
    fulfilled?: number;
    myPosts?: number;
  };
}

export function BloodFilterModal({
  visible,
  onClose,
  filters,
  onApply,
  counts,
}: BloodFilterModalProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const syncedVisible = useStatusBarSyncedModalVisible(visible);
  useModalStatusBar(visible, "light-content", "dark-content");

  const [urgency, setUrgency] = useState(filters.urgency);
  const [status, setStatus] = useState(filters.status);
  const [bloodGroup, setBloodGroup] = useState(filters.bloodGroup);
  const [myPostsOnly, setMyPostsOnly] = useState(filters.myPostsOnly);

  useEffect(() => {
    if (visible) {
      setUrgency(filters.urgency);
      setStatus(filters.status);
      setBloodGroup(filters.bloodGroup);
      setMyPostsOnly(filters.myPostsOnly);
    }
  }, [visible, filters]);

  const activeCount =
    (urgency !== DEFAULT_BLOOD_FILTERS.urgency ? 1 : 0) +
    (status !== DEFAULT_BLOOD_FILTERS.status ? 1 : 0) +
    (bloodGroup !== DEFAULT_BLOOD_FILTERS.bloodGroup ? 1 : 0) +
    (myPostsOnly ? 1 : 0);

  const handleResetStaged = () => {
    setUrgency(DEFAULT_BLOOD_FILTERS.urgency);
    setStatus(DEFAULT_BLOOD_FILTERS.status);
    setBloodGroup(DEFAULT_BLOOD_FILTERS.bloodGroup);
    setMyPostsOnly(DEFAULT_BLOOD_FILTERS.myPostsOnly);
  };

  const handleApply = () => {
    onApply({
      urgency,
      status,
      bloodGroup,
      myPostsOnly,
    });
  };

  const bottomPadding =
    Math.max(insets.bottom, 20) + (Platform.OS === "android" ? 12 : 6);

  return (
    <Modal
      visible={syncedVisible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      accessibilityViewIsModal={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.overlay,
          { paddingTop: Math.max(insets.top, 16) },
        ]}
      >
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
          accessible={false}
        />

        <View
          style={[
            styles.sheet,
            {
              maxHeight: Math.max(280, Math.min(windowHeight * 0.88, 660)),
            },
          ]}
        >
          <View style={styles.handle} />

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTextWrap}>
              <Text style={styles.title}>Filter Requests</Text>
              <Text style={styles.subtitle}>Refine emergency blood bank</Text>
            </View>

            <View style={styles.headerActions}>
              {activeCount > 0 && (
                <TouchableOpacity
                  style={styles.resetHeaderBtn}
                  onPress={handleResetStaged}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  activeOpacity={0.7}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Reset staged filters"
                >
                  <Text style={styles.resetHeaderBtnText}>Reset</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={onClose}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                activeOpacity={0.7}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Close filters"
              >
                <Feather
                  name="x"
                  size={18}
                  color={BLOOD_THEME.neutralText}
                />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            bounces={false}
          >
            {/* Status Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Request Status</Text>
              <View style={styles.optionsGrid} accessibilityRole="radiogroup">
                {[
                  { key: "ALL", label: "All Requests", count: counts?.total },
                  {
                    key: "ACTIVE",
                    label: "Active Need",
                    count: counts?.active,
                  },
                  {
                    key: "FULFILLED",
                    label: "Fulfilled",
                    count: counts?.fulfilled,
                  },
                ].map((item) => {
                  const isSelected = status === item.key;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      style={[
                        styles.chipBtn,
                        isSelected && styles.chipBtnSelected,
                      ]}
                      onPress={() => setStatus(item.key)}
                      activeOpacity={0.75}
                      accessible={true}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: isSelected }}
                    >
                      <Text
                        style={[
                          styles.chipBtnText,
                          isSelected && styles.chipBtnTextSelected,
                        ]}
                      >
                        {item.label}
                      </Text>
                      {item.count !== undefined && (
                        <View
                          style={[
                            styles.chipCountPill,
                            isSelected && styles.chipCountPillSelected,
                          ]}
                        >
                          <Text
                            style={[
                              styles.chipCountText,
                              isSelected && styles.chipCountTextSelected,
                            ]}
                          >
                            {item.count}
                          </Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Urgency Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Urgency Level</Text>
              <View style={styles.optionsGrid} accessibilityRole="radiogroup">
                {[
                  { key: "ALL", label: "Any Urgency" },
                  {
                    key: "High",
                    label: "Urgent Only",
                    icon: "alert-circle" as const,
                  },
                  { key: "Medium", label: "Medium Need" },
                  { key: "Standard", label: "Standard Need" },
                ].map((item) => {
                  const isSelected = urgency === item.key;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      style={[
                        styles.chipBtn,
                        isSelected && styles.chipBtnSelected,
                      ]}
                      onPress={() => setUrgency(item.key)}
                      activeOpacity={0.75}
                      accessible={true}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: isSelected }}
                    >
                      {item.icon && (
                        <Feather
                          name={item.icon}
                          size={13}
                          color={
                            isSelected
                              ? BLOOD_THEME.white
                              : BLOOD_THEME.crimson
                          }
                          style={styles.urgencyIcon}
                        />
                      )}
                      <Text
                        style={[
                          styles.chipBtnText,
                          isSelected && styles.chipBtnTextSelected,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Blood Group Grid */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Blood Group</Text>
              <View
                style={styles.bloodGroupGrid}
                accessibilityRole="radiogroup"
              >
                <TouchableOpacity
                  style={[
                    styles.bloodGroupTile,
                    bloodGroup === "ALL" && styles.bloodGroupTileSelected,
                  ]}
                  onPress={() => setBloodGroup("ALL")}
                  activeOpacity={0.75}
                  accessible={true}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: bloodGroup === "ALL" }}
                >
                  <Text
                    style={[
                      styles.bloodGroupTileText,
                      bloodGroup === "ALL" &&
                        styles.bloodGroupTileTextSelected,
                    ]}
                  >
                    All Groups
                  </Text>
                </TouchableOpacity>

                {BLOOD_GROUPS.map((bg) => {
                  const isSelected = bloodGroup === bg.value;
                  return (
                    <TouchableOpacity
                      key={bg.value}
                      style={[
                        styles.bloodGroupTile,
                        isSelected && styles.bloodGroupTileSelected,
                      ]}
                      onPress={() => setBloodGroup(bg.value)}
                      activeOpacity={0.75}
                      accessible={true}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: isSelected }}
                    >
                      <Text
                        style={[
                          styles.bloodGroupTileText,
                          isSelected && styles.bloodGroupTileTextSelected,
                        ]}
                      >
                        {bg.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* My Requests Filter Toggle */}
            <View style={styles.section}>
              <TouchableOpacity
                style={[
                  styles.toggleCard,
                  myPostsOnly && styles.toggleCardSelected,
                ]}
                onPress={() => setMyPostsOnly((prev) => !prev)}
                activeOpacity={0.8}
                accessible={true}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: myPostsOnly }}
              >
                <View style={styles.toggleCardLeft}>
                  <View
                    style={[
                      styles.iconCircle,
                      myPostsOnly && styles.iconCircleActive,
                    ]}
                  >
                    <Feather
                      name="user"
                      size={16}
                      color={
                        myPostsOnly
                          ? BLOOD_THEME.white
                          : BLOOD_THEME.deepNavy
                      }
                    />
                  </View>
                  <View style={styles.toggleTextWrap}>
                    <Text style={styles.toggleCardTitle}>
                      My Blood Requests
                    </Text>
                    <Text style={styles.toggleCardSub}>
                      Show requests submitted by your account
                    </Text>
                  </View>
                </View>
                <View
                  style={[
                    styles.checkbox,
                    myPostsOnly && styles.checkboxSelected,
                  ]}
                >
                  {myPostsOnly && (
                    <Feather
                      name="check"
                      size={13}
                      color={BLOOD_THEME.white}
                    />
                  )}
                </View>
              </TouchableOpacity>
            </View>
          </ScrollView>

          {/* Footer Action */}
          <View style={[styles.footer, { paddingBottom: bottomPadding }]}>
            <TouchableOpacity
              style={styles.applyBtn}
              onPress={handleApply}
              activeOpacity={0.85}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Apply selected filters"
            >
              <Text style={styles.applyBtnText}>
                {activeCount > 0
                  ? `Apply Filters (${activeCount} active)`
                  : "Apply Default View"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: BLOOD_THEME.scrim,
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: BLOOD_THEME.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: "hidden",
    flexShrink: 1,
    width: "100%",
    maxWidth: BLOOD_THEME.contentMaxWidth,
    alignSelf: "center",
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: BLOOD_THEME.borderStrong,
    alignSelf: "center",
    marginTop: 12,
    marginBottom: 6,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: BLOOD_THEME.borderCard,
  },
  headerTextWrap: {
    flex: 1,
    marginRight: 12,
  },
  title: {
    fontSize: 18,
    fontFamily,
    fontWeight: "800",
    color: BLOOD_THEME.deepNavy,
  },
  subtitle: {
    fontSize: 12,
    fontFamily,
    fontWeight: "500",
    color: BLOOD_THEME.subtleText,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  resetHeaderBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: BLOOD_THEME.surfaceMuted,
  },
  resetHeaderBtnText: {
    fontSize: 13,
    fontFamily,
    fontWeight: "700",
    color: BLOOD_THEME.subtleText,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: BLOOD_THEME.surfaceMuted,
    justifyContent: "center",
    alignItems: "center",
  },
  scrollView: {
    flexShrink: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
  },
  section: {
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: 13,
    fontFamily,
    fontWeight: "700",
    color: BLOOD_THEME.deepNavy,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  optionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chipBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: BLOOD_THEME.surfaceSubtle,
    borderWidth: 1,
    borderColor: BLOOD_THEME.borderInput,
  },
  chipBtnSelected: {
    backgroundColor: BLOOD_THEME.deepNavy,
    borderColor: BLOOD_THEME.deepNavy,
  },
  urgencyIcon: {
    marginRight: 4,
  },
  chipBtnText: {
    fontSize: 13,
    fontFamily,
    fontWeight: "700",
    color: BLOOD_THEME.deepNavy,
  },
  chipBtnTextSelected: {
    color: BLOOD_THEME.white,
  },
  chipCountPill: {
    backgroundColor: BLOOD_THEME.borderInput,
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 1,
    marginLeft: 6,
  },
  chipCountPillSelected: {
    backgroundColor: BLOOD_THEME.whiteSoft,
  },
  chipCountText: {
    fontSize: 11,
    fontFamily,
    fontWeight: "800",
    color: BLOOD_THEME.subtleText,
  },
  chipCountTextSelected: {
    color: BLOOD_THEME.white,
  },
  bloodGroupGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  bloodGroupTile: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: BLOOD_THEME.surfaceSubtle,
    borderWidth: 1,
    borderColor: BLOOD_THEME.borderInput,
    minWidth: 62,
    alignItems: "center",
  },
  bloodGroupTileSelected: {
    backgroundColor: BLOOD_THEME.crimson,
    borderColor: BLOOD_THEME.crimson,
  },
  bloodGroupTileText: {
    fontSize: 13,
    fontFamily,
    fontWeight: "800",
    color: BLOOD_THEME.deepNavy,
  },
  bloodGroupTileTextSelected: {
    color: BLOOD_THEME.white,
  },
  toggleCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: BLOOD_THEME.surfaceSubtle,
    borderWidth: 1,
    borderColor: BLOOD_THEME.borderInput,
    borderRadius: 16,
    padding: 14,
  },
  toggleCardSelected: {
    backgroundColor: BLOOD_THEME.roseBg,
    borderColor: BLOOD_THEME.roseBorder,
  },
  toggleCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  toggleTextWrap: {
    flex: 1,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: BLOOD_THEME.borderInput,
    justifyContent: "center",
    alignItems: "center",
  },
  iconCircleActive: {
    backgroundColor: BLOOD_THEME.crimson,
  },
  toggleCardTitle: {
    fontSize: 14,
    fontFamily,
    fontWeight: "700",
    color: BLOOD_THEME.deepNavy,
  },
  toggleCardSub: {
    fontSize: 11,
    fontFamily,
    fontWeight: "500",
    color: BLOOD_THEME.subtleText,
    marginTop: 1,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: BLOOD_THEME.borderStrong,
    justifyContent: "center",
    alignItems: "center",
  },
  checkboxSelected: {
    backgroundColor: BLOOD_THEME.crimson,
    borderColor: BLOOD_THEME.crimson,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: BLOOD_THEME.borderCard,
    backgroundColor: BLOOD_THEME.white,
  },
  applyBtn: {
    backgroundColor: BLOOD_THEME.deepNavy,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  applyBtnText: {
    fontSize: 15,
    fontFamily,
    fontWeight: "800",
    color: BLOOD_THEME.white,
  },
});
