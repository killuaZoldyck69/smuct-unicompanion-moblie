import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { colors } from "@/theme/colors";
import { MaterialSectionTab } from "./types";
import { fontFamily, titleFontFamily } from "@/theme/typography";

interface MaterialsHeaderActionProps {
  canManage: boolean;
  activeTab: MaterialSectionTab;
  onUploadPress: () => void;
  readOnly?: boolean;
}

export const MaterialsHeaderAction: React.FC<MaterialsHeaderActionProps> = React.memo(
  ({ canManage, activeTab, onUploadPress, readOnly = false }) => {
    // If readOnly (e.g. Administrator), cannot upload to either tab
    // Otherwise: only Teachers and CRs (canManage) can upload Course Materials,
    // and Student Resources can be uploaded by students & teachers.
    const isOfficialTab = activeTab === "OFFICIAL";
    const canUpload = readOnly ? false : isOfficialTab ? canManage : true;

    const sectionTitle = isOfficialTab
      ? "Course Materials"
      : "Student Resources";

    const sectionSubtitle = isOfficialTab
      ? "Uploaded by Teacher & CR"
      : "Contributed by Peers & Classmates";

    const handleLockNotice = () => {
      Toast.show({
        type: "info",
        text1: "Teacher & CR Access Only",
        text2:
          "Only course teachers and CRs can publish official Course Materials. Switch to 'Student Resources' to share notes with classmates.",
        visibilityTime: 4000,
      });
    };

    return (
      <View style={styles.container}>
        <View style={styles.headerLeft}>
          <Text style={styles.sectionTitle}>{sectionTitle}</Text>
          <Text style={styles.sectionSubtitle}>{sectionSubtitle}</Text>
        </View>

        {canUpload ? (
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={onUploadPress}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            activeOpacity={0.75}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Upload to ${sectionTitle}`}
          >
            <Feather
              name="plus"
              size={18}
              color={colors.navyInk}
              importantForAccessibility="no"
            />
          </TouchableOpacity>
        ) : !readOnly ? (
          <TouchableOpacity
            style={styles.lockBadge}
            onPress={handleLockNotice}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.7}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Only teachers and CRs can upload course materials"
          >
            <Feather
              name="lock"
              size={13}
              color={colors.slate600}
              importantForAccessibility="no"
            />
          </TouchableOpacity>
        ) : null}
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 0,
    paddingTop: 4,
    paddingBottom: 10,
  },
  headerLeft: {
    flex: 1,
    paddingRight: 12,
  },
  sectionTitle: {
    fontFamily: titleFontFamily,
    fontSize: 16.5,
    fontWeight: "800",
    color: colors.navyInk,
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  sectionSubtitle: {
    fontFamily,
    fontSize: 12,
    fontWeight: "500",
    color: colors.slate500,
  },
  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.inkAlpha08,
    shadowColor: colors.navyInk,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  lockBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
  },
});
