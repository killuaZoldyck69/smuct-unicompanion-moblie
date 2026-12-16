import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  MAX_ANNOUNCEMENT_ATTACHMENTS,
  MAX_ANNOUNCEMENT_PLAIN_LENGTH,
  MAX_COMMENT_LENGTH,
  classifyStreamError,
  dedupeAnnouncementsById,
  extractPlainTextFromHtml,
  isStreamEntryEdited,
  normalizeSafeStreamUrl,
  resolveCommentPermissions,
  resolveStreamPermissions,
  sanitizeAnnouncementHtml,
  stripHtmlToPlainPreview,
} from "../src/screens/hub-detail/components/stream/stream-logic.ts";

function readMobileFile(relPath) {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), "utf8");
}

function existsMobileFile(relPath) {
  return fs.existsSync(path.resolve(process.cwd(), relPath));
}

test("Stream domain: normalizeSafeStreamUrl accepts http(s)/bare domains and rejects dangerous schemes", () => {
  assert.equal(
    normalizeSafeStreamUrl("https://drive.google.com/file/d/abc/view"),
    "https://drive.google.com/file/d/abc/view",
  );
  assert.equal(
    normalizeSafeStreamUrl("drive.google.com/drive/folders/123"),
    "https://drive.google.com/drive/folders/123",
  );
  assert.equal(normalizeSafeStreamUrl("javascript:alert(1)"), null);
  assert.equal(normalizeSafeStreamUrl("data:text/html,<script>1</script>"), null);
  assert.equal(normalizeSafeStreamUrl("file:///etc/passwd"), null);
  assert.equal(normalizeSafeStreamUrl("mailto:user@smuct.ac.bd"), null);
  assert.equal(normalizeSafeStreamUrl("   "), null);
  assert.equal(normalizeSafeStreamUrl("localhost"), null);
  assert.equal(normalizeSafeStreamUrl("http://127.0.0.1:8080/test"), null);
  assert.equal(normalizeSafeStreamUrl("http://192.168.1.50/file"), null);
  assert.equal(normalizeSafeStreamUrl("https://10.0.0.1/admin"), null);

  assert.deepEqual(
    dedupeAnnouncementsById([
      { id: "a1", content: "first" },
      { id: "a2", content: "second" },
      { id: "a1", content: "duplicate" },
    ]),
    [
      { id: "a1", content: "first" },
      { id: "a2", content: "second" },
    ],
  );
});

test("Stream domain: stripHtmlToPlainPreview removes markup safely and truncates cleanly", () => {
  const html =
    '<p><strong>Exam&nbsp;Schedule:</strong> Class&amp;Lab <script>evil()</script>starts at 10:00 AM.</p>';
  assert.equal(
    stripHtmlToPlainPreview(html, 120),
    "Exam Schedule: Class&Lab starts at 10:00 AM.",
  );

  const longHtml = `<p>${"word ".repeat(40)}</p>`;
  const clipped = stripHtmlToPlainPreview(longHtml, 30);
  assert.ok(clipped.endsWith("..."));
  assert.ok(clipped.length <= 33);
});

test("Stream domain: resolveStreamPermissions & resolveCommentPermissions lock archived hubs and Admin", () => {
  // Active TEACHER
  const teacherActive = resolveStreamPermissions({
    myRole: "TEACHER",
    isTeacher: true,
    isCR: false,
    isAdmin: false,
    isArchived: false,
    currentUserId: "u-teacher",
    creatorId: "u-other-cr",
  });
  assert.equal(teacherActive.isReadOnly, false);
  assert.equal(teacherActive.canPostAnnouncement, true);
  assert.equal(teacherActive.canEditAnnouncement, true);
  assert.equal(teacherActive.canDeleteAnnouncement, true);
  assert.equal(teacherActive.canAddComment, true);
  assert.equal(teacherActive.canReplyToComment, true);

  // Active CR on own vs another post
  const crOwn = resolveStreamPermissions({
    myRole: "CR",
    isCR: true,
    currentUserId: "u-cr",
    creatorId: "u-cr",
  });
  assert.equal(crOwn.canEditAnnouncement, true);
  assert.equal(crOwn.canDeleteAnnouncement, true);

  const crOther = resolveStreamPermissions({
    myRole: "CR",
    isCR: true,
    currentUserId: "u-cr",
    creatorId: "u-teacher",
  });
  assert.equal(crOther.canEditAnnouncement, false);
  assert.equal(crOther.canDeleteAnnouncement, false);
  assert.equal(crOther.canReplyToComment, true);

  // Demoted student even if former creator
  const studentCreator = resolveStreamPermissions({
    myRole: "STUDENT",
    currentUserId: "u-demoted",
    creatorId: "u-demoted",
  });
  assert.equal(studentCreator.canPostAnnouncement, false);
  assert.equal(studentCreator.canEditAnnouncement, false);
  assert.equal(studentCreator.canDeleteAnnouncement, false);
  assert.equal(studentCreator.canAddComment, true);
  assert.equal(studentCreator.canReplyToComment, false);

  // Archived hub locks every Stream write for Teacher & Student alike
  const archivedTeacher = resolveStreamPermissions({
    myRole: "TEACHER",
    isTeacher: true,
    isArchived: true,
    currentUserId: "u-teacher",
    creatorId: "u-teacher",
  });
  assert.equal(archivedTeacher.isReadOnly, true);
  assert.equal(archivedTeacher.canPostAnnouncement, false);
  assert.equal(archivedTeacher.canEditAnnouncement, false);
  assert.equal(archivedTeacher.canDeleteAnnouncement, false);
  assert.equal(archivedTeacher.canAddComment, false);
  assert.equal(archivedTeacher.canReplyToComment, false);

  // Admin audit mode is strictly read-only
  const adminAudit = resolveStreamPermissions({
    myRole: "ADMIN",
    isAdmin: true,
    isArchived: false,
    currentUserId: "u-admin",
  });
  assert.equal(adminAudit.isReadOnly, true);
  assert.equal(adminAudit.canAddComment, false);

  // Comment moderation: Teacher deletes any comment, CR deletes only own
  assert.deepEqual(
    resolveCommentPermissions({
      isReadOnly: false,
      effectiveIsTeacher: true,
      canReplyToComment: true,
      currentUserId: "u-teacher",
      commentAuthorId: "u-student",
    }),
    { canReply: true, canEdit: false, canDelete: true },
  );
  assert.deepEqual(
    resolveCommentPermissions({
      isReadOnly: false,
      effectiveIsTeacher: false,
      canReplyToComment: true,
      currentUserId: "u-cr",
      commentAuthorId: "u-student",
    }),
    { canReply: true, canEdit: false, canDelete: false },
  );
  assert.deepEqual(
    resolveCommentPermissions({
      isReadOnly: true,
      effectiveIsTeacher: true,
      canReplyToComment: false,
      currentUserId: "u-teacher",
      commentAuthorId: "u-teacher",
    }),
    { canReply: false, canEdit: false, canDelete: false },
  );
});

test("Stream domain: classifyStreamError classifies offline, 403, 404, and server errors", () => {
  assert.equal(classifyStreamError(new Error("boom"), true).title, "You are offline");
  assert.equal(
    classifyStreamError({ response: { status: 403 } }, false).title,
    "Access Restricted",
  );
  assert.equal(
    classifyStreamError({ response: { status: 404 } }, false).title,
    "Course Hub Not Found",
  );
  assert.equal(MAX_ANNOUNCEMENT_PLAIN_LENGTH, 2000);
  assert.equal(MAX_COMMENT_LENGTH, 500);
  assert.equal(MAX_ANNOUNCEMENT_ATTACHMENTS, 5);

  const sanitizedHtml = sanitizeAnnouncementHtml(
    '<p style="text-align: center; color: red" onclick="bad()"><strong>Update</strong></p><script>alert(1)</script>',
  );
  assert.equal(
    sanitizedHtml,
    '<p style="text-align: center"><strong>Update</strong></p>',
  );

  const multilinePlain = extractPlainTextFromHtml(
    "<p>Line 1</p><p>It&#39;s &amp; ready<br/>Line 2</p>",
    { preserveLineBreaks: true },
  );
  assert.equal(multilinePlain, "Line 1\nIt's & ready\nLine 2");

  assert.equal(
    isStreamEntryEdited("2026-10-01T10:00:00.000Z", "2026-10-01T10:00:01.000Z"),
    false,
  );
  assert.equal(
    isStreamEntryEdited("2026-10-01T10:00:00.000Z", "2026-10-01T10:00:05.000Z"),
    true,
  );
  assert.equal(isStreamEntryEdited("2026-10-01T10:00:00.000Z", null), false);
});

test("Stream Mobile contract: dead discussion files deleted, timeouts/auth/error/offline/pagination/cleanliness guards active", () => {
  // Dead files removed
  assert.equal(
    existsMobileFile("src/screens/hub-detail/components/announcement-comments-modal.tsx"),
    false,
  );
  assert.equal(
    existsMobileFile("src/screens/hub-detail/components/discussion-card.tsx"),
    false,
  );
  assert.equal(
    existsMobileFile("src/screens/hub-detail/components/discussion-replies-modal.tsx"),
    false,
  );
  assert.equal(
    existsMobileFile("src/screens/hub-detail/components/ask-question-modal.tsx"),
    false,
  );

  const serviceSrc = readMobileFile("src/services/hub-service.ts");
  const hooksSrc = readMobileFile("src/features/hubs/useHubs.ts");
  const hubDetailSrc = readMobileFile("src/screens/hub-detail/index.tsx");
  const streamTabSrc = readMobileFile("src/screens/hub-detail/tabs/StreamTab.tsx");
  const streamActionsSrc = readMobileFile(
    "src/screens/hub-detail/components/stream/useStreamActions.ts",
  );
  const streamAvatarSrc = readMobileFile(
    "src/screens/hub-detail/components/stream/StreamAvatar.tsx",
  );
  const composerHookSrc = readMobileFile(
    "src/screens/hub-detail/components/stream/useAnnouncementComposer.ts",
  );
  const attachmentsCardSrc = readMobileFile(
    "src/screens/hub-detail/components/stream/AnnouncementAttachmentsCard.tsx",
  );
  const actionModalsSrc = readMobileFile(
    "src/screens/hub-detail/components/stream/AnnouncementActionModals.tsx",
  );
  const cardStylesSrc = readMobileFile(
    "src/screens/hub-detail/components/stream/announcement-card.styles.ts",
  );
  const cardSrc = readMobileFile("src/screens/hub-detail/components/announcement-card.tsx");
  const composerSrc = readMobileFile("src/screens/hub-detail/components/create-announcement-modal.tsx");
  const deleteModalSrc = readMobileFile("src/screens/hub-detail/components/delete-announcement-modal.tsx");
  const fileActionsSrc = readMobileFile("src/screens/hub-detail/components/materials/file-actions.ts");

  // Discussion dead code removed from service & hooks
  assert.equal(serviceSrc.includes("getDiscussions"), false);
  assert.equal(hooksSrc.includes("useDiscussions"), false);

  // Service paginated endpoint timeouts & abort signal + HUB_SCHEDULE_TIMEOUT_MS preserved
  assert.match(serviceSrc, /const HUB_SCHEDULE_TIMEOUT_MS = 45_000/);
  assert.match(
    serviceSrc,
    /getAnnouncementsPaginated[\s\S]*?timeout: HUB_API_TIMEOUT_MS,\s*signal/,
  );
  assert.match(
    hooksSrc,
    /useAnnouncementsInfinite[\s\S]*?enabled:\s*isAuthenticated && isValidHubUuid\(hubId\)[\s\S]*?retry:\s*shouldRetryHubQuery[\s\S]*?refetchOnReconnect:\s*true/,
  );

  // StreamTab + useStreamActions pagination & resilience
  assert.match(hubDetailSrc, /<StreamTab[\s\S]*?isArchived=\{isArchived\}[\s\S]*?isAdmin=\{isAdmin\}/);
  assert.match(streamActionsSrc, /useAnnouncementsInfinite/);
  assert.match(streamActionsSrc, /useGoogleDrive\(\{\s*enabled:\s*canPost\s*\}\)/);
  assert.match(streamActionsSrc, /dedupeAnnouncementsById/);
  assert.match(streamActionsSrc, /schedulePostModalToast/);
  assert.match(streamActionsSrc, /isFetchNextPageError/);
  assert.match(streamActionsSrc, /fetchNextPage/);
  assert.match(streamActionsSrc, /useNetworkStatus/);
  assert.match(streamActionsSrc, /extractApiErrorMessage/);
  assert.match(streamActionsSrc, /const \{ mutateAsync: createAnnouncementAsync/);
  assert.match(streamTabSrc, /useStreamActions/);
  assert.match(streamTabSrc, /streamErrorInfo/);
  assert.match(streamTabSrc, /refreshErrorBanner/);
  assert.match(streamTabSrc, /onEndReached/);
  assert.match(streamTabSrc, /ListFooterComponent/);
  assert.match(streamTabSrc, /isFetchNextPageError/);
  assert.match(streamTabSrc, /keyboardShouldPersistTaps="handled"/);
  assert.match(streamTabSrc, /removeClippedSubviews/);
  assert.equal(/(#[0-9a-fA-F]{3,8}|rgba?\()/.test(streamTabSrc), false);

  // Card, StreamAvatar, composer, attachments, modals hardening
  assert.equal(cardSrc.includes("Alert.alert"), false);
  assert.equal(cardSrc.includes("onCommentPress"), false);
  assert.match(cardSrc, /StreamAvatar/);
  assert.match(cardSrc, /useWindowDimensions/);
  assert.match(cardSrc, /isStreamEntryEdited/);
  assert.match(cardSrc, /userTextCol/);
  assert.match(cardSrc, /clearTimeout\(focusTimerRef\.current\)/);
  assert.match(cardSrc, /resolveStreamPermissions/);
  assert.match(cardSrc, /resolveCommentPermissions/);

  assert.match(streamAvatarSrc, /from "expo-image"/);
  assert.match(streamAvatarSrc, /cachePolicy="memory-disk"/);

  assert.match(composerHookSrc, /useGoogleDrive\(\{\s*enabled:\s*isVisible\s*\}\)/);
  assert.match(composerHookSrc, /unsavedDriveIdsRef/);
  assert.match(composerHookSrc, /extractPlainTextFromHtml/);
  assert.match(attachmentsCardSrc, /key=\{file\.id\}/);
  assert.match(attachmentsCardSrc, /disabled=\{isUploadingFiles \|\| isPending\}/);

  assert.match(composerSrc, /normalizeSafeStreamUrl/);
  assert.match(composerSrc, /from "expo-status-bar"/);
  assert.match(composerSrc, /useStatusBarSyncedModalVisible/);
  assert.match(composerSrc, /statusBarTranslucent/);
  assert.match(composerSrc, /navigationBarTranslucent=\{true\}/);
  assert.match(composerSrc, /disabled=\{isPending \|\| composer\.isUploadingFiles\}/);

  assert.match(deleteModalSrc, /stripHtmlToPlainPreview/);
  assert.match(deleteModalSrc, /from "expo-status-bar"/);
  assert.match(deleteModalSrc, /useStatusBarSyncedModalVisible/);
  assert.match(deleteModalSrc, /<Toast config=\{toastConfig\}/);
  assert.match(deleteModalSrc, /colors\.semantic\.rose\.deep/);
  assert.match(deleteModalSrc, /navigationBarTranslucent=\{true\}/);

  assert.match(actionModalsSrc, /useStatusBarSyncedModalVisible/);
  assert.match(actionModalsSrc, /<Toast config=\{toastConfig\}/);
  assert.match(actionModalsSrc, /accessibilityViewIsModal=\{true\}/);

  assert.match(cardStylesSrc, /roleBadgeCr:\s*\{[\s\S]*?colors\.semantic\.amber\.soft/);
  assert.match(cardStylesSrc, /confirmDeleteBtn:\s*\{[\s\S]*?colors\.semantic\.rose\.deep/);

  assert.match(fileActionsSrc, /if \(!\/\^https\?:\\\/\\\/\/i\.test\(trimmed\)\)/);
});
