import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";

function readMobileFile(relPath) {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), "utf8");
}

test("P1-4: Google Drive service enforces upload timeouts, refresh deduplication, and single-pass legacy cleanup", () => {
  const driveAuthSrc = readMobileFile("src/services/google-drive/drive-auth.ts");
  const driveFilesSrc = readMobileFile("src/services/google-drive/drive-files.ts");

  assert.match(driveAuthSrc, /export const DRIVE_UPLOAD_TIMEOUT_MS = 120_000;/);
  assert.match(driveAuthSrc, /export const GOOGLE_DRIVE_TOKEN_EXPIRY_BUFFER_MS = 180_000;/);
  assert.match(driveAuthSrc, /const inFlightTokenChecks = new Map<string, Promise<string>>\(\);/);
  assert.match(driveAuthSrc, /async function clearLegacyTokensOnce\(\)/);
  assert.match(driveAuthSrc, /export function withTimeout<T>/);
  assert.match(driveAuthSrc, /forceRefresh/);
  assert.equal(driveAuthSrc.includes("getGoogleClientId"), false);
  assert.equal(driveAuthSrc.includes("isGoogleDriveConnected"), false);

  assert.match(driveFilesSrc, /xhr\.timeout = DRIVE_UPLOAD_TIMEOUT_MS/);
  assert.match(driveFilesSrc, /xhr\.upload\.onprogress/);
  assert.match(driveFilesSrc, /onProgress:\s*\(\{\s*bytesSent,\s*totalBytes\s*\}\)/);
  assert.match(driveFilesSrc, /new UploadTask\([\s\S]*?DRIVE_UPLOAD_TIMEOUT_MS/);
  assert.match(driveFilesSrc, /uploadPayloadViaFetch\(/);
  assert.match(driveFilesSrc, /GoogleDriveAuthError/);
  assert.match(driveFilesSrc, /linkSharingRestricted/);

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
  const driveAuthSrc = readMobileFile("src/services/google-drive/drive-auth.ts");
  for (const token of [
    'Linking.createURL("oauth/google-drive")',
    "/google-drive/auth-url",
    "/google-drive/access-token",
    "/google-drive/connection",
    "restoreDriveConnection",
    "disconnectGoogleDrive",
  ]) {
    assert.equal(
      driveAuthSrc.includes(token),
      true,
      `Expected ${token} in drive-auth.ts`,
    );
  }
  assert.equal(driveAuthSrc.includes("response_type=token"), false);

  const hookSrc = readMobileFile("src/hooks/use-google-drive.ts");
  for (const token of [
    "restoreDriveConnection",
    "disconnectGoogleDrive",
    "notifyDriveListeners",
    "getMemoryDriveTokens",
    "GoogleDriveAuthError",
    "linkSharingRestricted",
  ]) {
    assert.equal(
      hookSrc.includes(token),
      true,
      `Expected ${token} in use-google-drive.ts`,
    );
  }
  assert.equal(hookSrc.includes("syncGoogleDriveConnectionStatus"), false);

  const cloudinarySrc = readMobileFile("src/services/cloudinary-service.ts");
  assert.equal(cloudinarySrc.includes("uploadFileToCloudinary"), false);
  assert.equal(cloudinarySrc.includes("uploadMultipleFilesToCloudinary"), false);

  const callbackRouteSrc = readMobileFile("src/app/oauth/google-drive.tsx");
  assert.equal(callbackRouteSrc.includes("maybeCompleteAuthSession"), true);
  assert.equal(callbackRouteSrc.includes("router.canGoBack()"), true);
  assert.equal(callbackRouteSrc.includes("SafeAreaView"), true);

  const progressCardSrc = readMobileFile(
    "src/screens/hub-detail/components/DriveUploadProgressCard.tsx",
  );
  assert.equal(progressCardSrc.includes("anim.stop()"), true);
  assert.equal(progressCardSrc.includes("minWidth: 0"), true);
  assert.equal(progressCardSrc.includes('accessibilityLiveRegion="polite"'), true);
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

test("Course Hub Stream, Materials, and Classwork clean up owned Google Drive files on delete/edit/cancel", () => {
  const driveFilesSrc = readMobileFile("src/services/google-drive/drive-files.ts");
  const driveBarrelSrc = readMobileFile("src/services/google-drive-service.ts");
  assert.equal(driveBarrelSrc.includes("./google-drive/drive-files"), true);
  assert.equal(driveFilesSrc.includes("export function extractGoogleDriveFileId("), true);
  assert.equal(driveFilesSrc.includes("export function extractGoogleDriveFileIds("), true);
  assert.equal(driveFilesSrc.includes("export function extractAttachmentDriveFileIds("), true);
  assert.equal(driveFilesSrc.includes('"drive.google.com"'), true);
  assert.equal(driveFilesSrc.includes('"docs.google.com"'), true);

  for (const relPath of [
    "src/screens/hub-detail/components/stream/useStreamActions.ts",
    "src/screens/hub-detail/components/materials/useMaterialsActions.ts",
    "src/screens/hub-detail/tabs/ClassworkTab.tsx",
  ]) {
    const src = readMobileFile(relPath);
    assert.equal(src.includes("useGoogleDrive"), true, `Expected useGoogleDrive in ${relPath}`);
    assert.equal(
      src.includes("extractAttachmentDriveFileIds"),
      true,
      `Expected extractAttachmentDriveFileIds in ${relPath}`,
    );
    assert.equal(src.includes("deleteFiles("), true, `Expected deleteFiles in ${relPath}`);
    assert.equal(
      src.includes("isDeletingDriveFiles"),
      true,
      `Expected isDeletingDriveFiles in ${relPath}`,
    );
    assert.equal(
      src.includes("willDeleteFromDrive"),
      true,
      `Expected willDeleteFromDrive in ${relPath}`,
    );
  }

  const materialTabSrc = readMobileFile("src/screens/hub-detail/tabs/MaterialsTab.tsx");
  const materialActionsSrc = readMobileFile(
    "src/screens/hub-detail/components/materials/useMaterialsActions.ts",
  );
  assert.equal(materialTabSrc.includes("useMaterialsActions"), true);
  assert.equal(materialActionsSrc.includes("uploaderId"), true);
  assert.equal(materialActionsSrc.includes("linkUrls.has(candidate)"), true);

  const streamTabSrc = readMobileFile("src/screens/hub-detail/tabs/StreamTab.tsx");
  const streamActionsSrc = readMobileFile(
    "src/screens/hub-detail/components/stream/useStreamActions.ts",
  );
  assert.equal(streamTabSrc.includes("useStreamActions"), true);
  assert.equal(streamActionsSrc.includes("creatorId"), true);
  assert.equal(streamActionsSrc.includes("removedDriveIds"), true);

  const classworkTabSrc = readMobileFile("src/screens/hub-detail/tabs/ClassworkTab.tsx");
  assert.equal(classworkTabSrc.includes("creatorId"), true);
  assert.equal(classworkTabSrc.includes("removedDriveIds"), true);

  const materialUploadHookSrc = readMobileFile(
    "src/screens/hub-detail/components/materials/upload-modal/useMaterialUpload.ts",
  );
  assert.equal(materialUploadHookSrc.includes("orphanIds"), true);

  const streamComposerSrc = readMobileFile(
    "src/screens/hub-detail/components/stream/useAnnouncementComposer.ts",
  );
  assert.equal(streamComposerSrc.includes("cleanupUnsavedDriveFiles"), true);

  const streamModalSrc = readMobileFile(
    "src/screens/hub-detail/components/create-announcement-modal.tsx",
  );
  assert.equal(streamModalSrc.includes("cleanupUnsavedDriveFiles"), true);

  // Execute the real Drive file ID extraction helpers from drive-files.ts.
  const startIdx = driveFilesSrc.indexOf("const GOOGLE_DRIVE_HOSTS");
  const endIdx = driveFilesSrc.indexOf("export async function deleteGoogleDriveFile");
  assert.equal(startIdx !== -1 && endIdx > startIdx, true);

  const transpiled = ts.transpileModule(driveFilesSrc.slice(startIdx, endIdx), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  });

  const sandbox = {
    exports: {},
    URL,
    Set,
    Array,
  };
  vm.runInNewContext(transpiled.outputText, sandbox);
  const {
    extractGoogleDriveFileId,
    extractGoogleDriveFileIds,
    extractAttachmentDriveFileIds,
  } = sandbox.exports;

  assert.equal(
    extractGoogleDriveFileId("https://drive.google.com/file/d/1AbCDefGhIJkLmNoPqRsTuVwXyZ123456/view?usp=sharing"),
    "1AbCDefGhIJkLmNoPqRsTuVwXyZ123456",
  );
  assert.equal(
    extractGoogleDriveFileId("https://docs.google.com/document/d/9XyZ_docId-123456/edit"),
    "9XyZ_docId-123456",
  );
  assert.equal(
    extractGoogleDriveFileId("https://drive.google.com/uc?id=1AbCDefGhIJkLmNoPqRs&export=download"),
    "1AbCDefGhIJkLmNoPqRs",
  );
  assert.equal(
    extractGoogleDriveFileId("https://example.com/resource?id=1AbCDefGhIJkLmNoPqRs"),
    undefined,
  );
  assert.equal(extractGoogleDriveFileId("not-a-valid-url"), undefined);
  assert.equal(extractGoogleDriveFileId(null), undefined);

  assert.deepEqual(
    extractGoogleDriveFileIds([
      "https://drive.google.com/file/d/fileOne123456/view",
      "https://drive.google.com/uc?id=fileOne123456&export=download",
      "https://github.com/org/repo",
      "https://docs.google.com/presentation/d/slideTwo98765/edit",
    ]),
    ["fileOne123456", "slideTwo98765"],
  );

  assert.deepEqual(
    extractAttachmentDriveFileIds([
      { url: "https://drive.google.com/file/d/attFileId12345/view" },
      { url: "https://example.com/file.pdf" },
      { url: null },
    ]),
    ["attFileId12345"],
  );
});

test("Classwork create/edit/submission/unsubmit enforce safe Google Drive delete order and orphan cleanup", () => {
  for (const relPath of [
    "src/screens/hub-detail/components/create-coursework-modal.tsx",
    "src/screens/hub-detail/components/edit-coursework-modal.tsx",
  ]) {
    const src = readMobileFile(relPath);
    assert.equal(src.includes("useCourseworkForm"), true, `Expected useCourseworkForm in ${relPath}`);
  }

  const courseworkFormSrc = readMobileFile(
    "src/screens/hub-detail/components/create-coursework/useCourseworkForm.ts",
  );
  assert.equal(courseworkFormSrc.includes("unsavedDriveIdsRef"), true);
  assert.equal(courseworkFormSrc.includes("deleteFiles"), true);
  assert.equal(courseworkFormSrc.includes("orphanIds"), true);
  assert.equal(courseworkFormSrc.includes("target?.driveFileId"), true);

  const attachmentsSectionSrc = readMobileFile(
    "src/screens/hub-detail/components/create-coursework/CourseworkAttachmentsSection.tsx",
  );
  assert.equal(attachmentsSectionSrc.includes("disabled={isUploading}"), true);

  const classworkTabSrc = readMobileFile("src/screens/hub-detail/tabs/ClassworkTab.tsx");
  assert.equal(classworkTabSrc.includes("getDeletableCourseworkDriveIds"), true);

  const detailsModalSrc = readMobileFile(
    "src/screens/hub-detail/components/assessment-details-modal.tsx",
  );
  const unsubmitCallIdx = detailsModalSrc.indexOf(
    "await unsubmitMutation.mutateAsync({ clearWork: shouldClearWork })",
  );
  const driveDeleteIdx = detailsModalSrc.indexOf("await deleteFiles(fileIdsToDelete)");
  assert.equal(
    unsubmitCallIdx !== -1 && driveDeleteIdx > unsubmitCallIdx,
    true,
    "AssessmentDetailsModal must finish unsubmitMutation before deleting Google Drive files",
  );
  assert.equal(detailsModalSrc.includes("await submitMutation.mutateAsync(payload)"), true);

  const submissionFormSrc = readMobileFile(
    "src/screens/hub-detail/components/assessment-details/student-submission/useStudentSubmissionForm.ts",
  );
  assert.equal(submissionFormSrc.includes("unsavedDriveFileIdsRef"), true);
  const syncDraftIdx = submissionFormSrc.indexOf(
    "await syncDraftChanges(nextFiles, links, noteContent)",
  );
  const removeDriveIdx = submissionFormSrc.indexOf("await deleteFiles([driveId])");
  assert.equal(
    syncDraftIdx !== -1 && removeDriveIdx > syncDraftIdx,
    true,
    "useStudentSubmissionForm must sync draft deletion before deleting Drive file",
  );
});

test("Google Drive quota-full errors translate consistently across folder creation, session init, XHR, and UploadTask", () => {
  const driveFilesSrc = readMobileFile("src/services/google-drive/drive-files.ts");

  assert.equal(driveFilesSrc.includes("export const DRIVE_STORAGE_FULL_MESSAGE"), true);
  assert.equal(driveFilesSrc.includes("export function parseDriveApiError("), true);

  // Ensure every Drive upload/folder step routes failures through parseDriveApiError
  // (folder creation, XHR PUT, resumable session init, native UploadTask)
  const parseCalls = driveFilesSrc.match(/\bparseDriveApiError\(/g) || [];
  assert.equal(
    parseCalls.length >= 4,
    true,
    `Expected parseDriveApiError to be called across all 4 upload/folder error paths, found ${parseCalls.length}`,
  );
  assert.equal(
    driveFilesSrc.includes("Please free up space in your Google Drive."),
    false,
    "Legacy hardcoded init-only quota message should be centralized in parseDriveApiError",
  );

  // Execute the real DRIVE_STORAGE_FULL_MESSAGE & parseDriveApiError from drive-files.ts
  const startIdx = driveFilesSrc.indexOf("export const DRIVE_STORAGE_FULL_MESSAGE");
  const endIdx = driveFilesSrc.indexOf("export async function getOrCreateFolder");
  assert.equal(startIdx !== -1 && endIdx > startIdx, true);

  const transpiled = ts.transpileModule(driveFilesSrc.slice(startIdx, endIdx), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  });

  const sandbox = {
    exports: {},
    Array,
    JSON,
  };
  vm.runInNewContext(transpiled.outputText, sandbox);
  const { DRIVE_STORAGE_FULL_MESSAGE, parseDriveApiError } = sandbox.exports;

  // 1) JSON with error.errors[].reason === "storageQuotaExceeded"
  assert.equal(
    parseDriveApiError(
      403,
      JSON.stringify({
        error: {
          code: 403,
          message: "The user's Drive storage quota has been exceeded.",
          errors: [{ domain: "usageLimits", reason: "storageQuotaExceeded" }],
        },
      }),
      "fallback",
    ),
    DRIVE_STORAGE_FULL_MESSAGE,
  );

  // 2) Message-only storage quota exceeded response (no errors[] array)
  assert.equal(
    parseDriveApiError(
      403,
      JSON.stringify({
        error: { message: "The user's Drive storage quota has been exceeded." },
      }),
      "fallback",
    ),
    DRIVE_STORAGE_FULL_MESSAGE,
  );

  // 3) Raw non-JSON response containing storageQuotaExceeded
  assert.equal(
    parseDriveApiError(403, "storageQuotaExceeded", "fallback"),
    DRIVE_STORAGE_FULL_MESSAGE,
  );

  // 4) Normal JSON API error retains status and message
  assert.equal(
    parseDriveApiError(
      404,
      JSON.stringify({ error: { message: "File not found." } }),
      "fallback",
    ),
    "Google Drive API (404): File not found.",
  );

  // 5) Non-JSON unknown error returns fallback
  assert.equal(parseDriveApiError(502, "Bad Gateway", "fallback"), "fallback");
});
