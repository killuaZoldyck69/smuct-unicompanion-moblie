import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const MOBILE_ROOT = process.cwd();

function readMobileFile(relPath) {
  return fs.readFileSync(path.resolve(MOBILE_ROOT, relPath), "utf8");
}

test("Google Drive UX refinement: DB-backed status query, safe account switch, and shared banner across Course Hub & Profile", () => {
  const driveAuthSrc = readMobileFile("src/services/google-drive/drive-auth.ts");
  assert.ok(driveAuthSrc.includes("/google-drive/status"));
  assert.ok(driveAuthSrc.includes("fetchDriveConnectionStatus"));

  const driveHookSrc = readMobileFile("src/hooks/use-google-drive.ts");
  assert.ok(driveHookSrc.includes('"googleDriveStatus"'));
  assert.ok(driveHookSrc.includes("switchAccount"));
  assert.ok(driveHookSrc.includes("isDisconnecting"));
  assert.ok(driveHookSrc.includes("getMemoryDriveTokens"));

  const bannerSrc = readMobileFile(
    "src/components/google-drive/GoogleDriveAccountBanner.tsx",
  );
  assert.equal(/:\s*any\b|\bas\s+any\b|\bas\s+unknown\b/.test(bannerSrc), false);
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(bannerSrc), false);
  assert.equal(/\bAlert\.alert\b/.test(bannerSrc), false);
  assert.ok(bannerSrc.includes("Switch Google Drive account"));
  assert.ok(bannerSrc.includes("Unlink this Google Drive account?"));

  // Wired across all 4 Course Hub upload surfaces + Main Profile + Member Details
  for (const relPath of [
    "src/screens/hub-detail/components/materials/GoogleDriveConnectPrompt.tsx",
    "src/screens/hub-detail/components/stream/AnnouncementAttachmentsCard.tsx",
    "src/screens/hub-detail/components/create-coursework/CourseworkAttachmentsSection.tsx",
    "src/screens/hub-detail/components/assessment-details/student-submission/SubmissionOnlineContent.tsx",
    "src/screens/hub-detail/components/members/modal/ProfileDetailsGrid.tsx",
    "src/screens/profile/components/shared/profile-drive-card.tsx",
  ]) {
    const src = readMobileFile(relPath);
    assert.ok(
      src.includes("GoogleDriveAccountBanner"),
      `Expected GoogleDriveAccountBanner in ${relPath}`,
    );
  }

  const studentProfileSrc = readMobileFile(
    "src/screens/profile/components/student-profile.tsx",
  );
  assert.ok(studentProfileSrc.includes("ProfileDriveCard"));

  const teacherProfileSrc = readMobileFile(
    "src/screens/profile/components/teacher-profile.tsx",
  );
  assert.ok(teacherProfileSrc.includes("ProfileDriveCard"));
});
