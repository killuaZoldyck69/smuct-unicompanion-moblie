import React from "react";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

import { toastConfig } from "@/components/ui/toast-config";
import { ModalKeyboardAvoidingView } from "@/components/ui/modal-keyboard-avoider";
import { useModalStatusBar } from "@/hooks/use-modal-status-bar";
import { editModalStyles } from "./shared-styles";

interface EditProfileModalShellProps {
  visible: boolean;
  title: string;
  isSaving: boolean;
  onCancel: () => void;
  onRequestClose: () => void;
  onSave: () => void;
  saveButtonColor?: string;
  bannerName: string;
  idBadgeText?: string | null;
  email: string;
  bannerIcon: React.ReactNode;
  bannerIconBg: string;
  scrollViewRef?: React.RefObject<ScrollView | null>;
  overlays?: React.ReactNode;
  children: React.ReactNode;
}

export const EditProfileModalShell = React.memo(
  ({
    visible,
    title,
    isSaving,
    onCancel,
    onRequestClose,
    onSave,
    saveButtonColor = "#1E222B",
    bannerName,
    idBadgeText,
    email,
    bannerIcon,
    bannerIconBg,
    scrollViewRef,
    overlays,
    children,
  }: EditProfileModalShellProps) => {
    const insets = useSafeAreaInsets();
    useModalStatusBar(visible, "dark-content", "dark-content");

    return (
      <Modal
        visible={visible}
        animationType="slide"
        presentationStyle="fullScreen"
        statusBarTranslucent={true}
        accessibilityViewIsModal={true}
        onRequestClose={onRequestClose}
      >
        <ModalKeyboardAvoidingView style={editModalStyles.modalContainer}>
          <View
            style={[
              editModalStyles.header,
              { paddingTop: Math.max(insets.top, 24) + 8 },
            ]}
          >
            <TouchableOpacity
              onPress={onCancel}
              style={editModalStyles.headerBtn}
              activeOpacity={0.7}
              disabled={isSaving}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Cancel edit"
            >
              <Text style={editModalStyles.headerCancelText}>Cancel</Text>
            </TouchableOpacity>

            <View style={editModalStyles.headerCenter}>
              <Text style={editModalStyles.headerTitle} numberOfLines={1}>
                {title}
              </Text>
            </View>

            <TouchableOpacity
              onPress={onSave}
              style={[
                editModalStyles.headerSaveBtn,
                { backgroundColor: saveButtonColor },
                isSaving && editModalStyles.headerSaveBtnDisabled,
              ]}
              activeOpacity={0.8}
              disabled={isSaving}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Save profile changes"
            >
              {isSaving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={editModalStyles.headerSaveText}>Save</Text>
              )}
            </TouchableOpacity>
          </View>

          <ScrollView
            ref={scrollViewRef}
            style={editModalStyles.scrollView}
            contentContainerStyle={[
              editModalStyles.scrollContent,
              { paddingBottom: Math.max(insets.bottom, 24) + 40 },
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
          >
            <View style={editModalStyles.identityBanner}>
              <View
                style={[
                  editModalStyles.bannerAvatarCircle,
                  { backgroundColor: bannerIconBg },
                ]}
              >
                {bannerIcon}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={editModalStyles.bannerName} numberOfLines={1}>
                  {bannerName}
                </Text>
                <View style={editModalStyles.bannerBadgesRow}>
                  {Boolean(idBadgeText) && (
                    <View style={editModalStyles.badgeId}>
                      <Text style={editModalStyles.badgeIdText}>{idBadgeText}</Text>
                    </View>
                  )}
                  <View style={editModalStyles.badgeEmail}>
                    <Text style={editModalStyles.badgeEmailText} numberOfLines={1}>
                      {email}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {children}
          </ScrollView>
        </ModalKeyboardAvoidingView>

        {overlays}

        <Toast config={toastConfig} topOffset={Math.max(insets.top + 8, 44)} />
      </Modal>
    );
  },
);
