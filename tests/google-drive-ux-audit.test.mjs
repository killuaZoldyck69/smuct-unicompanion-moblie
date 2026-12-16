import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import ts from "typescript";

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
  const bannerStylesSrc = readMobileFile(
    "src/components/google-drive/google-drive-banner.styles.ts",
  );
  for (const src of [bannerSrc, bannerStylesSrc]) {
    assert.equal(/:\s*any\b|\bas\s+any\b|\bas\s+unknown\b/.test(src), false);
    assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(src), false);
    assert.equal(/\bAlert\.alert\b/.test(src), false);
  }
  assert.equal(/\bstyle=\{\{/.test(bannerSrc), false);
  assert.ok(bannerSrc.includes("Switch Google Drive account"));
  assert.ok(bannerSrc.includes("Unlink this Google Drive account?"));
  assert.ok(bannerSrc.includes("accessibilityState"));
  assert.ok(bannerSrc.includes('accessibilityLiveRegion="polite"'));
  assert.ok(bannerSrc.includes("hitSlop"));
  assert.ok(bannerStylesSrc.includes('flexWrap: "wrap"'));
  assert.ok(bannerStylesSrc.includes("minHeight: 44"));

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

test("Sub-cycle 1 hardening: timeouts, concurrency guards, retry policy, blob fallback bounds, and UX accessibility", () => {
  const driveAuthSrc = readMobileFile("src/services/google-drive/drive-auth.ts");
  assert.ok(driveAuthSrc.includes("export const GOOGLE_DRIVE_API_TIMEOUT_MS = 45_000;"));
  assert.ok(driveAuthSrc.includes("signal?: AbortSignal"));
  assert.ok(driveAuthSrc.includes("inFlightConnects"));
  assert.ok(driveAuthSrc.includes("inFlightDisconnects"));
  assert.equal(/finally\s*\{\s*await\s+clearDriveTokens/.test(driveAuthSrc), false);
  assert.equal(/\bconsole\.warn\b/.test(driveAuthSrc), false);

  const driveFilesSrc = readMobileFile("src/services/google-drive/drive-files.ts");
  assert.ok(driveFilesSrc.includes("if (!searchRes.ok)"));
  assert.ok(driveFilesSrc.includes("encodeURIComponent(fileId)"));
  assert.ok(driveFilesSrc.includes("permissionRes.status === 401"));
  assert.ok(driveFilesSrc.includes("fileRes.status === 401"));
  assert.ok(driveFilesSrc.includes("export function shouldFallbackToBlobUpload("));
  assert.equal(/\bconsole\.warn\b/.test(driveFilesSrc), false);

  // Execute real shouldFallbackToBlobUpload logic from drive-files.ts
  const fallbackStart = driveFilesSrc.indexOf("const MAX_BLOB_FALLBACK_BYTES");
  const fallbackEnd = driveFilesSrc.indexOf("export function computeTransferPercent(");
  assert.equal(fallbackStart !== -1 && fallbackEnd > fallbackStart, true);
  const transpiledFallback = ts.transpileModule(
    `${driveFilesSrc.slice(fallbackStart, fallbackEnd)}\nexports.shouldFallbackToBlobUpload = shouldFallbackToBlobUpload;`,
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } },
  );
  const fallbackSandbox = { exports: {}, Error, String, Number };
  vm.runInNewContext(transpiledFallback.outputText, fallbackSandbox);
  const { shouldFallbackToBlobUpload } = fallbackSandbox.exports;

  assert.equal(shouldFallbackToBlobUpload(new Error("Unsupported content:// URI"), 1024 * 1024), true);
  assert.equal(shouldFallbackToBlobUpload(new Error("Unsupported content:// URI"), 20 * 1024 * 1024), false);
  assert.equal(shouldFallbackToBlobUpload(new Error("Network connection lost"), 1024), false);
  assert.equal(shouldFallbackToBlobUpload(new Error("Google Drive upload timed out."), 1024), false);

  const hookSrc = readMobileFile("src/hooks/use-google-drive.ts");
  assert.ok(hookSrc.includes("onDriveAccountChange"));
  assert.ok(hookSrc.includes("placeholderData:"));
  assert.equal(hookSrc.includes("initialData:"), false);
  assert.ok(hookSrc.includes("refetchOnReconnect: true"));
  assert.ok(hookSrc.includes("connectingRef"));
  assert.ok(hookSrc.includes("disconnectingRef"));
  assert.ok(hookSrc.includes("refetchDriveStatus"));
  assert.equal(/\bconsole\.warn\b/.test(hookSrc), false);

  // Execute real shouldRetryDriveStatusQuery logic from use-google-drive.ts
  const retryStart = hookSrc.indexOf("export function shouldRetryDriveStatusQuery(");
  const retryEnd = hookSrc.indexOf("export function useGoogleDrive(");
  assert.equal(retryStart !== -1 && retryEnd > retryStart, true);
  const transpiledRetry = ts.transpileModule(
    `${hookSrc.slice(retryStart, retryEnd)}\nexports.shouldRetryDriveStatusQuery = shouldRetryDriveStatusQuery;`,
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } },
  );
  const retrySandbox = { exports: {} };
  vm.runInNewContext(transpiledRetry.outputText, retrySandbox);
  const { shouldRetryDriveStatusQuery } = retrySandbox.exports;

  assert.equal(shouldRetryDriveStatusQuery(0, { code: "ERR_CANCELED" }), false);
  assert.equal(shouldRetryDriveStatusQuery(0, { response: { status: 401 } }), false);
  assert.equal(shouldRetryDriveStatusQuery(0, { response: { status: 503 } }), true);
  assert.equal(shouldRetryDriveStatusQuery(2, { response: { status: 503 } }), false);

  const callbackRouteSrc = readMobileFile("src/app/oauth/google-drive.tsx");
  assert.ok(callbackRouteSrc.includes('<ExpoStatusBar style="dark" />'));
  assert.ok(callbackRouteSrc.includes('accessibilityLiveRegion="polite"'));

  const progressCardSrc = readMobileFile(
    "src/screens/hub-detail/components/DriveUploadProgressCard.tsx",
  );
  assert.ok(progressCardSrc.includes("const hasProgress = Boolean(progress);"));
  assert.ok(progressCardSrc.includes("[animatedPercent, hasProgress, targetPercent]"));
});
