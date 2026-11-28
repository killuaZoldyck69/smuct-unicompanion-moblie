import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

function readMobileFile(relPath) {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), "utf8");
}

test("P1-4: Google Drive service enforces upload timeouts, refresh deduplication, and single-pass legacy cleanup", () => {
  const driveSrc = readMobileFile("src/services/google-drive-service.ts");

  assert.match(driveSrc, /export const DRIVE_UPLOAD_TIMEOUT_MS = 120_000;/);
  assert.match(driveSrc, /const inFlightTokenChecks = new Map<string, Promise<string>>\(\);/);
  assert.match(driveSrc, /async function clearLegacyTokensOnce\(\)/);
  assert.match(driveSrc, /function withTimeout<T>/);
  assert.match(driveSrc, /xhr\.timeout = DRIVE_UPLOAD_TIMEOUT_MS/);
  assert.match(driveSrc, /xhr\.upload\.onprogress/);
  assert.match(driveSrc, /onProgress:\s*\(\{\s*bytesSent,\s*totalBytes\s*\}\)/);
  assert.match(driveSrc, /new UploadTask\([\s\S]*?DRIVE_UPLOAD_TIMEOUT_MS/);
  assert.match(driveSrc, /uploadPayloadViaFetch\(/);

  const uploadModalSrc = readMobileFile(
    "src/screens/hub-detail/components/materials/UploadMaterialModal.tsx",
  );
  const announcementModalSrc = readMobileFile(
    "src/screens/hub-detail/components/create-announcement-modal.tsx",
  );
  assert.equal(uploadModalSrc.includes("<Toast config={toastConfig}"), true);
  assert.equal(announcementModalSrc.includes("<Toast config={toastConfig}"), true);
});

test("P1-4: StudentSubmissionView online helper communicates unlisted Google Drive link visibility", () => {
  const onlineSrc = readMobileFile(
    "src/screens/hub-detail/components/assessment-details/student-submission/SubmissionOnlineContent.tsx",
  );

  assert.match(
    onlineSrc,
    /Uploaded files are shared via an unlisted Google Drive link so your instructor can view them\./,
  );
});

test("Google Drive backend OAuth relay, deep-link callback route, and persistent restore stay wired", () => {
  const driveSrc = readMobileFile("src/services/google-drive-service.ts");
  for (const token of [
    'Linking.createURL("oauth/google-drive")',
    "/google-drive/auth-url",
    "/google-drive/access-token",
    "/google-drive/connection",
    "restoreDriveConnection",
    "disconnectGoogleDrive",
  ]) {
    assert.equal(
      driveSrc.includes(token),
      true,
      `Expected ${token} in google-drive-service.ts`,
    );
  }
  assert.equal(driveSrc.includes("response_type=token"), false);

  const hookSrc = readMobileFile("src/hooks/use-google-drive.ts");
  for (const token of [
    "restoreDriveConnection",
    "disconnectGoogleDrive",
    "notifyDriveListeners",
    "lastSyncedStatusByUser",
  ]) {
    assert.equal(
      hookSrc.includes(token),
      true,
      `Expected ${token} in use-google-drive.ts`,
    );
  }

  const callbackRouteSrc = readMobileFile("src/app/oauth/google-drive.tsx");
  assert.equal(callbackRouteSrc.includes("maybeCompleteAuthSession"), true);
});

test("Google Classroom coursework unsubmit, Google Drive deletion, and submitted file viewing stay wired", () => {
  const onlineSrc = readMobileFile(
    "src/screens/hub-detail/components/assessment-details/student-submission/SubmissionOnlineContent.tsx",
  );
  assert.equal(onlineSrc.includes("openSafeUrl("), true);

  const viewSrc = readMobileFile(
    "src/screens/hub-detail/components/assessment-details/StudentSubmissionView.tsx",
  );
  assert.equal(viewSrc.includes('pointerEvents='), false);
  assert.equal(viewSrc.includes("UnsubmitConfirmModal"), true);

  const formSrc = readMobileFile(
    "src/screens/hub-detail/components/assessment-details/student-submission/useStudentSubmissionForm.ts",
  );
  assert.equal(formSrc.includes("deleteFiles(["), true);

  const modalSrc = readMobileFile(
    "src/screens/hub-detail/components/assessment-details-modal.tsx",
  );
  assert.equal(modalSrc.includes('s.status !== "UNSUBMITTED"'), true);
  assert.equal(modalSrc.includes("deleteFiles("), true);

  const cardSrc = readMobileFile(
    "src/screens/hub-detail/components/classwork/ClassworkCard.tsx",
  );
  assert.equal(cardSrc.includes('mySub?.status === "UNSUBMITTED"'), true);
});

test("Course Hub renders byte-level DriveUploadProgressCard across all upload flows", () => {
  const driveHookSrc = readMobileFile("src/hooks/use-google-drive.ts");
  assert.equal(driveHookSrc.includes("uploadProgress,"), true);
  assert.equal(driveHookSrc.includes("onTransferProgress"), true);

  const progressCardSrc = readMobileFile(
    "src/screens/hub-detail/components/DriveUploadProgressCard.tsx",
  );
  assert.equal(progressCardSrc.includes('accessibilityRole="progressbar"'), true);

  for (const relPath of [
    "src/screens/hub-detail/components/assessment-details/student-submission/SubmissionBottomBar.tsx",
    "src/screens/hub-detail/components/materials/UploadMaterialModal.tsx",
    "src/screens/hub-detail/components/create-announcement-modal.tsx",
    "src/screens/hub-detail/components/create-coursework/CourseworkSubmitBar.tsx",
  ]) {
    const src = readMobileFile(relPath);
    assert.equal(
      src.includes("DriveUploadProgressCard"),
      true,
      `Expected DriveUploadProgressCard in ${relPath}`,
    );
  }

  for (const cwModal of [
    "src/screens/hub-detail/components/create-coursework-modal.tsx",
    "src/screens/hub-detail/components/edit-coursework-modal.tsx",
  ]) {
    const src = readMobileFile(cwModal);
    assert.equal(
      src.includes("uploadProgress={uploadProgress}"),
      true,
      `Expected uploadProgress passed to CourseworkSubmitBar in ${cwModal}`,
    );
  }
});
