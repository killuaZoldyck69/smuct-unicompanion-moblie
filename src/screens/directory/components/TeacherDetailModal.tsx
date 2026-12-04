import React, { useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Share,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { toastConfig } from "@/components/ui/toast-config";
import { TeacherDirectoryItem } from "@/services/directory-service";
import {
  TeacherProfileHeroCard,
  TeacherAcademicCard,
  TeacherOfficeAvailabilityCard,
  TeacherProfessionalProfileCard,
} from "@/components/teacher-profile";
import { formatBloodGroup } from "@/utils/academic-formatters";
import { formatConsultationSlots } from "@/utils/consultation-formatter";
import { useModalStatusBar } from "@/hooks/use-modal-status-bar";
import { colors } from "@/theme/colors";
import { titleFontFamily } from "../constants";

export interface TeacherDetailModalProps {
  teacher: TeacherDirectoryItem | null;
  visible: boolean;
  onClose: () => void;
}

export const TeacherDetailModal: React.FC<TeacherDetailModalProps> = React.memo(
  ({ teacher, visible, onClose }) => {
    const insets = useSafeAreaInsets();
    useModalStatusBar(visible, "dark-content", "dark-content");

    const handleShare = useCallback(async () => {
      if (!teacher) return;
      const profile = teacher.teacherProfile;
      const formattedConsultation = formatConsultationSlots(
        profile?.consultationSlots,
        "",
      );
      const formattedBloodGroup = formatBloodGroup(teacher.bloodGroup);
      try {
        await Share.share({
          title: `Faculty Contact: ${teacher.name}`,
          message:
            `${teacher.name} (${profile?.designation || "Faculty Member"}, ${profile?.department || "Department"})\n` +
            `Teacher ID: ${profile?.teacherId || "N/A"}\n` +
            `Email: ${teacher.email || "N/A"}\n` +
            (teacher.phoneNumber ? `Phone: ${teacher.phoneNumber}\n` : "") +
            (formattedBloodGroup
              ? `Blood Group: ${formattedBloodGroup}\n`
              : "") +
            (profile?.officeRoom ? `Office: ${profile.officeRoom}\n` : "") +
            (formattedConsultation
              ? `Consultation: ${formattedConsultation}\n`
              : ""),
        });
      } catch {}
    }, [teacher]);

    if (!teacher) return null;

    const profile = teacher.teacherProfile;

    return (
      <Modal
        visible={visible}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={onClose}
        statusBarTranslucent={true}
        accessibilityViewIsModal={true}
      >
        <View
          style={[
            styles.modalContainer,
            {
              paddingTop: insets.top,
            },
          ]}
        >
          {visible && <ExpoStatusBar style="dark" />}

          <View style={styles.modalHeader}>
            <Text style={styles.modalHeaderTitle}>Faculty Profile</Text>

            <View style={styles.headerActions}>
              <TouchableOpacity
                onPress={handleShare}
                style={styles.headerActionBtn}
                activeOpacity={0.75}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Share faculty contact details"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather name="share-2" size={18} color={colors.navyInk} />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={onClose}
                style={styles.headerActionBtn}
                activeOpacity={0.75}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Close faculty profile"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather name="x" size={19} color={colors.navyInk} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: Math.max(insets.bottom + 32, 48) },
            ]}
            showsVerticalScrollIndicator={false}
          >
            <TeacherProfileHeroCard
              name={teacher.name}
              email={teacher.email}
              image={teacher.image}
              designation={profile?.designation}
              administrativeRole={profile?.administrativeRole}
              bloodGroup={teacher.bloodGroup}
            />

            <TeacherAcademicCard profile={profile} />

            <TeacherOfficeAvailabilityCard
              profile={profile}
              phoneNumber={teacher.phoneNumber}
            />

            <TeacherProfessionalProfileCard profile={profile} />
          </ScrollView>

          {visible && <Toast config={toastConfig} topOffset={insets.top + 12} />}
        </View>
      </Modal>
    );
  },
);

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: colors.adminBackground,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
    backgroundColor: colors.adminBackground,
  },
  modalHeaderTitle: {
    fontFamily: titleFontFamily,
    fontSize: 20,
    fontWeight: "800",
    color: colors.navyInk,
    letterSpacing: -0.3,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headerActionBtn: {
    padding: 7,
    borderRadius: 10,
    backgroundColor: colors.slate100,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    padding: 18,
  },
});
