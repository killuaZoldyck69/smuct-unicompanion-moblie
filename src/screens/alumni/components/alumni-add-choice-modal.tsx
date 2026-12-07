import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { BENTO, fontFamily } from "../constants";

export interface AlumniAddChoiceModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectCsv: () => void;
  onSelectManualForm: () => void;
}

export const AlumniAddChoiceModal: React.FC<AlumniAddChoiceModalProps> =
  React.memo(({ visible, onClose, onSelectCsv, onSelectManualForm }) => {
    const insets = useSafeAreaInsets();
    const syncedVisible = useStatusBarSyncedModalVisible(visible);
    useModalStatusBar(visible, "light-content", "dark-content");

    const bottomPadding =
      Math.max(insets.bottom, 16) + (Platform.OS === "android" ? 14 : 8);

    return (
      <Modal
        visible={syncedVisible}
        transparent={true}
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        accessibilityViewIsModal={true}
        animationType="fade"
        onRequestClose={onClose}
      >
        <View style={styles.backdrop}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={onClose}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Close add options modal"
          />

          <View
            style={[styles.sheetContainer, { paddingBottom: bottomPadding }]}
          >
            <View style={styles.dragHandle} />

            <View style={styles.header}>
              <View style={styles.headerTextCol}>
                <Text style={styles.title}>Add to Alumni Network</Text>
                <Text style={styles.subtitle}>
                  Select how you want to add alumni records
                </Text>
              </View>

              <TouchableOpacity
                onPress={onClose}
                style={styles.closeBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Close"
              >
                <Feather name="x" size={20} color={BENTO.navy} />
              </TouchableOpacity>
            </View>

            <View style={styles.optionsWrap}>
              <TouchableOpacity
                style={styles.optionCard}
                onPress={onSelectCsv}
                activeOpacity={0.78}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Upload CSV file. Supports single or multiple alumni data upload at once."
              >
                <View style={[styles.iconBox, styles.iconBoxCsv]}>
                  <Feather name="upload-cloud" size={22} color={BENTO.emerald} />
                </View>

                <View style={styles.cardContent}>
                  <View style={styles.cardTitleRow}>
                    <Text style={styles.cardTitle}>CSV Upload</Text>
                    <View style={styles.badgeCsv}>
                      <Text style={styles.badgeCsvText}>
                        SINGLE OR MULTIPLE
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.cardDesc}>
                    Import single or multiple alumni records at once via CSV
                    with live preview & validation.
                  </Text>
                </View>

                <Feather
                  name="chevron-right"
                  size={18}
                  color={BENTO.slateLight}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.optionCard}
                onPress={onSelectManualForm}
                activeOpacity={0.78}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Add a single new alumnus with manual form."
              >
                <View style={[styles.iconBox, styles.iconBoxForm]}>
                  <Feather name="user-plus" size={22} color={BENTO.blueText} />
                </View>

                <View style={styles.cardContent}>
                  <View style={styles.cardTitleRow}>
                    <Text style={styles.cardTitle}>Single Alumnus</Text>
                    <View style={styles.badgeForm}>
                      <Text style={styles.badgeFormText}>MANUAL ENTRY</Text>
                    </View>
                  </View>
                  <Text style={styles.cardDesc}>
                    Add a single new alumnus by filling in contact, academic,
                    and employment details.
                  </Text>
                </View>

                <Feather
                  name="chevron-right"
                  size={18}
                  color={BENTO.slateLight}
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    );
  });

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: BENTO.scrim,
    justifyContent: "flex-end",
  },
  sheetContainer: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    backgroundColor: BENTO.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 12,
    ...Platform.select({
      ios: {
        shadowColor: BENTO.navy,
        shadowOffset: { width: 0, height: -6 },
        shadowOpacity: 0.12,
        shadowRadius: 16,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: BENTO.slate200,
    alignSelf: "center",
    marginBottom: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  headerTextCol: {
    flex: 1,
    marginRight: 12,
  },
  title: {
    fontFamily,
    fontSize: 19,
    fontWeight: "800",
    color: BENTO.navy,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily,
    fontSize: 13,
    color: BENTO.slate,
    marginTop: 3,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: BENTO.slateSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  optionsWrap: {
    gap: 12,
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BENTO.white,
    borderWidth: 1.5,
    borderColor: BENTO.slate200,
    borderRadius: 18,
    padding: 16,
    gap: 14,
    ...Platform.select({
      ios: {
        shadowColor: BENTO.navy,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBoxCsv: {
    backgroundColor: BENTO.emeraldBg,
    borderColor: BENTO.emeraldBorder,
  },
  iconBoxForm: {
    backgroundColor: BENTO.blueBg,
    borderColor: BENTO.blueBorder,
  },
  cardContent: {
    flex: 1,
  },
  cardTitleRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 8,
    rowGap: 4,
    marginBottom: 4,
  },
  cardTitle: {
    fontFamily,
    fontSize: 15,
    fontWeight: "700",
    color: BENTO.navy,
  },
  badgeCsv: {
    backgroundColor: BENTO.emeraldBadgeBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeCsvText: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: BENTO.emeraldDarkText,
    letterSpacing: 0.3,
  },
  badgeForm: {
    backgroundColor: BENTO.blueSoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeFormText: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: BENTO.blueDeep,
    letterSpacing: 0.3,
  },
  cardDesc: {
    fontFamily,
    fontSize: 12,
    color: BENTO.slate,
    lineHeight: 17,
  },
});
