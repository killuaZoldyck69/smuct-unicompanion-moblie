import React from "react";
import { Feather, Ionicons } from "@expo/vector-icons";

import { SelectionModal } from "@/screens/admin-add-faculty/components/selection-modal";
import { AdminUser, UpdateAdminStudentProfilePayload } from "../../types";
import { EditProfileModalShell } from "./edit-profile/EditProfileModalShell";
import { PersonalContactSection } from "./edit-profile/PersonalContactSection";
import { SocialLinksSection } from "./edit-profile/SocialLinksSection";
import { StudentAcademicSection } from "./edit-profile/StudentAcademicSection";
import { StudentLeadershipAndSkillsSection } from "./edit-profile/StudentLeadershipAndSkillsSection";
import { useEditStudentProfileForm } from "./edit-profile/useEditStudentProfileForm";

interface EditStudentProfileModalProps {
  visible: boolean;
  user: AdminUser;
  onClose: () => void;
  onSave: (
    userId: string,
    data: UpdateAdminStudentProfilePayload,
  ) => Promise<unknown> | void;
  isSaving?: boolean;
}

export const EditStudentProfileModal = React.memo(
  ({
    visible,
    user,
    onClose,
    onSave,
    isSaving = false,
  }: EditStudentProfileModalProps) => {
    const form = useEditStudentProfileForm({
      visible,
      user,
      onClose,
      onSave,
      isSaving,
    });

    const selectionTitle =
      form.activeSelector === "program"
        ? "Select Academic Program"
        : form.activeSelector === "faculty"
          ? "Select Faculty"
          : "Select Department";

    const selectionOptions =
      form.activeSelector === "program"
        ? form.programOptions
        : form.activeSelector === "faculty"
          ? form.facultyOptions
          : form.departmentOptions;

    const selectedValue =
      form.activeSelector === "program"
        ? form.program
        : form.activeSelector === "faculty"
          ? form.faculty
          : form.department;

    return (
      <EditProfileModalShell
        visible={visible}
        title="Edit Student Profile"
        isSaving={isSaving}
        onCancel={onClose}
        onRequestClose={form.handleRequestClose}
        onSave={form.handleSave}
        saveButtonColor="#047857"
        bannerName={user.name || "Student"}
        idBadgeText={
          form.profile?.studentId ? `#${form.profile.studentId}` : null
        }
        email={user.email}
        bannerIcon={<Ionicons name="school" size={22} color="#00875A" />}
        bannerIconBg="#ECFDF5"
        overlays={
          <SelectionModal
            visible={form.activeSelector !== null}
            title={selectionTitle}
            options={selectionOptions}
            selectedValue={selectedValue}
            onSelect={form.handleSelectorSelect}
            onClose={form.handleCloseSelector}
          />
        }
      >
        <PersonalContactSection
          sectionTitle="BASIC INFORMATION"
          headerIcon={<Feather name="user" size={13} color="#00875A" />}
          headerIconBg="#ECFDF5"
          name={form.name}
          onChangeName={form.handleNameChange}
          namePlaceholder="Student full name"
          phoneNumber={form.phoneNumber}
          onChangePhone={form.handlePhoneChange}
          bloodGroup={form.bloodGroup}
          onSelectBloodGroup={form.setBloodGroup}
          accentTheme="emerald"
          isSaving={isSaving}
        />

        <StudentAcademicSection
          studentId={form.studentId}
          onChangeStudentId={form.setStudentId}
          program={form.program}
          faculty={form.faculty}
          department={form.department}
          onOpenSelector={form.setActiveSelector}
          batch={form.batch}
          onChangeBatch={form.setBatch}
          section={form.section}
          onChangeSection={form.setSection}
          currentSemester={form.currentSemester}
          onSelectSemester={form.setCurrentSemester}
          currentTerm={form.currentTerm}
          onChangeCurrentTerm={form.setCurrentTerm}
          isSaving={isSaving}
        />

        <StudentLeadershipAndSkillsSection
          isCR={form.isCR}
          onToggleCR={form.setIsCR}
          skills={form.skills}
          newSkillInput={form.newSkillInput}
          onChangeNewSkillInput={form.setNewSkillInput}
          onAddSkill={form.handleAddSkill}
          onRemoveSkill={form.handleRemoveSkill}
          isSaving={isSaving}
        />

        <SocialLinksSection
          sectionTitle="PORTFOLIO & SOCIAL LINKS"
          headerIcon={<Feather name="link" size={13} color="#0284C7" />}
          headerIconBg="#E0F2FE"
          linkedInLabel="LinkedIn Profile"
          linkedInUrl={form.linkedInUrl}
          onChangeLinkedInUrl={form.setLinkedInUrl}
          websiteLabel="Personal Website / Portfolio"
          websiteUrl={form.personalWebsiteUrl}
          onChangeWebsiteUrl={form.setPersonalWebsiteUrl}
          websiteIconColor="#0284C7"
          websitePlaceholder="https://yourportfolio.com"
          isSaving={isSaving}
        />
      </EditProfileModalShell>
    );
  },
);
