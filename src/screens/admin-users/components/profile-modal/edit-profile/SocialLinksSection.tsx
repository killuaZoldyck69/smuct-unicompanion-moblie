import React from "react";
import { Text, TextInput, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { ADMIN_USERS_MAX_URL_LENGTH } from "../../../constants";
import { editModalStyles } from "./shared-styles";

interface SocialLinksSectionProps {
  sectionTitle: string;
  sectionTitleColor?: string;
  headerIcon: React.ReactNode;
  headerIconBg: string;
  linkedInLabel: string;
  linkedInUrl: string;
  onChangeLinkedInUrl: (val: string) => void;
  websiteLabel: string;
  websiteUrl: string;
  onChangeWebsiteUrl: (val: string) => void;
  websiteIconColor: string;
  websitePlaceholder: string;
  isSaving: boolean;
  children?: React.ReactNode;
}

export const SocialLinksSection = React.memo(
  ({
    sectionTitle,
    sectionTitleColor = "#334155",
    headerIcon,
    headerIconBg,
    linkedInLabel,
    linkedInUrl,
    onChangeLinkedInUrl,
    websiteLabel,
    websiteUrl,
    onChangeWebsiteUrl,
    websiteIconColor,
    websitePlaceholder,
    isSaving,
    children,
  }: SocialLinksSectionProps) => {
    return (
      <View style={editModalStyles.card}>
        <View style={editModalStyles.cardHeader}>
          <View
            style={[
              editModalStyles.cardHeaderIcon,
              { backgroundColor: headerIconBg },
            ]}
          >
            {headerIcon}
          </View>
          <Text
            style={[editModalStyles.cardTitle, { color: sectionTitleColor }]}
          >
            {sectionTitle}
          </Text>
        </View>

        <View style={editModalStyles.fieldGroup}>
          <Text style={editModalStyles.fieldLabel}>{linkedInLabel}</Text>
          <View style={editModalStyles.inputWithIcon}>
            <Feather
              name="linkedin"
              size={15}
              color="#0A66C2"
              style={editModalStyles.inputIcon}
            />
            <TextInput
              style={editModalStyles.inputInner}
              value={linkedInUrl}
              onChangeText={onChangeLinkedInUrl}
              placeholder="https://linkedin.com/in/username"
              placeholderTextColor="#94A3B8"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              maxLength={ADMIN_USERS_MAX_URL_LENGTH}
              editable={!isSaving}
            />
          </View>
        </View>

        <View style={editModalStyles.fieldGroup}>
          <Text style={editModalStyles.fieldLabel}>{websiteLabel}</Text>
          <View style={editModalStyles.inputWithIcon}>
            <Feather
              name="globe"
              size={15}
              color={websiteIconColor}
              style={editModalStyles.inputIcon}
            />
            <TextInput
              style={editModalStyles.inputInner}
              value={websiteUrl}
              onChangeText={onChangeWebsiteUrl}
              placeholder={websitePlaceholder}
              placeholderTextColor="#94A3B8"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              maxLength={ADMIN_USERS_MAX_URL_LENGTH}
              editable={!isSaving}
            />
          </View>
        </View>

        {children}
      </View>
    );
  },
);
