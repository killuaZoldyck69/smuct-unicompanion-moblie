import React, { useState } from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { BENTO_THEME } from "../constants";
import {
  formatBatch,
  formatSection,
  formatSemester,
  formatTermOffer,
  resolveCanonicalDepartmentName,
} from "../utils";
import { styles } from "../styles";
import { DepartmentPickerModal } from "./DepartmentPickerModal";

interface CohortSectionProps {
  isCR: boolean;
  department: string;
  batch: string;
  section: string;
  semesterNumber: string;
  termOffer: string;
  userDepartment?: string;
  userBatch?: string;
  userSection?: string;
  userSemester?: number | string;
  userTerm?: string | null;
  onChangeDepartment: (val: string) => void;
  onChangeBatch: (val: string) => void;
  onChangeSection: (val: string) => void;
  onChangeSemester: (val: string) => void;
  onChangeTerm: (val: string) => void;
  onOpenDepartmentPicker?: () => void;
}

export const CohortSection = React.memo(function CohortSection({
  isCR,
  department,
  batch,
  section,
  semesterNumber,
  termOffer,
  userDepartment,
  userBatch,
  userSection,
  userSemester,
  userTerm,
  onChangeDepartment,
  onChangeBatch,
  onChangeSection,
  onChangeSemester,
  onChangeTerm,
  onOpenDepartmentPicker,
}: CohortSectionProps) {
  const [isDepartmentPickerOpen, setIsDepartmentPickerOpen] = useState(false);

  if (isCR) {
    const displayDept =
      resolveCanonicalDepartmentName(department || userDepartment) ||
      "Department";
    const displayBatch = batch || userBatch || "—";
    const rawDisplaySection = section.trim() || userSection?.trim() || "";
    const displaySemester = semesterNumber || userSemester || "—";
    const fallbackTerm = `Fall ${new Date().getFullYear()}`;
    const displayTerm = termOffer || userTerm || fallbackTerm;

    return (
      <View
        style={[
          styles.bentoCard,
          styles.mintBentoCard,
          styles.crCohortCard,
        ]}
      >
        <View style={styles.crCohortHeaderRow}>
          <View
            style={[
              styles.cardHeaderIcon,
              { backgroundColor: BENTO_THEME.mintHeaderBg },
            ]}
          >
            <Feather
              name="shield"
              size={16}
              color={BENTO_THEME.mintIcon}
            />
          </View>
          <View style={{ flex: 1 }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Text style={styles.crCohortHeaderTitle}>Target Cohort</Text>
              <View style={styles.crVerifiedBadge}>
                <Feather
                  name="check"
                  size={10}
                  color={colors.semantic.emerald.darker}
                />
                <Text style={styles.crVerifiedText}>CR Linked</Text>
              </View>
            </View>
            <Text
              style={[
                styles.cardHeaderSub,
                { color: BENTO_THEME.mintSub },
              ]}
            >
              Auto-assigned from your verified student profile
            </Text>
          </View>
        </View>

        <View style={styles.crCohortPillsGrid}>
          <View style={styles.crCohortChip}>
            <Feather
              name="book-open"
              size={12}
              color={BENTO_THEME.mintIcon}
            />
            <Text style={styles.crCohortChipText} numberOfLines={1}>
              {displayDept}
            </Text>
          </View>

          <View style={styles.crCohortChip}>
            <Feather name="users" size={12} color={BENTO_THEME.mintIcon} />
            <Text style={styles.crCohortChipText}>
              {rawDisplaySection
                ? `Batch ${displayBatch} (Sec ${rawDisplaySection})`
                : `Batch ${displayBatch}`}
            </Text>
          </View>

          <View style={styles.crCohortChip}>
            <Feather name="grid" size={12} color={BENTO_THEME.mintIcon} />
            <Text style={styles.crCohortChipText}>Sem {displaySemester}</Text>
          </View>

          <View style={styles.crCohortChip}>
            <Feather
              name="calendar"
              size={12}
              color={BENTO_THEME.mintIcon}
            />
            <Text style={styles.crCohortChipText}>{displayTerm}</Text>
          </View>
        </View>
      </View>
    );
  }

  const resolvedDepartment = resolveCanonicalDepartmentName(department);

  return (
    <View style={[styles.bentoCard, styles.mintBentoCard]}>
      <View style={styles.cardHeaderRow}>
        <View
          style={[
            styles.cardHeaderIcon,
            { backgroundColor: BENTO_THEME.mintHeaderBg },
          ]}
        >
          <Feather name="layers" size={16} color={BENTO_THEME.mintIcon} />
        </View>
        <View style={styles.cardHeaderTextGroup}>
          <Text style={styles.cardHeaderTitle}>Cohort & Term</Text>
          <Text
            style={[styles.cardHeaderSub, { color: BENTO_THEME.mintSub }]}
          >
            Department, batch & semester
          </Text>
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={[styles.inputLabel, { color: BENTO_THEME.mintLabel }]}>
          DEPARTMENT
        </Text>
        <TouchableOpacity
          style={[styles.inputBox, styles.mintInputBox]}
          onPress={
            onOpenDepartmentPicker ?? (() => setIsDepartmentPickerOpen(true))
          }
          activeOpacity={0.75}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={
            resolvedDepartment
              ? `Selected department: ${resolvedDepartment}`
              : "Select Department"
          }
        >
          <Feather
            name="briefcase"
            size={15}
            color={BENTO_THEME.mintIcon}
            style={styles.inputLeadingIcon}
          />
          <Text
            style={[
              styles.pickerValueText,
              !resolvedDepartment && { color: BENTO_THEME.slateLight },
            ]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {resolvedDepartment || "Select Department"}
          </Text>
          <Feather
            name="chevron-down"
            size={16}
            color={BENTO_THEME.mintIcon}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.gridRow}>
        <View style={styles.gridItem}>
          <Text
            style={[styles.inputLabel, { color: BENTO_THEME.mintLabel }]}
          >
            BATCH
          </Text>
          <View style={[styles.inputBox, styles.mintInputBox]}>
            <Feather
              name="users"
              size={15}
              color={BENTO_THEME.mintIcon}
              style={styles.inputLeadingIcon}
            />
            <TextInput
              style={styles.input}
              value={batch}
              onChangeText={(t) => onChangeBatch(formatBatch(t))}
              placeholder="e.g. 37"
              placeholderTextColor={BENTO_THEME.slateLight}
              keyboardType="number-pad"
              accessible={true}
              accessibilityLabel="Batch"
            />
          </View>
        </View>

        <View style={styles.gridItem}>
          <Text
            style={[styles.inputLabel, { color: BENTO_THEME.mintLabel }]}
          >
            SECTION
          </Text>
          <View style={[styles.inputBox, styles.mintInputBox]}>
            <Feather
              name="bookmark"
              size={15}
              color={BENTO_THEME.mintIcon}
              style={styles.inputLeadingIcon}
            />
            <TextInput
              style={styles.input}
              value={section}
              onChangeText={(t) => onChangeSection(formatSection(t))}
              onBlur={() => onChangeSection(formatSection(section).trim())}
              placeholder="e.g. B"
              placeholderTextColor={BENTO_THEME.slateLight}
              autoCapitalize="characters"
              accessible={true}
              accessibilityLabel="Section"
            />
          </View>
        </View>
      </View>

      <View style={styles.gridRow}>
        <View style={styles.gridItem}>
          <Text
            style={[styles.inputLabel, { color: BENTO_THEME.mintLabel }]}
          >
            TERM / OFFER
          </Text>
          <View style={[styles.inputBox, styles.mintInputBox]}>
            <Feather
              name="calendar"
              size={15}
              color={BENTO_THEME.mintIcon}
              style={styles.inputLeadingIcon}
            />
            <TextInput
              style={styles.input}
              value={termOffer}
              onChangeText={(t) => onChangeTerm(formatTermOffer(t))}
              onBlur={() => onChangeTerm(formatTermOffer(termOffer).trim())}
              placeholder="e.g. Fall 2026"
              placeholderTextColor={BENTO_THEME.slateLight}
              autoCapitalize="words"
              accessible={true}
              accessibilityLabel="Term or Offer"
            />
          </View>
        </View>

        <View style={styles.gridItem}>
          <Text
            style={[styles.inputLabel, { color: BENTO_THEME.mintLabel }]}
          >
            SEMESTER
          </Text>
          <View style={[styles.inputBox, styles.mintInputBox]}>
            <Feather
              name="grid"
              size={15}
              color={BENTO_THEME.mintIcon}
              style={styles.inputLeadingIcon}
            />
            <TextInput
              style={styles.input}
              value={semesterNumber}
              onChangeText={(t) => onChangeSemester(formatSemester(t))}
              placeholder="e.g. 9"
              placeholderTextColor={BENTO_THEME.slateLight}
              keyboardType="number-pad"
              accessible={true}
              accessibilityLabel="Semester number"
            />
          </View>
        </View>
      </View>

      {!onOpenDepartmentPicker && (
        <DepartmentPickerModal
          visible={isDepartmentPickerOpen}
          selectedDepartment={department}
          onSelectDepartment={onChangeDepartment}
          onClose={() => setIsDepartmentPickerOpen(false)}
        />
      )}
    </View>
  );
});
