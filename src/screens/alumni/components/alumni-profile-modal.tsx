import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  Platform,
} from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { toastConfig } from "@/components/ui/toast-config";
import {
  formatAlumniBatchDisplay,
  isSafeAlumniImageUrl,
} from "@/features/alumni/alumni-logic";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { BENTO } from "../constants";
import { AlumniItem } from "../types";
import {
  getDeptTheme,
  getInitials,
  openSafeLink,
  shareAlumniProfile,
  copyToClipboard,
} from "../utils";
import { AlumniProfileCards } from "./alumni-profile-cards";
import { alumniProfileModalStyles as styles } from "./alumni-profile-modal-styles";

interface AlumniProfileModalProps {
  alumni: AlumniItem | null;
  onClose: () => void;
  isAdmin?: boolean;
  onEdit?: (item: AlumniItem) => void;
  onDelete?: (item: AlumniItem) => void;
}

export const AlumniProfileModal: React.FC<AlumniProfileModalProps> = React.memo(
  ({ alumni, onClose, isAdmin = false, onEdit, onDelete }) => {
    const insets = useSafeAreaInsets();
    const isOpen = Boolean(alumni);
    const syncedVisible = useStatusBarSyncedModalVisible(isOpen);
    useModalStatusBar(isOpen, "light-content", "dark-content");

    const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);

    if (!alumni) return null;

    const deptTheme = getDeptTheme(alumni.department);
    const imageUrl = alumni.image || null;
    const hasImage =
      isSafeAlumniImageUrl(imageUrl) && failedImageUrl !== imageUrl;
    const linkedIn = alumni.linkedInUrl;

    const role = alumni.currentPosition || "Graduate";
    const company = alumni.currentCompany;
    const batch = alumni.batch?.trim() || "";
    const year = alumni.graduationYear;

    const academicParts: string[] = [];
    if (batch) {
      academicParts.push(formatAlumniBatchDisplay(batch, null));
    }
    if (year) {
      academicParts.push(`Class of ${year}`);
    }
    if (alumni.department) academicParts.push(deptTheme.badge);
    const academicSummary =
      academicParts.length > 0 ? academicParts.join(" · ") : "SMUCT Graduate";

    const batchYearText =
      [
        batch ? formatAlumniBatchDisplay(batch, null) : null,
        year ? `Class of ${year}` : null,
      ]
        .filter(Boolean)
        .join(", ") || "Graduate";

    const handleCopyDetails = () => {
      const parts: string[] = [
        alumni.name,
        `${role}${company ? " at " + company : ""}`,
        academicSummary,
      ];
      if (alumni.studentId) parts.push(`Student ID: ${alumni.studentId}`);
      if (alumni.email) parts.push(`Email: ${alumni.email}`);
      if (alumni.phone) parts.push(`Phone: ${alumni.phone}`);
      if (linkedIn) parts.push(`LinkedIn: ${linkedIn}`);
      if (alumni.personalWebsiteUrl) {
        parts.push(`Website: ${alumni.personalWebsiteUrl}`);
      }

      copyToClipboard(parts.join("\n"), "Alumni credentials");
    };

    return (
      <Modal
        visible={syncedVisible}
        animationType="slide"
        onRequestClose={onClose}
        transparent={true}
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        accessibilityViewIsModal={true}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={onClose}
            accessible={false}
          />

          <View
            style={[
              styles.sheetContainer,
              {
                paddingBottom: Platform.select({
                  ios: Math.max(insets.bottom, 16),
                  android: Math.max(insets.bottom, 14),
                  default: 14,
                }),
              },
            ]}
          >
            <View style={styles.topBar}>
              <View style={styles.dragHandle} />

              {isAdmin && (
                <View style={styles.adminTopActions}>
                  {onEdit && (
                    <TouchableOpacity
                      onPress={() => onEdit(alumni)}
                      style={styles.adminActionIconBtn}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel="Edit alumni profile"
                      activeOpacity={0.7}
                    >
                      <Feather name="edit-2" size={14} color={BENTO.navy} />
                    </TouchableOpacity>
                  )}

                  {onDelete && (
                    <TouchableOpacity
                      onPress={() => onDelete(alumni)}
                      style={[
                        styles.adminActionIconBtn,
                        styles.adminDeleteIconBtn,
                      ]}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel="Delete alumni"
                      activeOpacity={0.7}
                    >
                      <Feather name="trash-2" size={14} color={BENTO.rose} />
                    </TouchableOpacity>
                  )}
                </View>
              )}

              <TouchableOpacity
                onPress={onClose}
                style={styles.closeBtn}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Close profile sheet"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                activeOpacity={0.7}
              >
                <Feather name="x" size={16} color={BENTO.navy} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.heroSection}>
                <View style={styles.avatarWrap}>
                  {hasImage ? (
                    <Image
                      source={{ uri: imageUrl! }}
                      style={styles.avatarImg}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                      transition={150}
                      onError={() => setFailedImageUrl(imageUrl)}
                    />
                  ) : (
                    <View
                      style={[
                        styles.avatarFallback,
                        {
                          backgroundColor: deptTheme.bg,
                          borderColor: deptTheme.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.avatarInitial,
                          { color: deptTheme.text },
                        ]}
                      >
                        {getInitials(alumni.name)}
                      </Text>
                    </View>
                  )}

                  <View
                    style={[
                      styles.avatarBadgePill,
                      { backgroundColor: deptTheme.bg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.avatarBadgeText,
                        { color: deptTheme.text },
                      ]}
                    >
                      {deptTheme.badge}
                    </Text>
                  </View>
                </View>

                <Text style={styles.heroName}>{alumni.name}</Text>

                <Text style={styles.heroSubtitle}>
                  {role}
                  {company ? ` at ${company}` : ""}
                </Text>

                <View style={styles.academicPill}>
                  <Feather
                    name="award"
                    size={12}
                    color={deptTheme.text}
                    style={styles.pillAwardIcon}
                  />
                  <Text style={styles.academicPillText}>{academicSummary}</Text>
                </View>
              </View>

              <View style={styles.actionRow}>
                {Boolean(linkedIn) ? (
                  <TouchableOpacity
                    style={styles.actionLinkedInBtn}
                    onPress={() => openSafeLink(linkedIn)}
                    activeOpacity={0.8}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={`Connect with ${alumni.name} on LinkedIn`}
                  >
                    <View style={styles.inBadge}>
                      <Text style={styles.inBadgeText}>in</Text>
                    </View>
                    <Text
                      style={styles.actionLinkedInText}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.85}
                    >
                      Connect on LinkedIn
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={styles.actionPrimaryBtn}
                    onPress={handleCopyDetails}
                    activeOpacity={0.8}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Copy alumni credentials"
                  >
                    <Feather
                      name="copy"
                      size={15}
                      color={BENTO.white}
                      style={styles.primaryBtnIcon}
                    />
                    <Text
                      style={styles.actionPrimaryText}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.85}
                    >
                      Copy Profile
                    </Text>
                  </TouchableOpacity>
                )}

                {Boolean(alumni.phone) && (
                  <TouchableOpacity
                    style={styles.iconActionBtn}
                    onPress={() => openSafeLink(`tel:${alumni.phone}`)}
                    activeOpacity={0.7}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={`Call ${alumni.name}`}
                  >
                    <Feather name="phone" size={16} color={BENTO.emerald} />
                  </TouchableOpacity>
                )}

                {Boolean(alumni.email) && (
                  <TouchableOpacity
                    style={styles.iconActionBtn}
                    onPress={() => openSafeLink(`mailto:${alumni.email}`)}
                    activeOpacity={0.7}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={`Email ${alumni.name}`}
                  >
                    <Feather name="mail" size={16} color={BENTO.blueText} />
                  </TouchableOpacity>
                )}

                {Boolean(linkedIn) && (
                  <TouchableOpacity
                    style={styles.iconActionBtn}
                    onPress={handleCopyDetails}
                    activeOpacity={0.7}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Copy alumni credentials"
                  >
                    <Feather name="copy" size={16} color={BENTO.navy} />
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={styles.iconActionBtn}
                  onPress={() => shareAlumniProfile(alumni)}
                  activeOpacity={0.7}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Share alumni profile"
                >
                  <Feather name="share-2" size={16} color={BENTO.navy} />
                </TouchableOpacity>
              </View>

              <AlumniProfileCards
                alumni={alumni}
                batchYearText={batchYearText}
                role={role}
              />

              <View style={styles.scrollBottomSpacer} />
            </ScrollView>
          </View>
        </View>
        {syncedVisible ? (
          <Toast
            config={toastConfig}
            topOffset={Math.max(insets.top + 12, 44)}
          />
        ) : null}
      </Modal>
    );
  },
);
