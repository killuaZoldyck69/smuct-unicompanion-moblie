import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { formatFileSize } from "../src/utils/file-format.ts";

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
    "src/screens/hub-detail/components/assessment-details/bulk-grading/types.ts",
    "src/screens/hub-detail/components/assessment-details/bulk-grading/styles.ts",
    "src/screens/hub-detail/components/assessment-details/bulk-grading/BulkQuickActionsMenu.tsx",
    "src/screens/hub-detail/components/assessment-details/bulk-grading/BulkStudentGradeCard.tsx",
    "src/screens/hub-detail/components/assessment-details/bulk-grading/useBulkGrading.ts",
    "src/screens/hub-detail/components/materials/upload-modal/types.ts",
    "src/screens/hub-detail/components/materials/upload-modal/styles.ts",
    "src/screens/hub-detail/components/materials/upload-modal/MaterialAttachmentsSection.tsx",
    "src/screens/hub-detail/components/materials/upload-modal/useMaterialUpload.ts",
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
