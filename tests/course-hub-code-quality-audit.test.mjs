import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { formatFileSize } from "../src/utils/file-format.ts";
import {
  SMUCT_PROGRAM_DEPARTMENTS,
  resolveCanonicalDepartmentName,
} from "../src/data/programs.ts";

function readMobileFile(relPath) {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), "utf8");
}

test("formatFileSize handles empty, invalid, and multi-unit byte sizes consistently", () => {
  assert.equal(formatFileSize(undefined), "");
  assert.equal(formatFileSize(null), "");
  assert.equal(formatFileSize(""), "");
  assert.equal(formatFileSize(0), "");
  assert.equal(formatFileSize(-12), "");
  assert.equal(formatFileSize(Number.NaN), "");
  assert.equal(formatFileSize(512), "512 B");
  assert.equal(formatFileSize("2048"), "2.0 KB");
  assert.equal(formatFileSize(1536), "1.5 KB");
  assert.equal(formatFileSize(2 * 1024 * 1024), "2.0 MB");
  assert.equal(formatFileSize(1.5 * 1024 * 1024 * 1024), "1.5 GB");
});

test("Course Hub modules re-export shared formatFileSize and use formatCardDateTime", () => {
  for (const utilPath of [
    "src/screens/hub-detail/components/materials/utils.ts",
    "src/screens/hub-detail/components/create-coursework/utils.ts",
    "src/screens/hub-detail/components/assessment-details/utils.ts",
  ]) {
    const src = readMobileFile(utilPath);
    assert.equal(
      src.includes('from "@/utils/file-format"') &&
        /export\s*\{\s*formatFileSize\s*\}/.test(src) &&
        !src.includes("export const formatFileSize"),
      true,
      `Expected ${utilPath} to re-export shared formatFileSize`,
    );
  }

  const materialCardSrc = readMobileFile(
    "src/screens/hub-detail/components/materials/MaterialCard.tsx",
  );
  assert.equal(materialCardSrc.includes("formatPublishedAt"), false);
  assert.equal(
    materialCardSrc.includes('formatCardDateTime'),
    true,
  );
});

test("hub-service.ts and useHubs.ts share DTO types from features/hubs/types and remove *API aliases", () => {
  const hubServiceSrc = readMobileFile("src/services/hub-service.ts");
  assert.equal(
    hubServiceSrc.includes("const HUB_SCHEDULE_TIMEOUT_MS = 45_000"),
    true,
  );
  assert.equal(
    hubServiceSrc.includes('from "@/features/hubs/types"'),
    true,
  );
  assert.equal(/\bexport interface CreateAssessmentInput\b/.test(hubServiceSrc), false);
  assert.equal(/\bexport const [a-zA-Z0-9]+API\b/.test(hubServiceSrc), false);

  const useHubsSrc = readMobileFile("src/features/hubs/useHubs.ts");
  assert.equal(/\b[a-zA-Z0-9]+API\b/.test(useHubsSrc), false);
  assert.equal(useHubsSrc.includes("payload: UpdateAssessmentInput"), true);
});

test("Tightened Course Hub UI/theme modules avoid any / as unknown casts", () => {
  for (const relPath of [
    "src/screens/hubs/theme/course-theme-types.ts",
    "src/screens/hubs/theme/course-theme-resolver.ts",
    "src/screens/hubs/components/course-card.tsx",
    "src/screens/hubs/components/course-decorative-backdrop.tsx",
    "src/screens/hub-detail/components/hub-header.tsx",
    "src/screens/hub-detail/tabs/StreamTab.tsx",
    "src/screens/hub-detail/tabs/MaterialsTab.tsx",
    "src/screens/hub-detail/components/materials/useMaterialsActions.ts",
    "src/screens/hub-detail/components/materials/file-actions.ts",
    "src/screens/hub-detail/components/assessment-details-modal.tsx",
  ]) {
    const src = readMobileFile(relPath);
    assert.equal(src.includes(": any"), false, `${relPath} must avoid : any`);
    assert.equal(src.includes("as any"), false, `${relPath} must avoid as any`);
    assert.equal(
      src.includes("as unknown"),
      false,
      `${relPath} must avoid as unknown`,
    );
  }
});

test("Option B decomposed Course Hub monoliths stay under 500 lines with zero any casts", () => {
  const rootFiles = [
    "src/screens/hub-detail/components/announcement-card.tsx",
    "src/screens/hub-detail/components/create-announcement-modal.tsx",
    "src/screens/hub-detail/components/assessment-details/BulkGradingModal.tsx",
    "src/screens/hub-detail/components/materials/MaterialCard.tsx",
    "src/screens/hub-detail/components/materials/UploadMaterialModal.tsx",
  ];

  const extractedSubmodules = [
    "src/screens/hub-detail/components/stream/announcement-card.styles.ts",
    "src/screens/hub-detail/components/stream/AnnouncementCommentsSection.tsx",
    "src/screens/hub-detail/components/stream/AnnouncementActionModals.tsx",
    "src/screens/hub-detail/components/stream/create-announcement.constants.ts",
    "src/screens/hub-detail/components/stream/create-announcement.styles.ts",
    "src/screens/hub-detail/components/stream/AnnouncementAttachmentsCard.tsx",
    "src/screens/hub-detail/components/stream/useAnnouncementComposer.ts",
    "src/screens/hub-detail/components/stream/useStreamActions.ts",
    "src/screens/hub-detail/components/stream/StreamAvatar.tsx",
    "src/screens/hub-detail/components/assessment-details/bulk-grading/types.ts",
    "src/screens/hub-detail/components/assessment-details/bulk-grading/styles.ts",
    "src/screens/hub-detail/components/assessment-details/bulk-grading/BulkQuickActionsMenu.tsx",
    "src/screens/hub-detail/components/assessment-details/bulk-grading/BulkStudentGradeCard.tsx",
    "src/screens/hub-detail/components/assessment-details/bulk-grading/useBulkGrading.ts",
    "src/screens/hub-detail/components/materials/upload-modal/types.ts",
    "src/screens/hub-detail/components/materials/upload-modal/styles.ts",
    "src/screens/hub-detail/components/materials/upload-modal/MaterialAttachmentsSection.tsx",
    "src/screens/hub-detail/components/materials/upload-modal/useMaterialUpload.ts",
    "src/screens/hub-detail/components/materials/material-card.styles.ts",
  ];

  for (const relPath of rootFiles) {
    const src = readMobileFile(relPath);
    const lineCount = src.split(/\r?\n/).length;
    assert.equal(
      lineCount < 500,
      true,
      `Expected ${relPath} to be under 500 lines after decomposition (found ${lineCount})`,
    );
  }

  for (const relPath of [...rootFiles, ...extractedSubmodules]) {
    assert.equal(
      fs.existsSync(path.resolve(process.cwd(), relPath)),
      true,
      `Expected decomposed file to exist: ${relPath}`,
    );
    const src = readMobileFile(relPath);
    assert.equal(src.includes(": any"), false, `${relPath} must avoid : any`);
    assert.equal(src.includes("as any"), false, `${relPath} must avoid as any`);
    assert.equal(
      src.includes("as unknown"),
      false,
      `${relPath} must avoid as unknown`,
    );
  }

  const createAnnouncementSrc = readMobileFile(
    "src/screens/hub-detail/components/create-announcement-modal.tsx",
  );
  assert.equal(/\bformatFileSize\b/.test(createAnnouncementSrc), false);

  const announcementAttachmentsSrc = readMobileFile(
    "src/screens/hub-detail/components/stream/AnnouncementAttachmentsCard.tsx",
  );
  assert.equal(
    announcementAttachmentsSrc.includes('from "@/utils/file-format"'),
    true,
  );

  const bulkModalSrc = readMobileFile(
    "src/screens/hub-detail/components/assessment-details/BulkGradingModal.tsx",
  );
  assert.equal(bulkModalSrc.includes("export type { BulkGradeEntry }"), true);
});

test("resolveCanonicalDepartmentName normalizes codes, names, casing, and unknown fallbacks", () => {
  const cse = SMUCT_PROGRAM_DEPARTMENTS.find(
    (d) => d.code.toUpperCase() === "CSE",
  );
  assert.ok(cse, "Expected CSE department in SMUCT_PROGRAM_DEPARTMENTS");

  assert.equal(resolveCanonicalDepartmentName("cse"), cse.name);
  assert.equal(resolveCanonicalDepartmentName("  CSE "), cse.name);
  assert.equal(
    resolveCanonicalDepartmentName(cse.name.toLowerCase()),
    cse.name,
  );
  assert.equal(resolveCanonicalDepartmentName("  "), "");
  assert.equal(resolveCanonicalDepartmentName(null), "");
  assert.equal(resolveCanonicalDepartmentName(" Custom Dept "), "Custom Dept");
});

test("Course Hub DepartmentPicker, layered Toasts, and Modal StatusBar fixes stay intact", () => {
  const pickerSrc = readMobileFile(
    "src/screens/hubs/components/create-hub/components/DepartmentPickerModal.tsx",
  );
  for (const token of [
    "statusBarTranslucent",
    "navigationBarTranslucent",
    "useModalStatusBar",
    "ModalKeyboardAvoidingView",
    "SMUCT_PROGRAM_DEPARTMENTS",
  ]) {
    assert.equal(
      pickerSrc.includes(token),
      true,
      `Expected ${token} in DepartmentPickerModal.tsx`,
    );
  }

  for (const sectionPath of [
    "src/screens/hubs/components/create-hub/components/CohortSection.tsx",
    "src/screens/hub-detail/components/edit-hub/components/CohortTermSection.tsx",
  ]) {
    const src = readMobileFile(sectionPath);
    assert.equal(
      src.includes("DepartmentPickerModal"),
      true,
      `Expected DepartmentPickerModal in ${sectionPath}`,
    );
    assert.equal(
      src.includes("resolveCanonicalDepartmentName"),
      true,
      `Expected resolveCanonicalDepartmentName in ${sectionPath}`,
    );
  }

  for (const modalPath of [
    "src/screens/hubs/components/create-hub-modal.tsx",
    "src/screens/hub-detail/components/edit-hub/EditHubModal.tsx",
  ]) {
    const src = readMobileFile(modalPath);
    for (const token of [
      "useModalStatusBar",
      "navigationBarTranslucent",
      "<Toast",
      "toastConfig",
      "isVisible &&",
    ]) {
      assert.equal(
        src.includes(token),
        true,
        `Expected ${token} in ${modalPath}`,
      );
    }
  }

  for (const modalPath of [
    "src/screens/hub-detail/components/hub-options-modal.tsx",
    "src/screens/hubs/components/hubs-settings-modal.tsx",
    "src/screens/hub-detail/components/edit-class-link-modal.tsx",
    "src/screens/hubs/components/create-hub/components/DayPickerModal.tsx",
  ]) {
    const src = readMobileFile(modalPath);
    assert.equal(
      src.includes("useModalStatusBar"),
      true,
      `Expected useModalStatusBar in ${modalPath}`,
    );
    assert.equal(
      /isVisible\s*&&\s*<ExpoStatusBar|visible\s*&&\s*<ExpoStatusBar/.test(src),
      true,
      `Expected conditional ExpoStatusBar in ${modalPath}`,
    );
  }

  const editHookSrc = readMobileFile(
    "src/screens/hub-detail/components/edit-hub/use-edit-hub.ts",
  );
  assert.equal(editHookSrc.includes("Alert.alert"), false);
  assert.equal(editHookSrc.includes("department: (v) => v.toUpperCase()"), false);
  assert.equal(editHookSrc.includes("handleResetChanges"), true);
  assert.equal(editHookSrc.includes("hasUnsavedChanges"), true);
  assert.equal(editHookSrc.includes("Toast.show"), true);

  const footerSrc = readMobileFile(
    "src/screens/hub-detail/components/edit-hub/components/FooterActions.tsx",
  );
  assert.equal(footerSrc.includes("onReset"), true);
  assert.equal(footerSrc.includes("Reset Changes"), true);
  assert.equal(footerSrc.includes("saveBtnWrapper"), false);
  assert.equal(footerSrc.includes("foreground: true"), false);

  for (const modalPath of [
    "src/screens/hubs/components/create-hub-modal.tsx",
    "src/screens/hub-detail/components/edit-hub/EditHubModal.tsx",
  ]) {
    const src = readMobileFile(modalPath);
    assert.equal(
      src.includes("useStatusBarSyncedModalVisible(isVisible)"),
      true,
      `Expected status-bar-synced native visibility in ${modalPath}`,
    );
    assert.equal(src.includes("visible={nativeVisible}"), true);
  }

  const hubDetailSrc = readMobileFile("src/screens/hub-detail/index.tsx");
  const hubDetailControllerSrc = readMobileFile(
    "src/screens/hub-detail/useHubDetailController.ts",
  );
  assert.equal(hubDetailControllerSrc.includes("resolveHubDetailBackHref"), true);
  assert.equal(hubDetailControllerSrc.includes("router.back()"), false);
  assert.equal(hubDetailSrc.includes("router.back()"), false);

  const statusBarHookSrc = readMobileFile("src/hooks/use-modal-status-bar.ts");
  assert.equal(statusBarHookSrc.includes("setBackgroundColor"), false);
});

test("GradingModalSheet renders student avatar/ID and layered Toast, while BulkGradingModal enforces visual polish and status bar sync", () => {
  const assessmentTypesSrc = readMobileFile(
    "src/screens/hub-detail/components/assessment-details/types.ts",
  );
  assert.match(assessmentTypesSrc, /avatar\?:\s*string \| null/);
  assert.match(assessmentTypesSrc, /studentIdDisplay\?:\s*string \| null/);

  const teacherListSrc = readMobileFile(
    "src/screens/hub-detail/components/assessment-details/TeacherSubmissionsList.tsx",
  );
  assert.equal(teacherListSrc.includes("avatar: item.studentAvatar"), true);
  assert.equal(
    teacherListSrc.includes("studentIdDisplay: item.studentIdDisplay"),
    true,
  );

  const gradingModalSrc = readMobileFile(
    "src/screens/hub-detail/components/assessment-details/GradingModalSheet.tsx",
  );
  for (const token of [
    "<Image",
    "target.studentIdDisplay",
    "useModalStatusBar",
    "<Toast config={toastConfig}",
  ]) {
    assert.equal(
      gradingModalSrc.includes(token),
      true,
      `Expected ${token} in GradingModalSheet.tsx`,
    );
  }
  assert.equal(/#[0-9a-fA-F]{3,6}/.test(gradingModalSrc), false);

  const bulkModalSrc = readMobileFile(
    "src/screens/hub-detail/components/assessment-details/BulkGradingModal.tsx",
  );
  for (const token of [
    "useModalStatusBar",
    "useStatusBarSyncedModalVisible",
    "visible={nativeVisible}",
    "colors.slate600",
    "styles.saveAllBtnDisabled",
  ]) {
    assert.equal(
      bulkModalSrc.includes(token),
      true,
      `Expected ${token} in BulkGradingModal.tsx`,
    );
  }

  const bulkStylesSrc = readMobileFile(
    "src/screens/hub-detail/components/assessment-details/bulk-grading/styles.ts",
  );
  assert.equal(/#[0-9a-fA-F]{3,6}/.test(bulkStylesSrc), false);
  assert.equal(/\belevation\s*:/.test(bulkStylesSrc), false);

  assert.equal(
    bulkModalSrc.indexOf("styles.headerCenterCol") <
      bulkModalSrc.indexOf("styles.closeBtn"),
    true,
    "Expected BulkGradingModal close button on the far right after title",
  );
  assert.equal(
    bulkModalSrc.indexOf("styles.searchBox") <
      bulkModalSrc.indexOf("styles.quickActionTriggerBtn") &&
      bulkModalSrc.indexOf("styles.quickActionTriggerBtn") <
        bulkModalSrc.indexOf("<BulkQuickActionsMenu"),
    true,
    "Expected 3-dot trigger next to searchBox and above BulkQuickActionsMenu",
  );

  const quickActionsSrc = readMobileFile(
    "src/screens/hub-detail/components/assessment-details/bulk-grading/BulkQuickActionsMenu.tsx",
  );
  assert.equal(/#[0-9a-fA-F]{3,6}/.test(quickActionsSrc), false);

  const studentCardSrc = readMobileFile(
    "src/screens/hub-detail/components/assessment-details/bulk-grading/BulkStudentGradeCard.tsx",
  );
  assert.equal(studentCardSrc.includes("indexNumText"), false);
  assert.equal(studentCardSrc.includes("Excellent"), false);
  assert.equal(studentCardSrc.includes("styles.viewWorkBar"), true);
  assert.equal(studentCardSrc.includes("View Submitted Work"), true);
});

test("Batch 8 cross-cutting sweep: zero any casts, 100% modal StatusBar/TalkBack parity, full color tokenization & SHARED_CONTRACT sync", () => {
  function collectSourceFiles(relDir) {
    const absDir = path.resolve(process.cwd(), relDir);
    const out = [];
    for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
      const full = path.join(absDir, entry.name);
      if (entry.isDirectory()) {
        out.push(...collectSourceFiles(path.relative(process.cwd(), full)));
      } else if (/\.(ts|tsx)$/.test(entry.name)) {
        out.push(full);
      }
    }
    return out;
  }

  const targetDirs = [
    "src/screens/hub-detail",
    "src/screens/hubs",
    "src/screens/admin-course-hubs",
    "src/screens/notifications",
    "src/features/hubs",
    "src/features/notifications",
  ];
  const allFiles = targetDirs.flatMap(collectSourceFiles);
  assert.ok(allFiles.length > 50);

  for (const absPath of allFiles) {
    const src = fs.readFileSync(absPath, "utf8");
    const relPath = path.relative(process.cwd(), absPath).replace(/\\/g, "/");

    assert.equal(
      /:\s*any\b|\bas\s+any\b/.test(src),
      false,
      `${relPath} must not contain any casts`,
    );

    if (src.includes("<Modal")) {
      assert.equal(
        src.includes("useModalStatusBar"),
        true,
        `${relPath} defines <Modal> and must call useModalStatusBar`,
      );
      assert.equal(
        src.includes("accessibilityViewIsModal"),
        true,
        `${relPath} defines <Modal> and must set accessibilityViewIsModal`,
      );
    }

    assert.equal(
      /#[0-9a-fA-F]{3,8}\b/.test(src),
      false,
      `${relPath} must use @/theme/colors tokens instead of raw hexes`,
    );
  }

  const hubTypesSrc = readMobileFile("src/features/hubs/types.ts");
  const updateInputStart = hubTypesSrc.indexOf("export interface UpdateHubInput");
  const updateInputEnd = hubTypesSrc.indexOf("}", updateInputStart);
  assert.ok(updateInputStart !== -1 && updateInputEnd !== -1);
  assert.equal(
    hubTypesSrc.slice(updateInputStart, updateInputEnd).includes("isReviewOpen"),
    false,
  );

  const contractSrc = readMobileFile(".agent/SHARED_CONTRACT.md");
  assert.match(contractSrc, /## §24\. Notifications, Push Tokens & Course Hub Deep-Linking Contract/);
  assert.match(contractSrc, /redactMemberPhoneNumbersForViewer/);
  assert.match(contractSrc, /YYYY-MM-DDT00:00:00\.000Z/);
  assert.match(contractSrc, /Authorization Code \+ PKCE/);
  assert.equal(contractSrc.includes("GET /:id/discussions"), false);
  assert.equal(contractSrc.includes("Logged Future Enhancement"), false);
});
