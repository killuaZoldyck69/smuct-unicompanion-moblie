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

  // Dead reviews.tsx deleted; assessments.tsx forwarder kept & hardened
  assert.equal(fs.existsSync(path.join(srcRoot, "app/hub/[id]/reviews.tsx")), false);
  assert.equal(fs.existsSync(path.join(srcRoot, "app/hub/[id]/assessments.tsx")), true);
  const assessmentsForwarder = fs.readFileSync(
    path.join(srcRoot, "app/hub/[id]/assessments.tsx"),
    "utf8",
  );
  assert.ok(assessmentsForwarder.includes('router.replace("/(tabs)/hubs")'));

  // hub-service.ts timeouts & signals; HUB_SCHEDULE_TIMEOUT_MS preserved
  const hubServiceSrc = fs.readFileSync(path.join(srcRoot, "services/hub-service.ts"), "utf8");
  assert.ok(hubServiceSrc.includes("HUB_SCHEDULE_TIMEOUT_MS"));
  assert.ok(hubServiceSrc.includes("api.get(`/hubs/${hubId}/reviews`, {"));

  // useHubs gates useReviews on isAuthenticated
  const useHubsSrc = fs.readFileSync(path.join(srcRoot, "features/hubs/useHubs.ts"), "utf8");
  assert.match(useHubsSrc, /useReviews[\s\S]*enabled: isAuthenticated && !!hubId/);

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
