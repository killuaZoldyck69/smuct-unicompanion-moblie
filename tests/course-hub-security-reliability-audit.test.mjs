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
  assert.match(driveSrc, /fetchWithTimeout\([\s\S]*?uploadUrl[\s\S]*?DRIVE_UPLOAD_TIMEOUT_MS/);
  assert.match(driveSrc, /withTimeout\(\s*FileSystem\.uploadAsync\([\s\S]*?DRIVE_UPLOAD_TIMEOUT_MS/);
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
