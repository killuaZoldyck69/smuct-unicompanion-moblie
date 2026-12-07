import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Image as ExpoImage } from "expo-image";
import { Feather } from "@expo/vector-icons";
import { Redirect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { isSafeBloodImageUrl } from "@/features/blood/blood-logic";
import type { BloodResponseItem } from "@/features/blood/types";
import { BloodAdmissionCard } from "@/screens/blood/components/blood-admission-card";
import { BloodConfirmModal } from "@/screens/blood/components/blood-confirm-modal";
import { BloodProfileModal } from "@/screens/blood/components/blood-profile-modal";
import { BloodRequestDetailsSkeleton } from "@/screens/blood/components/blood-request-details-skeleton";
import { BloodError } from "@/screens/blood/components/blood-states";
import { BloodStatusBanners } from "@/screens/blood/components/blood-status-banners";
import { HospitalDestinationCard } from "@/screens/blood/components/hospital-destination-card";
import { ProfileRequirementModal } from "@/screens/blood/components/profile-requirement-modal";
import { BLOOD_THEME, fontFamily } from "@/screens/blood/constants";
import { useBloodDetailController } from "@/screens/blood/hooks/use-blood-detail-controller";
import {
  formatBloodGroupSymbol,
  getAuthorRoleAndDept,
} from "@/screens/blood/utils";
import { UgcGuidelinesModal } from "@/screens/forum/components/ugc/ugc-guidelines-modal";
import { UgcReportModal } from "@/screens/forum/components/ugc/ugc-report-modal";
import { formatCardDateTime } from "@/utils/date-formatter";

export default function BloodThreadScreen() {
  const insets = useSafeAreaInsets();
  const [failedImageUrls, setFailedImageUrls] = useState<
    Record<string, boolean>
  >({});

  const {
    currentUser,
    isAuthPending,
    isAuthenticated,
    isOffline,
    post,
    parsedHospital,
    isLoading,
    isError,
    isNotFoundError,
    hasCachedError,
    errorMessage,
    isAdmin,
    canManage,
    canReport,
    hasVolunteered,
    selectedProfile,
    setSelectedProfile,
    confirmModal,
    setConfirmModal,
    isProfileModalVisible,
    setIsProfileModalVisible,
    profileMissing,
    isGuidelinesVisible,
    isReportModalVisible,
    setIsReportModalVisible,
    isResponding,
    isResolving,
    isDeleting,
    isAcceptingGuidelines,
    isSubmittingReport,
    handleGoBack,
    handleCompleteProfile,
    handleVolunteer,
    handleAcceptGuidelines,
    handleCloseGuidelines,
    handleResolvePress,
    handleDeletePress,
    handleSubmitReport,
    handleCall,
    handleCopyPhone,
    handleShare,
    handleRetryFeed,
  } = useBloodDetailController();

  const markImageFailed = useCallback((url: string) => {
    setFailedImageUrls((prev) =>
      prev[url] ? prev : { ...prev, [url]: true },
    );
  }, []);

  const handleCloseProfileModal = useCallback(
    () => setSelectedProfile(null),
    [setSelectedProfile],
  );

  const handleCancelConfirmModal = useCallback(
    () => setConfirmModal((prev) => ({ ...prev, visible: false })),
    [setConfirmModal],
  );

  const handleCloseProfileRequirement = useCallback(
    () => setIsProfileModalVisible(false),
    [setIsProfileModalVisible],
  );

  const handleOpenReportModal = useCallback(
    () => setIsReportModalVisible(true),
    [setIsReportModalVisible],
  );

  const handleCloseReportModal = useCallback(
    () => setIsReportModalVisible(false),
    [setIsReportModalVisible],
  );

  const keyExtractor = useCallback((item: BloodResponseItem) => item.id, []);

  const requesterAvatarUrl =
    post?.author?.image &&
    isSafeBloodImageUrl(post.author.image) &&
    !failedImageUrls[post.author.image]
      ? post.author.image
      : null;

  const isRequesterPhoneMasked = Boolean(post?.contactPhone?.includes("*"));
  const canCallRequester = Boolean(post?.contactPhone && !isRequesterPhoneMasked);

  const listHeaderElement = useMemo(() => {
    if (!post || !parsedHospital) return null;
    return (
      <View style={styles.postHeaderContainer}>
        {Boolean(post.isHiddenByModeration && isAdmin) && (
          <View style={styles.moderationBanner} accessibilityRole="alert">
            <Feather
              name="eye-off"
              size={15}
              color={BLOOD_THEME.amberDarkText}
            />
            <Text style={styles.moderationBannerText}>
              Hidden from public feed by moderation. Only admins and the author
              can manage this request.
            </Text>
          </View>
        )}

        {/* 1. CARD 1: PATIENT ADMISSION & MEDICAL DETAILS */}
        <BloodAdmissionCard post={post} parsedHospital={parsedHospital} />

        {/* 2. CARD 2: DESTINATION & HOSPITAL ROUTE MAP */}
        <HospitalDestinationCard parsedHospital={parsedHospital} />

        {/* 3. CARD 3: REQUESTER & EMERGENCY CONTACT */}
        <View style={styles.requesterCard}>
          <Text style={styles.sectionSmallLabel}>REQUESTED BY</Text>
          <TouchableOpacity
            style={styles.requesterRow}
            onPress={() => setSelectedProfile(post.author || null)}
            activeOpacity={0.8}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Requester: ${post.author?.name || "Campus Member"}. Tap to view profile.`}
          >
            {requesterAvatarUrl ? (
              <ExpoImage
                source={{ uri: requesterAvatarUrl }}
                style={styles.requesterAvatar}
                contentFit="cover"
                cachePolicy="memory-disk"
                transition={150}
                onError={() => markImageFailed(requesterAvatarUrl)}
              />
            ) : (
              <View style={styles.requesterAvatarFallback}>
                <Text style={styles.requesterAvatarText}>
                  {post.author?.name?.charAt(0)?.toUpperCase() || "U"}
                </Text>
              </View>
            )}

            <View style={styles.requesterMeta}>
              <Text style={styles.requesterName} numberOfLines={1}>
                {post.author?.name || "Campus Member"}
              </Text>
              <Text style={styles.requesterSubtitle} numberOfLines={1}>
                {getAuthorRoleAndDept(post.author)}
              </Text>
            </View>

            <View style={styles.requesterTimeBadge}>
              <Feather
                name="clock"
                size={10.5}
                color={BLOOD_THEME.mutedIcon}
                style={styles.timeBadgeIcon}
              />
              <Text style={styles.requesterTimeText}>
                {formatCardDateTime(post.createdAt)}
              </Text>
            </View>
          </TouchableOpacity>

          <View style={styles.cardDivider} />

          <Text style={styles.sectionSmallLabel}>EMERGENCY CONTACT</Text>

          <View style={styles.contactBlock}>
            <View style={styles.contactInfo}>
              <Feather
                name="phone"
                size={14}
                color={
                  canCallRequester
                    ? BLOOD_THEME.emerald
                    : BLOOD_THEME.subtleText
                }
                style={styles.contactIcon}
              />
              <Text style={styles.contactPhoneText} numberOfLines={1}>
                {post.contactPhone || "Unavailable"}
              </Text>
            </View>

            {canCallRequester && (
              <View style={styles.contactActions}>
                <TouchableOpacity
                  style={styles.copyBtn}
                  onPress={() => handleCopyPhone(post.contactPhone)}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Copy phone number"
                >
                  <Feather
                    name="copy"
                    size={13}
                    color={BLOOD_THEME.subtleText}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.callBtn}
                  onPress={() => handleCall(post.contactPhone)}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Call emergency contact"
                >
                  <Feather
                    name="phone-call"
                    size={12}
                    color={BLOOD_THEME.white}
                    style={styles.callIcon}
                  />
                  <Text style={styles.callBtnText}>Call</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {canManage && (
            <View style={styles.authorActionsRow}>
              {!post.isFulfilled && (!post.isHiddenByModeration || isAdmin) && (
                <TouchableOpacity
                  style={styles.actionBtnResolve}
                  onPress={handleResolvePress}
                  disabled={isResolving}
                  activeOpacity={0.85}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Mark request as fulfilled"
                >
                  <Feather
                    name="check-circle"
                    size={14}
                    color={BLOOD_THEME.white}
                    style={styles.resolveIcon}
                  />
                  <Text style={styles.actionBtnTextResolve}>
                    Mark Fulfilled
                  </Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.actionBtnDelete}
                onPress={handleDeletePress}
                disabled={isDeleting}
                activeOpacity={0.85}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Delete blood request"
              >
                <Feather
                  name="trash-2"
                  size={14}
                  color={BLOOD_THEME.crimson}
                  style={styles.deleteIcon}
                />
                <Text style={styles.actionBtnTextDelete}>Delete</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.volunteersHeaderRow}>
          <Text style={styles.volunteersSectionTitle}>
            Volunteers ({post.responses?.length || 0})
          </Text>
        </View>
      </View>
    );
  }, [
    canCallRequester,
    canManage,
    handleCall,
    handleCopyPhone,
    handleDeletePress,
    handleResolvePress,
    isAdmin,
    isDeleting,
    isResolving,
    markImageFailed,
    parsedHospital,
    post,
    requesterAvatarUrl,
    setSelectedProfile,
  ]);

  const renderReply = useCallback(
    ({ item }: { item: BloodResponseItem }) => {
      const isVolunteerSelf = item.responder?.id === currentUser?.id;
      const canContactVolunteer =
        canManage || isVolunteerSelf || Boolean(item.responder?.canContact);
      const isMasked = Boolean(item.responder?.phoneNumber?.includes("*"));
      const volunteerAvatarUrl =
        item.responder?.image &&
        isSafeBloodImageUrl(item.responder.image) &&
        !failedImageUrls[item.responder.image]
          ? item.responder.image
          : null;

      return (
        <View style={styles.volunteerCard}>
          <TouchableOpacity
            style={styles.volunteerMainPress}
            onPress={() => setSelectedProfile(item.responder || null)}
            activeOpacity={0.8}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Volunteer ${item.responder?.name || "Member"}. Tap to view profile.`}
          >
            {volunteerAvatarUrl ? (
              <ExpoImage
                source={{ uri: volunteerAvatarUrl }}
                style={styles.volunteerAvatar}
                contentFit="cover"
                cachePolicy="memory-disk"
                transition={150}
                onError={() => markImageFailed(volunteerAvatarUrl)}
              />
            ) : (
              <View style={styles.volunteerAvatarFallback}>
                <Text style={styles.volunteerAvatarText}>
                  {item.responder?.name?.charAt(0)?.toUpperCase() || "U"}
                </Text>
              </View>
            )}

            <View style={styles.volunteerInfoBlock}>
              <Text style={styles.volunteerName} numberOfLines={1}>
                {item.responder?.name || "Campus Volunteer"}
              </Text>
              <View style={styles.volunteerSubRow}>
                {item.responder?.phoneNumber ? (
                  <Text
                    style={[
                      styles.volunteerPhone,
                      isMasked && styles.volunteerPhoneMasked,
                    ]}
                    numberOfLines={1}
                  >
                    {item.responder.phoneNumber}
                  </Text>
                ) : null}
                {item.responder?.phoneNumber ? (
                  <Text style={styles.volunteerDotSeparator}>•</Text>
                ) : null}
                <Text style={styles.volunteerTime} numberOfLines={1}>
                  {formatCardDateTime(item.createdAt)}
                </Text>
              </View>
            </View>
          </TouchableOpacity>

          {canContactVolunteer && item.responder?.phoneNumber && !isMasked && (
            <TouchableOpacity
              style={styles.volunteerCallBtn}
              onPress={() => handleCall(item.responder?.phoneNumber || undefined)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={`Call ${item.responder?.name || "volunteer"}`}
            >
              <Feather
                name="phone-call"
                size={14}
                color={BLOOD_THEME.emerald}
              />
            </TouchableOpacity>
          )}
        </View>
      );
    },
    [
      canManage,
      currentUser?.id,
      failedImageUrls,
      handleCall,
      markImageFailed,
      setSelectedProfile,
    ],
  );

  if (isAuthPending) {
    return (
      <View style={styles.authLoadingContainer}>
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color={BLOOD_THEME.crimson} />
      </View>
    );
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  if ((isError && !post) || (!isLoading && !post)) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
        <StatusBar style="dark" />
        <View style={styles.header}>
          <TouchableOpacity
            onPress={handleGoBack}
            style={styles.headerIconButton}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Feather
              name="arrow-left"
              size={20}
              color={BLOOD_THEME.deepNavy}
            />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Blood Request</Text>
          <View style={styles.headerSpacer} />
        </View>

        <BloodStatusBanners
          isOffline={isOffline}
          hasCachedError={false}
          errorMessage={errorMessage}
          onRetry={handleRetryFeed}
        />

        <View style={styles.errorContainer}>
          {isNotFoundError ? (
            <View style={styles.notFoundCard}>
              <View style={styles.notFoundIconCircle}>
                <Feather
                  name="alert-circle"
                  size={30}
                  color={BLOOD_THEME.crimsonHighlight}
                />
              </View>
              <Text style={styles.notFoundTitle}>
                Request Unavailable
              </Text>
              <Text style={styles.notFoundDesc}>{errorMessage}</Text>
              <TouchableOpacity
                style={styles.notFoundBackBtn}
                onPress={handleGoBack}
                activeOpacity={0.85}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Go back to blood requests"
              >
                <Text style={styles.notFoundBackBtnText}>Back to Feed</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <BloodError message={errorMessage} onRetry={handleRetryFeed} />
          )}
        </View>
      </SafeAreaView>
    );
  }

  if (isLoading || !post || !parsedHospital) {
    return <BloodRequestDetailsSkeleton />;
  }

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <TouchableOpacity
          onPress={handleGoBack}
          style={styles.headerIconButton}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Feather name="arrow-left" size={20} color={BLOOD_THEME.deepNavy} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Blood Request</Text>
        <View style={styles.headerRightActions}>
          {canReport && (
            <TouchableOpacity
              onPress={handleOpenReportModal}
              style={styles.headerIconButton}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel={`Report blood request for ${post.patientName}`}
            >
              <Feather
                name="flag"
                size={16}
                color={BLOOD_THEME.subtleText}
              />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={handleShare}
            style={styles.headerIconButton}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Share blood request"
          >
            <Feather name="share-2" size={18} color={BLOOD_THEME.deepNavy} />
          </TouchableOpacity>
        </View>
      </View>

      <BloodStatusBanners
        isOffline={isOffline}
        hasCachedError={hasCachedError}
        errorMessage={errorMessage}
        onRetry={handleRetryFeed}
      />

      <FlatList
        data={post.responses || []}
        keyExtractor={keyExtractor}
        ListHeaderComponent={listHeaderElement}
        renderItem={renderReply}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingBottom: !canManage
              ? Math.max(insets.bottom, 16) + 84
              : Math.max(insets.bottom, 16) + 20,
          },
        ]}
        showsVerticalScrollIndicator={false}
        initialNumToRender={8}
        maxToRenderPerBatch={10}
        windowSize={5}
        removeClippedSubviews={Platform.OS === "android"}
        ListEmptyComponent={
          <View style={styles.emptyVolunteersCard}>
            <Feather
              name="users"
              size={24}
              color={BLOOD_THEME.subtleText}
              style={styles.emptyIcon}
            />
            <Text style={styles.emptyVolunteersTitle}>No Volunteers Yet</Text>
            <Text style={styles.emptyVolunteersDesc}>
              Be the first to step forward and support this patient.
            </Text>
          </View>
        }
      />

      {!canManage && (
        <View
          style={[
            styles.footerContainer,
            { paddingBottom: Math.max(insets.bottom, 14) },
          ]}
        >
          <View style={styles.footerInner}>
            {post.isFulfilled ? (
              <View style={styles.fulfilledBanner}>
                <Feather
                  name="check-circle"
                  size={16}
                  color={BLOOD_THEME.emerald}
                  style={styles.footerBannerIcon}
                />
                <Text style={styles.fulfilledBannerText}>
                  This request has been fulfilled.
                </Text>
              </View>
            ) : hasVolunteered ? (
              <View style={styles.volunteeredBadge}>
                <Feather
                  name="check"
                  size={16}
                  color={BLOOD_THEME.emerald}
                  style={styles.footerBannerIcon}
                />
                <Text style={styles.volunteeredText}>
                  You have volunteered to donate
                </Text>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.volunteerBtn}
                onPress={handleVolunteer}
                disabled={isResponding}
                activeOpacity={0.88}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Volunteer to donate blood"
              >
                {isResponding ? (
                  <ActivityIndicator color={BLOOD_THEME.white} size="small" />
                ) : (
                  <>
                    <Feather
                      name="heart"
                      size={16}
                      color={BLOOD_THEME.white}
                      style={styles.footerBannerIcon}
                    />
                    <Text style={styles.volunteerBtnText}>
                      Volunteer to Donate
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Unconditionally mounted modals */}
      <BloodProfileModal
        profile={selectedProfile}
        onClose={handleCloseProfileModal}
        onCall={handleCall}
        onCopyPhone={handleCopyPhone}
      />

      <BloodConfirmModal
        visible={confirmModal.visible}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        confirmColor={confirmModal.confirmColor}
        onConfirm={confirmModal.onConfirm}
        onCancel={handleCancelConfirmModal}
      />

      <ProfileRequirementModal
        visible={isProfileModalVisible}
        missingPhone={profileMissing.missingPhone}
        missingBloodGroup={profileMissing.missingBloodGroup}
        onCompleteProfile={handleCompleteProfile}
        onClose={handleCloseProfileRequirement}
      />

      <UgcGuidelinesModal
        visible={isGuidelinesVisible}
        onClose={handleCloseGuidelines}
        onAccept={handleAcceptGuidelines}
        isSubmitting={isAcceptingGuidelines}
        isOffline={isOffline}
      />

      <UgcReportModal
        visible={isReportModalVisible}
        targetType="BLOOD_POST"
        targetTitle={`${formatBloodGroupSymbol(post.bloodGroup)} — ${post.patientName}`}
        onClose={handleCloseReportModal}
        onSubmit={handleSubmitReport}
        isSubmitting={isSubmittingReport}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  authLoadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: BLOOD_THEME.background,
  },
  container: {
    flex: 1,
    backgroundColor: BLOOD_THEME.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
    backgroundColor: BLOOD_THEME.background,
    maxWidth: BLOOD_THEME.contentMaxWidth,
    width: "100%",
    alignSelf: "center",
  },
  headerIconButton: {
    width: 38,
    height: 38,
    borderRadius: BLOOD_THEME.pillRadius,
    backgroundColor: BLOOD_THEME.white,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: BLOOD_THEME.subtleBorder,
    ...BLOOD_THEME.shadow,
  },
  headerRightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headerSpacer: {
    width: 38,
  },
  headerTitle: {
    fontFamily,
    fontSize: 17,
    fontWeight: "800",
    color: BLOOD_THEME.deepNavy,
  },
  errorContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
    maxWidth: BLOOD_THEME.contentMaxWidth,
    width: "100%",
    alignSelf: "center",
  },
  notFoundCard: {
    backgroundColor: BLOOD_THEME.white,
    borderRadius: BLOOD_THEME.cardRadius,
    padding: 28,
    alignItems: "center",
    borderWidth: 1,
    borderColor: BLOOD_THEME.subtleBorder,
    ...BLOOD_THEME.shadow,
  },
  notFoundIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: BLOOD_THEME.errorTint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  notFoundTitle: {
    fontFamily,
    fontSize: 18,
    fontWeight: "800",
    color: BLOOD_THEME.deepNavy,
    marginBottom: 6,
    textAlign: "center",
  },
  notFoundDesc: {
    fontFamily,
    fontSize: 13,
    color: BLOOD_THEME.subtleText,
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 18,
  },
  notFoundBackBtn: {
    backgroundColor: BLOOD_THEME.deepNavy,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: BLOOD_THEME.pillRadius,
  },
  notFoundBackBtnText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: BLOOD_THEME.white,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    maxWidth: BLOOD_THEME.contentMaxWidth,
    width: "100%",
    alignSelf: "center",
  },
  postHeaderContainer: {
    marginBottom: 8,
  },
  moderationBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: BLOOD_THEME.amberTint,
    borderWidth: 1,
    borderColor: BLOOD_THEME.amberBorder,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  moderationBannerText: {
    flex: 1,
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: BLOOD_THEME.amberDarkText,
    lineHeight: 17,
  },
  requesterCard: {
    backgroundColor: BLOOD_THEME.white,
    borderRadius: 24,
    padding: 16,
    marginTop: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: BLOOD_THEME.borderCard,
    shadowColor: BLOOD_THEME.ink,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.04,
    shadowRadius: 18,
    elevation: 2,
  },
  sectionSmallLabel: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: BLOOD_THEME.mutedIcon,
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 10,
  },
  requesterTimeBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-end",
    backgroundColor: BLOOD_THEME.surfaceSubtle,
    paddingHorizontal: 7.5,
    paddingVertical: 3.5,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: BLOOD_THEME.borderInput,
    marginBottom: 2,
  },
  timeBadgeIcon: {
    marginRight: 3.5,
  },
  requesterTimeText: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "600",
    color: BLOOD_THEME.subtleText,
  },
  contactBlock: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: BLOOD_THEME.surfaceSubtle,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BLOOD_THEME.subtleBorder,
  },
  contactInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 8,
  },
  contactIcon: {
    marginRight: 6,
  },
  contactPhoneText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: BLOOD_THEME.deepNavy,
  },
  contactActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  copyBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: BLOOD_THEME.white,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: BLOOD_THEME.borderCard,
  },
  callBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BLOOD_THEME.emerald,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
  },
  callIcon: {
    marginRight: 4,
  },
  callBtnText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: BLOOD_THEME.white,
  },
  cardDivider: {
    height: 1,
    backgroundColor: BLOOD_THEME.subtleBorder,
    marginVertical: 14,
  },
  requesterRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 2,
  },
  requesterAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: BLOOD_THEME.surfaceMuted,
    marginRight: 10,
  },
  requesterAvatarFallback: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: BLOOD_THEME.surfaceMuted,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  requesterAvatarText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: BLOOD_THEME.textSecondary,
  },
  requesterMeta: {
    flex: 1,
    marginRight: 6,
  },
  requesterName: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: BLOOD_THEME.neutralText,
  },
  requesterSubtitle: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "500",
    color: BLOOD_THEME.subtleText,
    marginTop: 1,
  },
  authorActionsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 14,
    borderTopWidth: 1,
    borderTopColor: BLOOD_THEME.subtleBorder,
    paddingTop: 12,
  },
  actionBtnResolve: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BLOOD_THEME.emerald,
    paddingVertical: 10,
    minHeight: 44,
    borderRadius: 10,
  },
  resolveIcon: {
    marginRight: 6,
  },
  actionBtnTextResolve: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: BLOOD_THEME.white,
  },
  actionBtnDelete: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BLOOD_THEME.roseBg,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BLOOD_THEME.roseAlpha14,
  },
  deleteIcon: {
    marginRight: 5,
  },
  actionBtnTextDelete: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: BLOOD_THEME.crimson,
  },
  volunteersHeaderRow: {
    marginTop: 4,
    marginBottom: 10,
  },
  volunteersSectionTitle: {
    fontFamily,
    fontSize: 15,
    fontWeight: "800",
    color: BLOOD_THEME.deepNavy,
  },
  volunteerCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BLOOD_THEME.white,
    borderRadius: 16,
    padding: 13,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: BLOOD_THEME.subtleBorder,
    ...BLOOD_THEME.shadow,
  },
  volunteerMainPress: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  volunteerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: BLOOD_THEME.surfaceMuted,
    marginRight: 10,
  },
  volunteerAvatarFallback: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: BLOOD_THEME.surfaceMuted,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  volunteerAvatarText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: BLOOD_THEME.textSecondary,
  },
  volunteerInfoBlock: {
    flex: 1,
    marginRight: 8,
  },
  volunteerName: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: BLOOD_THEME.neutralText,
    marginBottom: 2,
  },
  volunteerSubRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "nowrap",
  },
  volunteerPhone: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "500",
    color: BLOOD_THEME.subtleText,
  },
  volunteerPhoneMasked: {
    color: BLOOD_THEME.subtleText,
  },
  volunteerDotSeparator: {
    fontSize: 10,
    color: BLOOD_THEME.mutedIcon,
    marginHorizontal: 5,
  },
  volunteerTime: {
    fontFamily,
    fontSize: 11,
    fontWeight: "500",
    color: BLOOD_THEME.mutedIcon,
    flexShrink: 1,
  },
  volunteerCallBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: BLOOD_THEME.emeraldTint,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 4,
  },
  emptyVolunteersCard: {
    backgroundColor: BLOOD_THEME.white,
    borderRadius: 18,
    padding: 22,
    alignItems: "center",
    borderWidth: 1,
    borderColor: BLOOD_THEME.subtleBorder,
    ...BLOOD_THEME.shadow,
  },
  emptyIcon: {
    marginBottom: 6,
  },
  emptyVolunteersTitle: {
    fontFamily,
    fontSize: 14,
    fontWeight: "800",
    color: BLOOD_THEME.deepNavy,
    marginBottom: 2,
  },
  emptyVolunteersDesc: {
    fontFamily,
    fontSize: 12,
    fontWeight: "500",
    color: BLOOD_THEME.subtleText,
    textAlign: "center",
  },
  footerContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 10,
    backgroundColor: BLOOD_THEME.white,
    borderTopWidth: 1,
    borderTopColor: BLOOD_THEME.subtleBorder,
  },
  footerInner: {
    maxWidth: BLOOD_THEME.contentMaxWidth,
    width: "100%",
    alignSelf: "center",
  },
  footerBannerIcon: {
    marginRight: 8,
  },
  fulfilledBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BLOOD_THEME.emeraldTint,
    paddingVertical: 12,
    borderRadius: BLOOD_THEME.pillRadius,
  },
  fulfilledBannerText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: BLOOD_THEME.emerald,
  },
  volunteeredBadge: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BLOOD_THEME.emeraldTint,
    paddingVertical: 12,
    borderRadius: BLOOD_THEME.pillRadius,
  },
  volunteeredText: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: BLOOD_THEME.emerald,
  },
  volunteerBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BLOOD_THEME.crimson,
    height: 48,
    borderRadius: BLOOD_THEME.pillRadius,
    ...BLOOD_THEME.shadow,
  },
  volunteerBtnText: {
    fontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: BLOOD_THEME.white,
  },
});
