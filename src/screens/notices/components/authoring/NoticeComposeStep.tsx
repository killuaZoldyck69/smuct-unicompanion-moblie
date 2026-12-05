import React from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { ModalKeyboardAvoidingView } from "@/components/ui/modal-keyboard-avoider";
import { colors } from "@/theme/colors";
import {
  NoticeCategory,
  NOTICE_BODY_PLAIN_MAX_LENGTH,
  NOTICE_COPY_TO_ITEM_MAX_LENGTH,
  NOTICE_COPY_TO_MAX_ITEMS,
  NOTICE_ISSUER_DESIGNATION_MAX_LENGTH,
  NOTICE_ISSUER_NAME_MAX_LENGTH,
  NOTICE_REF_MAX_LENGTH,
  NOTICE_TITLE_MAX_LENGTH,
} from "@/features/notices/notice-logic";
import {
  NOTICE_COLORS,
  NOTICE_CREATION_CATEGORIES,
} from "../../constants";
import { OfficialWysiwygEditor } from "../official-wysiwyg-editor";
import { authoringStyles as styles } from "./authoring-styles";

export interface NoticeComposeStepProps {
  isEditing: boolean;
  title: string;
  onChangeTitle: (value: string) => void;
  referenceNo: string;
  onChangeReferenceNo: (value: string) => void;
  category: NoticeCategory | "";
  onSelectCategory: (value: NoticeCategory) => void;
  body: string;
  bodyPlainLength: number;
  onChangeBody: (html: string) => void;
  issuerName: string;
  onChangeIssuerName: (value: string) => void;
  issuerDesignation: string;
  onChangeIssuerDesignation: (value: string) => void;
  copyTo: string[];
  ccInput: string;
  onChangeCcInput: (value: string) => void;
  onAddCc: () => void;
  onRemoveCc: (index: number) => void;
  hasRestoredDraft: boolean;
  draftSavedTime: string | null;
  onDiscardDraft: () => void;
  onSaveDraft: () => void;
  onCancel: () => void;
  onProceedToPreview: () => void;
  bottomInset: number;
}

export const NoticeComposeStep = React.memo(function NoticeComposeStep({
  isEditing,
  title,
  onChangeTitle,
  referenceNo,
  onChangeReferenceNo,
  category,
  onSelectCategory,
  body,
  bodyPlainLength,
  onChangeBody,
  issuerName,
  onChangeIssuerName,
  issuerDesignation,
  onChangeIssuerDesignation,
  copyTo,
  ccInput,
  onChangeCcInput,
  onAddCc,
  onRemoveCc,
  hasRestoredDraft,
  draftSavedTime,
  onDiscardDraft,
  onSaveDraft,
  onCancel,
  onProceedToPreview,
  bottomInset,
}: NoticeComposeStepProps) {
  const isBodyOverLimit = bodyPlainLength > NOTICE_BODY_PLAIN_MAX_LENGTH;

  return (
    <ModalKeyboardAvoidingView
      statusBarTranslucent={true}
      style={styles.flexOne}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {hasRestoredDraft && (
          <View style={styles.draftStatusBanner}>
            <View style={styles.draftBannerLeft}>
              <Feather
                name="file-text"
                size={15}
                color={colors.semantic.amber.deep}
              />
              <Text style={styles.draftBannerText} maxFontSizeMultiplier={1.3}>
                Draft restored{draftSavedTime ? ` (${draftSavedTime})` : ""}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onDiscardDraft}
              style={styles.discardDraftBtn}
              activeOpacity={0.7}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Discard saved draft"
            >
              <Feather
                name="trash-2"
                size={13}
                color={colors.semantic.red.accent}
              />
              <Text style={styles.discardDraftText} maxFontSizeMultiplier={1.3}>
                Discard
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.sectionHeader}>
          <Feather
            name="file-text"
            size={14}
            color={NOTICE_COLORS.deepNavy}
            style={{ marginRight: 6 }}
          />
          <Text style={styles.sectionTitle} maxFontSizeMultiplier={1.3}>
            DOCUMENT METADATA
          </Text>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>
            Notice Title <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Vacation for Eid-Ul-Adha 2026"
            placeholderTextColor={NOTICE_COLORS.subtleText}
            value={title}
            onChangeText={onChangeTitle}
            maxLength={NOTICE_TITLE_MAX_LENGTH}
            accessible={true}
            accessibilityLabel="Notice Title"
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>
            Reference / Memo Number <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. SMUCT/REG/GEN/2026/042"
            placeholderTextColor={NOTICE_COLORS.subtleText}
            value={referenceNo}
            onChangeText={onChangeReferenceNo}
            maxLength={NOTICE_REF_MAX_LENGTH}
            accessible={true}
            accessibilityLabel="Reference Number"
          />
        </View>

        <View style={styles.fieldGroup}>
          <View style={styles.labelRow}>
            <Text style={styles.labelInline}>
              Category <Text style={styles.required}>*</Text>
            </Text>
          </View>
          <View style={styles.categoryPickerRow}>
            {NOTICE_CREATION_CATEGORIES.map((cat) => {
              const isSelected = category === cat.key;
              return (
                <TouchableOpacity
                  key={cat.key}
                  onPress={() => onSelectCategory(cat.key)}
                  style={[
                    styles.categoryChip,
                    isSelected && [
                      styles.categoryChipSelected,
                      {
                        backgroundColor: cat.theme.badgeBg,
                        borderColor: cat.theme.badgeBorder,
                      },
                    ],
                  ]}
                  activeOpacity={0.7}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`Select category ${cat.label}`}
                  accessibilityState={{ selected: isSelected }}
                >
                  <Feather
                    name={cat.theme.icon}
                    size={14}
                    color={
                      isSelected
                        ? cat.theme.badgeText
                        : NOTICE_COLORS.subtleText
                    }
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.categoryChipText,
                      isSelected && {
                        color: cat.theme.badgeText,
                        fontWeight: "800",
                      },
                    ]}
                    maxFontSizeMultiplier={1.3}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Feather
            name="align-left"
            size={14}
            color={NOTICE_COLORS.deepNavy}
            style={{ marginRight: 6 }}
          />
          <Text style={styles.sectionTitle} maxFontSizeMultiplier={1.3}>
            MAIN ANNOUNCEMENT BODY
          </Text>
        </View>

        <View style={styles.fieldGroup}>
          <View style={styles.labelRow}>
            <Text style={styles.labelInline}>
              Official Text <Text style={styles.required}>*</Text>
            </Text>
            <Text
              style={[
                styles.counterText,
                isBodyOverLimit && styles.counterTextWarn,
              ]}
              maxFontSizeMultiplier={1.25}
            >
              {bodyPlainLength.toLocaleString()} /{" "}
              {NOTICE_BODY_PLAIN_MAX_LENGTH.toLocaleString()}
            </Text>
          </View>

          <OfficialWysiwygEditor
            initialValue={body}
            onChange={onChangeBody}
            maxLength={NOTICE_BODY_PLAIN_MAX_LENGTH}
            minHeight={250}
            placeholder="Enter the official announcement body text... Select any text to apply Bold, Italic, Underline, Bullet Lists, and Justify alignment."
          />
        </View>

        <View style={styles.sectionHeader}>
          <Feather
            name="user-check"
            size={14}
            color={NOTICE_COLORS.deepNavy}
            style={{ marginRight: 6 }}
          />
          <Text style={styles.sectionTitle} maxFontSizeMultiplier={1.3}>
            SIGNATORY & AUTHORITY
          </Text>
        </View>

        <View style={styles.fieldRow}>
          <View style={styles.fieldHalf}>
            <Text style={styles.label}>
              Issuer Name <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Dr. Par Mosiur"
              placeholderTextColor={NOTICE_COLORS.subtleText}
              value={issuerName}
              onChangeText={onChangeIssuerName}
              maxLength={NOTICE_ISSUER_NAME_MAX_LENGTH}
              accessible={true}
              accessibilityLabel="Issuer Name"
            />
          </View>

          <View style={styles.fieldHalf}>
            <Text style={styles.label}>
              Designation <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Registrar"
              placeholderTextColor={NOTICE_COLORS.subtleText}
              value={issuerDesignation}
              onChangeText={onChangeIssuerDesignation}
              maxLength={NOTICE_ISSUER_DESIGNATION_MAX_LENGTH}
              accessible={true}
              accessibilityLabel="Issuer Designation"
            />
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Feather
            name="users"
            size={14}
            color={NOTICE_COLORS.deepNavy}
            style={{ marginRight: 6 }}
          />
          <Text style={styles.sectionTitle} maxFontSizeMultiplier={1.3}>
            COPY TO (CC RECIPIENTS)
          </Text>
          {copyTo.length > 0 && (
            <View style={styles.ccCountBadge}>
              <Text style={styles.ccCountText} maxFontSizeMultiplier={1.25}>
                {copyTo.length}/{NOTICE_COPY_TO_MAX_ITEMS}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.ccInputRow}>
          <TextInput
            style={[styles.input, styles.ccInput]}
            placeholder="e.g. Deans of all Faculties"
            placeholderTextColor={NOTICE_COLORS.subtleText}
            value={ccInput}
            onChangeText={onChangeCcInput}
            onSubmitEditing={onAddCc}
            maxLength={NOTICE_COPY_TO_ITEM_MAX_LENGTH}
            returnKeyType="done"
            accessible={true}
            accessibilityLabel="Add recipient to CC"
          />
          <TouchableOpacity
            style={styles.addCcBtn}
            onPress={onAddCc}
            activeOpacity={0.8}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Add CC recipient"
          >
            <Feather name="plus" size={18} color={NOTICE_COLORS.white} />
          </TouchableOpacity>
        </View>

        {copyTo.length > 0 && (
          <View style={styles.ccListContainer}>
            {copyTo.map((recipient, idx) => (
              <View key={`${recipient}-${idx}`} style={styles.ccItemRow}>
                <View style={styles.ccIndexBadge}>
                  <Text style={styles.ccIndexText}>{idx + 1}</Text>
                </View>
                <Text style={styles.ccItemText}>{recipient}</Text>
                <TouchableOpacity
                  onPress={() => onRemoveCc(idx)}
                  style={styles.ccDeleteBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  activeOpacity={0.7}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove recipient ${idx + 1}`}
                >
                  <Feather
                    name="x"
                    size={14}
                    color={colors.semantic.red.accent}
                  />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <View
        style={[
          styles.footerContainer,
          { paddingBottom: Math.max(bottomInset, 14) },
        ]}
      >
        <View style={styles.footerButtonsRow}>
          {isEditing ? (
            <TouchableOpacity
              style={styles.saveDraftBtn}
              onPress={onCancel}
              activeOpacity={0.8}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Cancel editing notice"
            >
              <Feather
                name="x"
                size={16}
                color={NOTICE_COLORS.deepNavy}
                style={{ marginRight: 7 }}
              />
              <Text style={styles.saveDraftBtnText} maxFontSizeMultiplier={1.3}>
                Cancel
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.saveDraftBtn}
              onPress={onSaveDraft}
              activeOpacity={0.8}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Save Notice as Draft"
            >
              <Feather
                name="bookmark"
                size={16}
                color={NOTICE_COLORS.deepNavy}
                style={{ marginRight: 7 }}
              />
              <Text style={styles.saveDraftBtnText} maxFontSizeMultiplier={1.3}>
                Save Draft
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.proceedBtn}
            onPress={onProceedToPreview}
            activeOpacity={0.85}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Review notice as students and teachers see it"
          >
            <Text style={styles.proceedBtnText} maxFontSizeMultiplier={1.3}>
              Review & Preview
            </Text>
            <Feather
              name="arrow-right"
              size={16}
              color={NOTICE_COLORS.white}
              style={{ marginLeft: 7 }}
            />
          </TouchableOpacity>
        </View>
      </View>
    </ModalKeyboardAvoidingView>
  );
});
