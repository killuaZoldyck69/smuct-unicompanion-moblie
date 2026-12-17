import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  MAX_REVIEW_ANSWER_LENGTH,
  MAX_REVIEW_COMMENT_LENGTH,
  MAX_REVIEW_QUESTION_LENGTH,
  MAX_REVIEW_QUESTIONS,
  buildReviewSubmissionPayload,
  classifyReviewsError,
  formatReviewDateSafe,
  getReviewQuestionLabel,
  resolveReviewPermissions,
  sanitizeCustomQuestionsDraft,
} from "../src/screens/hub-detail/components/reviews/reviews-logic.ts";

test("getReviewQuestionLabel and sanitizeCustomQuestionsDraft format, dedupe, and cap questions", () => {
  assert.equal(getReviewQuestionLabel("0", 0, ["How were labs?"]), "Q1: How were labs?");
  assert.equal(getReviewQuestionLabel("1", 1, ["Q1", "Q2: Pace?"]), "Q2: Pace?");
  assert.equal(getReviewQuestionLabel("2", 2, []), "Q3");

  const sanitized = sanitizeCustomQuestionsDraft(
    ["  Pace?  ", "pace?", "", ...Array.from({ length: 12 }, (_, i) => `Question ${i + 1}`)],
    "  Clarity? ",
  );
  assert.equal(sanitized.length, MAX_REVIEW_QUESTIONS);
  assert.equal(sanitized[0], "Pace?");
});

test("buildReviewSubmissionPayload enforces integer ratings and explicit null clears on edit", () => {
  assert.equal(
    buildReviewSubmissionPayload({
      rating: 4.5,
      comment: "Great",
      answers: {},
      isEditMode: false,
    }).ok,
    false,
  );

  const created = buildReviewSubmissionPayload({
    rating: 5,
    comment: "  Excellent teaching  ",
    answers: { "0": " Clear ", "1": "   " },
    isEditMode: false,
  });
  assert.equal(created.ok, true);
  if (created.ok) {
    assert.deepEqual(created.payload, {
      rating: 5,
      comment: "Excellent teaching",
      answers: { "0": "Clear" },
      isAnonymous: true,
    });
  }

  const clearedEdit = buildReviewSubmissionPayload({
    rating: 4,
    comment: "   ",
    answers: { "0": "" },
    isEditMode: true,
  });
  assert.equal(clearedEdit.ok, true);
  if (clearedEdit.ok) {
    assert.deepEqual(clearedEdit.payload, {
      rating: 4,
      comment: null,
      answers: null,
    });
  }
});

test("resolveReviewPermissions enforces Option A closed-window rule, Admin read-only, and Archived lock", () => {
  const teacher = resolveReviewPermissions({ myRole: "TEACHER", isReviewOpen: false });
  assert.equal(teacher.canConfigureSettings, true);
  assert.equal(teacher.canShowStudentActions, false);

  const admin = resolveReviewPermissions({ isAdmin: true, myRole: "ADMIN", isReviewOpen: true });
  assert.equal(admin.isReadOnly, true);
  assert.equal(admin.canConfigureSettings, false);
  assert.equal(admin.canShowStudentActions, false);

  const openStudent = resolveReviewPermissions({ myRole: "STUDENT", isReviewOpen: true });
  assert.equal(openStudent.canCreateReview, true);
  assert.equal(openStudent.canEditMyReview, true);
  assert.equal(openStudent.canDeleteMyReview, true);

  // Option A: Closed window locks create & edit, while active student can still delete own review
  const closedStudent = resolveReviewPermissions({ myRole: "CR", isReviewOpen: false });
  assert.equal(closedStudent.canCreateReview, false);
  assert.equal(closedStudent.canEditMyReview, false);
  assert.equal(closedStudent.canDeleteMyReview, true);

  const archivedStudent = resolveReviewPermissions({
    myRole: "STUDENT",
    isReviewOpen: true,
    isArchived: true,
  });
  assert.equal(archivedStudent.isReadOnly, true);
  assert.equal(archivedStudent.canShowStudentActions, false);
  assert.equal(archivedStudent.canDeleteMyReview, false);

  const archivedTeacher = resolveReviewPermissions({
    myRole: "TEACHER",
    isReviewOpen: true,
    isArchived: true,
  });
  assert.equal(archivedTeacher.canConfigureSettings, false);
});

test("classifyReviewsError categorizes auth, not_found, network, and server errors", () => {
  assert.equal(classifyReviewsError({ response: { status: 403 } }).kind, "auth");
  assert.equal(classifyReviewsError({ response: { status: 404 } }).kind, "not_found");
  assert.equal(classifyReviewsError({ code: "ERR_NETWORK" }).kind, "network");
  assert.equal(classifyReviewsError({ response: { status: 500 } }).kind, "server");
});

test("Mobile Reviews & Legacy Routes satisfy Sub-cycle 6 contracts", () => {
  const srcRoot = path.resolve(import.meta.dirname, "../src");

  // All legacy /hub/[id] sub-routes deleted cleanly
  assert.equal(fs.existsSync(path.join(srcRoot, "app/hub/[id]/reviews.tsx")), false);
  assert.equal(fs.existsSync(path.join(srcRoot, "app/hub/[id]/assessments.tsx")), false);

  // hub-service.ts timeouts & signals; HUB_SCHEDULE_TIMEOUT_MS preserved
  const hubServiceSrc = fs.readFileSync(path.join(srcRoot, "services/hub-service.ts"), "utf8");
  assert.ok(hubServiceSrc.includes("HUB_SCHEDULE_TIMEOUT_MS"));
  assert.ok(hubServiceSrc.includes("api.get(`/hubs/${hubId}/reviews`, {"));

  // useHubs gates useReviews on isAuthenticated + isValidHubUuid + retry + reconnect
  const useHubsSrc = fs.readFileSync(path.join(srcRoot, "features/hubs/useHubs.ts"), "utf8");
  assert.match(useHubsSrc, /useReviews[\s\S]*enabled: isAuthenticated && isValidHubUuid\(hubId\)/);
  assert.match(useHubsSrc, /useReviews[\s\S]*retry: shouldRetryHubQuery/);
  assert.match(useHubsSrc, /useReviews[\s\S]*refetchOnReconnect: true/);

  // Modals use ModalKeyboardAvoidingView, navigationBarTranslucent, and in-modal Toast
  const formModal = fs.readFileSync(
    path.join(srcRoot, "screens/hub-detail/components/reviews/ReviewFormModal.tsx"),
    "utf8",
  );
  const configModal = fs.readFileSync(
    path.join(srcRoot, "screens/hub-detail/components/reviews/ConfigureReviewModal.tsx"),
    "utf8",
  );
  assert.ok(formModal.includes("ModalKeyboardAvoidingView"));
  assert.ok(formModal.includes("navigationBarTranslucent={true}"));
  assert.ok(formModal.includes("<Toast config={toastConfig}"));
  assert.ok(configModal.includes("ModalKeyboardAvoidingView"));
  assert.ok(configModal.includes("navigationBarTranslucent={true}"));
  assert.ok(configModal.includes("<Toast config={toastConfig}"));

  // Cards reuse getReviewQuestionLabel without local duplication
  const myCard = fs.readFileSync(
    path.join(srcRoot, "screens/hub-detail/components/reviews/MyReviewCard.tsx"),
    "utf8",
  );
  const peerCard = fs.readFileSync(
    path.join(srcRoot, "screens/hub-detail/components/reviews/ReviewCard.tsx"),
    "utf8",
  );
  assert.ok(myCard.includes("getReviewQuestionLabel"));
  assert.ok(peerCard.includes("getReviewQuestionLabel"));
  assert.equal(myCard.includes("const getQuestionLabel"), false);
  assert.equal(peerCard.includes("const getQuestionLabel"), false);

  assert.equal(MAX_REVIEW_COMMENT_LENGTH, 2000);
  assert.equal(MAX_REVIEW_QUESTIONS, 10);
  assert.equal(MAX_REVIEW_QUESTION_LENGTH, 200);
  assert.equal(MAX_REVIEW_ANSWER_LENGTH, 1000);
});

test("Batch 6 reviews mobile hardening: safe dates, modal sync, refresh banner, zero any casts, and full color tokenization", () => {
  assert.ok(formatReviewDateSafe("2026-11-29T00:00:00.000Z").length > 0);
  assert.equal(formatReviewDateSafe("not-a-date"), "");
  assert.equal(formatReviewDateSafe(null), "");
  assert.equal(formatReviewDateSafe(undefined), "");

  const rootDir = path.resolve(import.meta.dirname, "..");
  const readMob = (relPath) => fs.readFileSync(path.join(rootDir, relPath), "utf8");

  for (const modalPath of [
    "src/screens/hub-detail/components/reviews/ConfigureReviewModal.tsx",
    "src/screens/hub-detail/components/reviews/ReviewFormModal.tsx",
    "src/screens/hub-detail/components/reviews/DeleteReviewModal.tsx",
  ]) {
    const src = readMob(modalPath);
    assert.ok(src.includes("useModalStatusBar"), `Expected useModalStatusBar in ${modalPath}`);
    assert.ok(src.includes("accessibilityViewIsModal={true}"), `Expected accessibilityViewIsModal in ${modalPath}`);
  }

  for (const avoidModalPath of [
    "src/screens/hub-detail/components/reviews/ConfigureReviewModal.tsx",
    "src/screens/hub-detail/components/reviews/ReviewFormModal.tsx",
  ]) {
    const src = readMob(avoidModalPath);
    assert.ok(src.includes("statusBarTranslucent={true}"), `Expected statusBarTranslucent in ${avoidModalPath}`);
  }

  const reviewTabSrc = readMob("src/screens/hub-detail/tabs/ReviewTab.tsx");
  assert.ok(reviewTabSrc.includes("refreshErrorBanner"));
  assert.ok(reviewTabSrc.includes('removeClippedSubviews={Platform.OS === "android"}'));

  for (const relPath of [
    "src/screens/hub-detail/tabs/ReviewTab.tsx",
    "src/screens/hub-detail/components/reviews/types.ts",
    "src/screens/hub-detail/components/reviews/useReviewTab.ts",
    "src/screens/hub-detail/components/reviews/ConfigureReviewModal.tsx",
    "src/screens/hub-detail/components/reviews/ReviewFormModal.tsx",
    "src/screens/hub-detail/components/reviews/DeleteReviewModal.tsx",
    "src/screens/hub-detail/components/reviews/MyReviewCard.tsx",
    "src/screens/hub-detail/components/reviews/ReviewCard.tsx",
    "src/screens/hub-detail/components/reviews/ReviewMetricsCard.tsx",
    "src/screens/hub-detail/components/reviews/ReviewPromptCard.tsx",
  ]) {
    const src = readMob(relPath);
    assert.equal(src.includes(": any"), false, `${relPath} must not contain : any`);
    assert.equal(src.includes("as any"), false, `${relPath} must not contain as any`);
    assert.equal(/#[0-9a-fA-F]{3,6}/.test(src), false, `${relPath} must not contain raw hex colors`);
  }
});

test("Sub-cycle 7 mobile reviews hardening: offline classification, post-modal toast scheduling, modal sync & WCAG contrast", () => {
  const offlineClassified = classifyReviewsError(new Error("Unknown"), true);
  assert.equal(offlineClassified.kind, "network");
  assert.equal(offlineClassified.title, "You are offline");

  const rootDir = path.resolve(import.meta.dirname, "..");
  const readMob = (relPath) => fs.readFileSync(path.join(rootDir, relPath), "utf8");

  const useReviewTabSrc = readMob(
    "src/screens/hub-detail/components/reviews/useReviewTab.ts",
  );
  assert.ok(useReviewTabSrc.includes("toastTimerRef"));
  assert.ok(useReviewTabSrc.includes("schedulePostModalToast"));

  for (const modalPath of [
    "src/screens/hub-detail/components/reviews/ConfigureReviewModal.tsx",
    "src/screens/hub-detail/components/reviews/ReviewFormModal.tsx",
    "src/screens/hub-detail/components/reviews/DeleteReviewModal.tsx",
  ]) {
    assert.ok(
      readMob(modalPath).includes("useStatusBarSyncedModalVisible"),
      `Expected useStatusBarSyncedModalVisible in ${modalPath}`,
    );
  }

  const deleteModalSrc = readMob(
    "src/screens/hub-detail/components/reviews/DeleteReviewModal.tsx",
  );
  assert.ok(deleteModalSrc.includes("backgroundColor: colors.semantic.red.accent"));

  const formModalSrc = readMob(
    "src/screens/hub-detail/components/reviews/ReviewFormModal.tsx",
  );
  assert.ok(formModalSrc.includes("color: colors.semantic.amber.deep"));
});
