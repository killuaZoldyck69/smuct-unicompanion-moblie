import React, { useCallback } from "react";
import { Feather, FontAwesome5 } from "@expo/vector-icons";

import { AddSlotModal } from "@/screens/admin-add-faculty/components/modals/add-slot-modal";
import { SelectionModal } from "@/screens/admin-add-faculty/components/selection-modal";
import { AdminUser, UpdateAdminTeacherProfilePayload } from "../../types";
import { EditProfileModalShell } from "./edit-profile/EditProfileModalShell";
import { PersonalContactSection } from "./edit-profile/PersonalContactSection";
import { SocialLinksSection } from "./edit-profile/SocialLinksSection";
import { TeacherExpertiseBlock } from "./edit-profile/TeacherExpertiseBlock";
import { TeacherOfficeSection } from "./edit-profile/TeacherOfficeSection";
import { TeacherPositionSection } from "./edit-profile/TeacherPositionSection";
import { TeacherQualificationsSection } from "./edit-profile/TeacherQualificationsSection";
import { useEditTeacherProfileForm } from "./edit-profile/useEditTeacherProfileForm";

interface EditTeacherProfileModalProps {
  visible: boolean;
  user: AdminUser;
  onClose: () => void;
  onSave: (
    userId: string,
    data: UpdateAdminTeacherProfilePayload,
  ) => Promise<unknown> | void;
  isSaving?: boolean;
}

export const EditTeacherProfileModal = React.memo(
  ({
    visible,
    user,
    onClose,
    onSave,
    isSaving = false,
  }: EditTeacherProfileModalProps) => {
    const form = useEditTeacherProfileForm({
      visible,
      user,
      onClose,
      onSave,
      isSaving,
    });

    const { setActiveSelector, setIsSlotModalOpen, setIsAddingQual } = form;

    const handleOpenDesignation = useCallback(
      () => setActiveSelector("designation"),
      [setActiveSelector],
    );
    const handleOpenFaculty = useCallback(
      () => setActiveSelector("faculty"),
      [setActiveSelector],
    );
    const handleOpenSlotModal = useCallback(
      () => setIsSlotModalOpen(true),
      [setIsSlotModalOpen],
    );
    const handleCancelQual = useCallback(
      () => setIsAddingQual(false),
      [setIsAddingQual],
    );

    return (
      <EditProfileModalShell
        visible={visible}
        title="Edit Faculty Profile"
        isSaving={isSaving}
        onCancel={onClose}
        onRequestClose={form.handleRequestClose}
        onSave={form.handleSave}
        saveButtonColor="#1E222B"
        bannerName={user.name || "Faculty Member"}
        idBadgeText={
          form.profile?.teacherId ? `ID: ${form.profile.teacherId}` : null
        }
        email={user.email}
        bannerIcon={<Feather name="user-check" size={20} color="#4338CA" />}
        bannerIconBg="#EEF2FF"
        scrollViewRef={form.scrollViewRef}
        overlays={
          <>
            <SelectionModal
              visible={form.activeSelector !== null}
              title={form.selectorTitle}
              options={form.selectorOptions}
              selectedValue={form.currentSelectorValue}
              onSelect={form.handleSelectOption}
              onClose={form.handleCloseSelector}
              hideSearch={
                form.activeSelector === "designation" ||
                form.activeSelector === "faculty"
              }
            />
            <AddSlotModal
              visible={form.isSlotModalOpen}
              onAdd={form.handleAddSlot}
              onClose={form.handleCloseSlotModal}
            />
          </>
        }
      >
        <PersonalContactSection
          sectionTitle="PERSONAL & CONTACT"
          headerIcon={<Feather name="user" size={15} color="#4338CA" />}
          headerIconBg="#EEF2FF"
          name={form.name}
          onChangeName={form.handleNameChange}
          namePlaceholder="Faculty member full name"
          phoneNumber={form.phoneNumber}
          onChangePhone={form.handlePhoneChange}
          bloodGroup={form.bloodGroup}
          onSelectBloodGroup={form.setBloodGroup}
          accentTheme="rose"
          isSaving={isSaving}
        />

        <TeacherPositionSection
          designation={form.designation}
          administrativeRole={form.administrativeRole}
          onSelectAdminRole={form.setAdministrativeRole}
          faculty={form.faculty}
          department={form.department}
          advisoryBatch={form.advisoryBatch}
          onChangeAdvisoryBatch={form.setAdvisoryBatch}
          onPressDesignation={handleOpenDesignation}
          onPressFaculty={handleOpenFaculty}
          onPressDepartment={form.handleDepartmentPress}
          isSaving={isSaving}
        />

        <TeacherOfficeSection
          officeRoom={form.officeRoom}
          onChangeOfficeRoom={form.handleOfficeRoomChange}
          dayOff={form.dayOff}
          onSelectDayOff={form.setDayOff}
          consultationSlots={form.consultationSlots}
          onOpenSlotModal={handleOpenSlotModal}
          onRemoveSlot={form.handleRemoveSlot}
          isSaving={isSaving}
        />

        <SocialLinksSection
          sectionTitle="WEB LINKS & RESEARCH"
          sectionTitleColor="#6B21A8"
          headerIcon={<FontAwesome5 name="globe" size={14} color="#7C3AED" />}
          headerIconBg="#F3E8FF"
          linkedInLabel="LinkedIn Profile URL"
          linkedInUrl={form.linkedInUrl}
          onChangeLinkedInUrl={form.setLinkedInUrl}
          websiteLabel="Personal / Portfolio URL"
          websiteUrl={form.personalWebsiteUrl}
          onChangeWebsiteUrl={form.setPersonalWebsiteUrl}
          websiteIconColor="#0D9488"
          websitePlaceholder="https://faculty-portfolio.com"
          isSaving={isSaving}
        >
          <TeacherExpertiseBlock
            expertiseFields={form.expertiseFields}
            newExpertiseInput={form.newExpertiseInput}
            onChangeNewExpertiseInput={form.setNewExpertiseInput}
            onAddExpertise={form.handleAddExpertise}
            onRemoveExpertise={form.handleRemoveExpertise}
            isSaving={isSaving}
          />
        </SocialLinksSection>

        <TeacherQualificationsSection
          qualifications={form.qualifications}
          isAddingQual={form.isAddingQual}
          onToggleAddingQual={form.handleToggleAddingQual}
          onCancelAddingQual={handleCancelQual}
          newQualDegree={form.newQualDegree}
          onChangeNewQualDegree={form.setNewQualDegree}
          newQualField={form.newQualField}
          onChangeNewQualField={form.setNewQualField}
          newQualInstitution={form.newQualInstitution}
          onChangeNewQualInstitution={form.setNewQualInstitution}
          onAddQualification={form.handleAddQualification}
          onRemoveQualification={form.handleRemoveQualification}
          isSaving={isSaving}
        />
      </EditProfileModalShell>
    );
  },
);
