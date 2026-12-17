import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  MAX_BULK_GRADE_ENTRIES,
  MAX_CLASSWORK_ATTACHMENTS,
  MAX_CLASSWORK_LINKS,
  MAX_CLASSWORK_TOTAL_MARKS,
  MAX_SUBMISSION_ATTACHMENTS,
  MAX_SUBMISSION_LINKS,
  canManageAssessmentItem,
  classifyClassworkError,
  normalizeSafeClassworkUrl,
  parseValidGradeMarks,
  parseValidTotalMarks,
  resolveClassworkPermissions,
  sanitizeMarksInput,
} from "../src/screens/hub-detail/components/classwork/classwork-logic.ts";

test("normalizeSafeClassworkUrl accepts http(s) and bare dotted domains, rejects unsafe schemes", () => {
  assert.equal(
    normalizeSafeClassworkUrl("https://drive.google.com/file/d/abc/view"),
    "https://drive.google.com/file/d/abc/view",
  );
  assert.equal(
    normalizeSafeClassworkUrl("github.com/smuct/repo"),
    "https://github.com/smuct/repo",
  );
  assert.equal(normalizeSafeClassworkUrl("javascript:alert(1)"), null);
  assert.equal(normalizeSafeClassworkUrl("data:text/html,hi"), null);
  assert.equal(normalizeSafeClassworkUrl("file:///etc/passwd"), null);
  assert.equal(normalizeSafeClassworkUrl("mailto:test@example.com"), null);
  assert.equal(normalizeSafeClassworkUrl("localhost"), null);
  assert.equal(normalizeSafeClassworkUrl("https://localhost/test"), null);
  assert.equal(normalizeSafeClassworkUrl("http://127.0.0.1:3000/test"), null);
  assert.equal(normalizeSafeClassworkUrl("http://10.0.0.1/internal"), null);
  assert.equal(normalizeSafeClassworkUrl("http://192.168.1.1/router"), null);
  assert.equal(normalizeSafeClassworkUrl("http://169.254.169.254/meta"), null);
  assert.equal(normalizeSafeClassworkUrl("http://[::1]/loopback"), null);
  assert.equal(normalizeSafeClassworkUrl("https://printer.local/doc.pdf"), null);
  assert.equal(normalizeSafeClassworkUrl("https://example.com/with space"), null);
});

test("marks sanitization and validation reject invalid formats and out-of-range marks", () => {
  assert.equal(sanitizeMarksInput("12.5.3abc"), "12.53");
  assert.equal(sanitizeMarksInput("007"), "007");

  assert.equal(parseValidTotalMarks("100"), 100);
  assert.equal(parseValidTotalMarks("0"), null);
  assert.equal(parseValidTotalMarks("-5"), null);
  assert.equal(parseValidTotalMarks(""), null);
  assert.equal(parseValidTotalMarks(String(MAX_CLASSWORK_TOTAL_MARKS + 1)), null);

  assert.equal(parseValidGradeMarks("0", 50), 0);
  assert.equal(parseValidGradeMarks("49.5", 50), 49.5);
  assert.equal(parseValidGradeMarks("51", 50), null);
  assert.equal(parseValidGradeMarks("-1", 50), null);
  assert.equal(parseValidGradeMarks("1.2.3", 50), null);
});

test("resolveClassworkPermissions and canManageAssessmentItem enforce Option A, Admin read-only, and Archived lock", () => {
  const teacher = resolveClassworkPermissions({ myRole: "TEACHER" });
  assert.deepEqual(teacher, {
    isReadOnly: false,
    effectiveIsTeacher: true,
    effectiveIsCR: false,
    isAdmin: false,
    canCreateAssessment: true,
    canGrade: true,
    canViewAllSubmissions: true,
    canSubmit: false,
  });

  const cr = resolveClassworkPermissions({ myRole: "CR" });
  assert.deepEqual(cr, {
    isReadOnly: false,
    effectiveIsTeacher: false,
    effectiveIsCR: true,
    isAdmin: false,
    canCreateAssessment: true,
    canGrade: false,
    canViewAllSubmissions: false,
    canSubmit: true,
  });

  const student = resolveClassworkPermissions({ myRole: "STUDENT" });
  assert.equal(student.canCreateAssessment, false);
  assert.equal(student.canSubmit, true);

  const admin = resolveClassworkPermissions({ isAdmin: true, myRole: "ADMIN" });
  assert.equal(admin.isReadOnly, true);
  assert.equal(admin.canViewAllSubmissions, true);
  assert.equal(admin.canGrade, false);
  assert.equal(admin.canCreateAssessment, false);
  assert.equal(admin.canSubmit, false);

  const archivedTeacher = resolveClassworkPermissions({
    myRole: "TEACHER",
    isArchived: true,
  });
  assert.equal(archivedTeacher.isReadOnly, true);
  assert.equal(archivedTeacher.canCreateAssessment, false);
  assert.equal(archivedTeacher.canGrade, false);
  assert.equal(archivedTeacher.canViewAllSubmissions, true);
  assert.equal(archivedTeacher.canSubmit, false);

  // Option A ownership
  assert.equal(
    canManageAssessmentItem({
      isReadOnly: false,
      effectiveIsTeacher: true,
      effectiveIsCR: false,
      currentUserId: "t1",
      creatorId: "cr1",
    }),
    true,
  );
  assert.equal(
    canManageAssessmentItem({
      isReadOnly: false,
      effectiveIsTeacher: false,
      effectiveIsCR: true,
      currentUserId: "cr1",
      creatorId: "cr1",
    }),
    true,
  );
  assert.equal(
    canManageAssessmentItem({
      isReadOnly: false,
      effectiveIsTeacher: false,
      effectiveIsCR: true,
      currentUserId: "cr1",
      creatorId: "t1",
    }),
    false,
  );
  assert.equal(
    canManageAssessmentItem({
      isReadOnly: true,
      effectiveIsTeacher: true,
      effectiveIsCR: false,
      currentUserId: "t1",
      creatorId: "t1",
    }),
    false,
  );
});

test("classifyClassworkError categorizes auth, not_found, network, and server errors", () => {
  assert.equal(classifyClassworkError({ response: { status: 403 } }).kind, "auth");
  assert.equal(classifyClassworkError({ response: { status: 404 } }).kind, "not_found");
  assert.equal(classifyClassworkError({ code: "ERR_NETWORK" }).kind, "network");
  assert.equal(classifyClassworkError({ response: { status: 500 } }).kind, "server");
});

test("Mobile Classwork files satisfy Sub-cycle 5 contracts, dead cleanup, and aligned limits", () => {
  const srcRoot = path.resolve(import.meta.dirname, "../src");

  // Dead files removed
  assert.equal(
    fs.existsSync(path.join(srcRoot, "screens/hub-detail/components/assessment-card.tsx")),
    false,
  );
  assert.equal(
    fs.existsSync(path.join(srcRoot, "screens/hub-detail/components/assessment-detail-card.tsx")),
    false,
  );
  assert.equal(
    fs.existsSync(path.join(srcRoot, "screens/hub-detail/components/classwork/ClassworkOptionsSheet.tsx")),
    false,
  );

  // Canonical hub-scoped routes & timeouts in hub-service.ts
  const hubServiceSrc = fs.readFileSync(path.join(srcRoot, "services/hub-service.ts"), "utf8");
  assert.ok(hubServiceSrc.includes("HUB_SCHEDULE_TIMEOUT_MS"));
  assert.equal(hubServiceSrc.includes("/hubs/assessments/"), false);
  assert.ok(hubServiceSrc.includes("/hubs/${hubId}/assessments/${assessmentId}/submissions"));
  assert.ok(hubServiceSrc.includes("/hubs/${hubId}/assessments/${assessmentId}/submit"));
  assert.ok(hubServiceSrc.includes("/hubs/${hubId}/assessments/submissions/${submissionId}/grade"));
  assert.ok(hubServiceSrc.includes("/hubs/${hubId}/assessments/${assessmentId}/bulk-grade"));

  // useHubs gates assessment queries on UUID + retry + reconnect
  const useHubsSrc = fs.readFileSync(path.join(srcRoot, "features/hubs/useHubs.ts"), "utf8");
  assert.ok(useHubsSrc.includes("isValidHubUuid(hubId)"));
  assert.ok(useHubsSrc.includes("isValidHubUuid(assessmentId)"));
  assert.ok(useHubsSrc.includes("retry: shouldRetryHubQuery"));
  assert.ok(useHubsSrc.includes("refetchOnReconnect: true"));

  // EditCourseworkModal sends arrays (including empty []) rather than undefined
  const editModalSrc = fs.readFileSync(
    path.join(srcRoot, "screens/hub-detail/components/edit-coursework-modal.tsx"),
    "utf8",
  );
  assert.equal(editModalSrc.includes("finalAttachments.length > 0 ? finalAttachments : undefined"), false);
  assert.equal(editModalSrc.includes("links.length > 0 ? links : undefined"), false);

  // AssessmentDetailsModal & BulkGradingModal avoid native Alert.alert and guard refetch wipes
  const detailsModalSrc = fs.readFileSync(
    path.join(srcRoot, "screens/hub-detail/components/assessment-details-modal.tsx"),
    "utf8",
  );
  assert.equal(detailsModalSrc.includes("Alert.alert"), false);

  const bulkModalSrc = fs.readFileSync(
    path.join(srcRoot, "screens/hub-detail/components/assessment-details/BulkGradingModal.tsx"),
    "utf8",
  );
  assert.equal(bulkModalSrc.includes("Alert.alert"), false);
  assert.ok(bulkModalSrc.includes("hasInitializedRef"));

  // Aligned constants
  assert.equal(MAX_CLASSWORK_ATTACHMENTS, 10);
  assert.equal(MAX_CLASSWORK_LINKS, 10);
  assert.equal(MAX_SUBMISSION_ATTACHMENTS, 10);
  assert.equal(MAX_SUBMISSION_LINKS, 10);
  assert.equal(MAX_BULK_GRADE_ENTRIES, 300);
});

test("Batch 5 mobile hardening: dead code removed, UI/UX sync & safety, O(N+M) submission links, and zero any casts", () => {
  const rootDir = path.resolve(import.meta.dirname, "..");
  const readMob = (relPath) => fs.readFileSync(path.join(rootDir, relPath), "utf8");

  // Dead component & legacy publicId removed
  assert.equal(
    fs.existsSync(
      path.join(
        rootDir,
        "src/screens/hub-detail/components/assessment-details/AssessmentResourcesSection.tsx",
      ),
    ),
    false,
  );
  assert.equal(
    readMob("src/screens/hub-detail/components/create-coursework/types.ts").includes("publicId"),
    false,
  );

  // Bogus Math.max(..., 12) fallback removed & contradictory helper copy fixed
  const detailsModalSrc = readMob("src/screens/hub-detail/components/assessment-details-modal.tsx");
  assert.equal(detailsModalSrc.includes("Math.max(activeSubmissions.length, 12)"), false);
  const onlineContentSrc = readMob(
    "src/screens/hub-detail/components/assessment-details/student-submission/SubmissionOnlineContent.tsx",
  );
  assert.equal(onlineContentSrc.includes("no file count or size limit"), false);

  // TeacherSubmissionsList renders all deduplicated links, uses Map lookups and parseDateSafe
  const teacherListSrc = readMob(
    "src/screens/hub-detail/components/assessment-details/TeacherSubmissionsList.tsx",
  );
  assert.ok(teacherListSrc.includes("buildDeduplicatedLinks("));
  assert.ok(teacherListSrc.includes("new Map<string,"));
  assert.ok(teacherListSrc.includes("parseDateSafe("));

  // useModalStatusBar enforced across all Batch 5 modals
  for (const modalPath of [
    "src/screens/hub-detail/components/assessment-details-modal.tsx",
    "src/screens/hub-detail/components/create-coursework-modal.tsx",
    "src/screens/hub-detail/components/edit-coursework-modal.tsx",
    "src/screens/hub-detail/components/classwork/DeleteCourseworkModal.tsx",
    "src/screens/hub-detail/components/assessment-details/student-submission/UnsubmitConfirmModal.tsx",
  ]) {
    assert.ok(
      readMob(modalPath).includes("useModalStatusBar"),
      `Expected useModalStatusBar in ${modalPath}`,
    );
  }

  // ClassworkTab refresh banner, Android-only removeClippedSubviews, zero unsafe cast
  const classworkTabSrc = readMob("src/screens/hub-detail/tabs/ClassworkTab.tsx");
  assert.ok(classworkTabSrc.includes("refreshErrorBanner"));
  assert.ok(classworkTabSrc.includes('removeClippedSubviews={Platform.OS === "android"}'));
  assert.equal(classworkTabSrc.includes("as unknown"), false);

  // Student submission form guards OFFLINE double-submit & rolls back draft removals on error
  const submissionFormSrc = readMob(
    "src/screens/hub-detail/components/assessment-details/student-submission/useStudentSubmissionForm.ts",
  );
  assert.ok(submissionFormSrc.includes("setLinks(previousLinks)"));
  assert.ok(submissionFormSrc.includes("setNoteContent(previousNote)"));
  const offlineStart = submissionFormSrc.indexOf('submissionMethod === "OFFLINE"');
  assert.notEqual(offlineStart, -1);
  assert.ok(
    submissionFormSrc.slice(offlineStart, offlineStart + 300).includes("inFlightRef.current = true"),
  );

  // Zero explicit any casts across tightened Batch 5 modules
  for (const relPath of [
    "src/screens/hub-detail/tabs/ClassworkTab.tsx",
    "src/screens/hub-detail/components/classwork/types.ts",
    "src/screens/hub-detail/components/classwork/utils.ts",
    "src/screens/hub-detail/components/classwork/ClassworkCard.tsx",
    "src/screens/hub-detail/components/create-coursework-modal.tsx",
    "src/screens/hub-detail/components/edit-coursework-modal.tsx",
    "src/screens/hub-detail/components/create-coursework/useCourseworkForm.ts",
    "src/screens/hub-detail/components/create-coursework/CourseworkAttachmentsSection.tsx",
    "src/screens/hub-detail/components/create-coursework/CourseworkDeadlineSection.tsx",
    "src/screens/hub-detail/components/assessment-details/types.ts",
    "src/screens/hub-detail/components/assessment-details/utils.ts",
    "src/screens/hub-detail/components/assessment-details/TeacherSubmissionsList.tsx",
    "src/screens/hub-detail/components/assessment-details/AssessmentHeroCard.tsx",
    "src/screens/hub-detail/components/assessment-details/student-submission/useStudentSubmissionForm.ts",
  ]) {
    const src = readMob(relPath);
    assert.equal(src.includes(": any"), false, `${relPath} must not contain : any`);
    assert.equal(src.includes("as any"), false, `${relPath} must not contain as any`);
  }
});

test("Sub-cycle 6 mobile hardening: offline classification, token hygiene, gated Drive, modal sync & virtualized list", () => {
  const rootDir = path.resolve(import.meta.dirname, "..");
  const readMob = (relPath) => fs.readFileSync(path.join(rootDir, relPath), "utf8");

  // classifyClassworkError respects isOffline === true even for generic server errors
  const offlineClassified = classifyClassworkError(new Error("Unknown"), true);
  assert.equal(offlineClassified.kind, "network");
  assert.equal(offlineClassified.title, "You are offline");

  // student-submission/styles.ts uses theme tokens only (zero raw rgba or hex)
  const submissionStylesSrc = readMob(
    "src/screens/hub-detail/components/assessment-details/student-submission/styles.ts",
  );
  assert.equal(/rgba\(/i.test(submissionStylesSrc), false);
  assert.equal(/#[0-9a-fA-F]{3,8}/.test(submissionStylesSrc), false);

  // useGoogleDrive is gated with enabled across all Classwork hooks/screens
  for (const relPath of [
    "src/screens/hub-detail/tabs/ClassworkTab.tsx",
    "src/screens/hub-detail/components/assessment-details-modal.tsx",
    "src/screens/hub-detail/components/create-coursework/useCourseworkForm.ts",
    "src/screens/hub-detail/components/assessment-details/student-submission/useStudentSubmissionForm.ts",
  ]) {
    assert.ok(
      /useGoogleDrive\(\{\s*enabled:/m.test(readMob(relPath)),
      `Expected gated useGoogleDrive({ enabled: ... }) in ${relPath}`,
    );
  }

  // All Classwork modals sync visibility with useStatusBarSyncedModalVisible
  for (const modalPath of [
    "src/screens/hub-detail/components/classwork/ClassworkCard.tsx",
    "src/screens/hub-detail/components/create-coursework-modal.tsx",
    "src/screens/hub-detail/components/edit-coursework-modal.tsx",
    "src/screens/hub-detail/components/classwork/DeleteCourseworkModal.tsx",
    "src/screens/hub-detail/components/assessment-details-modal.tsx",
    "src/screens/hub-detail/components/assessment-details/GradingModalSheet.tsx",
    "src/screens/hub-detail/components/assessment-details/BulkGradingModal.tsx",
    "src/screens/hub-detail/components/assessment-details/student-submission/UnsubmitConfirmModal.tsx",
  ]) {
    assert.ok(
      readMob(modalPath).includes("useStatusBarSyncedModalVisible"),
      `Expected useStatusBarSyncedModalVisible in ${modalPath}`,
    );
  }

  // DeleteCourseworkModal & UnsubmitConfirmModal mount in-modal Toast; ClassworkTab defers delete handoff by 120ms
  assert.ok(readMob("src/screens/hub-detail/components/classwork/DeleteCourseworkModal.tsx").includes("<Toast"));
  assert.ok(
    readMob("src/screens/hub-detail/components/assessment-details/student-submission/UnsubmitConfirmModal.tsx").includes("<Toast"),
  );
  const classworkTabSrc = readMob("src/screens/hub-detail/tabs/ClassworkTab.tsx");
  assert.ok(classworkTabSrc.includes("deleteDelayTimerRef"));
  assert.ok(classworkTabSrc.includes("120"));

  // TeacherSubmissionsList virtualizes submissions via FlatList; BulkGradingModal remains < 500 lines
  const teacherListSrc = readMob(
    "src/screens/hub-detail/components/assessment-details/TeacherSubmissionsList.tsx",
  );
  assert.ok(teacherListSrc.includes("<FlatList"));
  const bulkModalLines = readMob(
    "src/screens/hub-detail/components/assessment-details/BulkGradingModal.tsx",
  ).split(/\r?\n/).length;
  assert.ok(bulkModalLines < 500, `Expected BulkGradingModal < 500 lines, got ${bulkModalLines}`);
});
