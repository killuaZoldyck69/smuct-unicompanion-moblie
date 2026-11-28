import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  MAX_MATERIAL_ATTACHMENTS,
  MAX_MATERIAL_DESCRIPTION_LENGTH,
  MAX_MATERIAL_LINKS,
  MAX_MATERIAL_TITLE_LENGTH,
  canDeleteMaterialItem,
  classifyMaterialsError,
  normalizeSafeMaterialUrl,
  resolveMaterialPermissions,
} from "../src/screens/hub-detail/components/materials/materials-logic.ts";

function readMobileFile(relPath) {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), "utf8");
}

function existsMobileFile(relPath) {
  return fs.existsSync(path.resolve(process.cwd(), relPath));
}

test("Materials domain: normalizeSafeMaterialUrl validates HTTP(S)/domains and blocks dangerous schemes", () => {
  assert.equal(
    normalizeSafeMaterialUrl("https://drive.google.com/file/d/123/view"),
    "https://drive.google.com/file/d/123/view",
  );
  assert.equal(
    normalizeSafeMaterialUrl("github.com/smuct/notes"),
    "https://github.com/smuct/notes",
  );
  assert.equal(normalizeSafeMaterialUrl("javascript:alert(1)"), null);
  assert.equal(normalizeSafeMaterialUrl("data:text/html,<script>1</script>"), null);
  assert.equal(normalizeSafeMaterialUrl("file:///etc/passwd"), null);
  assert.equal(normalizeSafeMaterialUrl("mailto:user@smuct.ac.bd"), null);
  assert.equal(normalizeSafeMaterialUrl("   "), null);
  assert.equal(normalizeSafeMaterialUrl("localhost"), null);
});

test("Materials domain: resolveMaterialPermissions and Option A canDeleteMaterialItem", () => {
  // Active roles
  const teacherPerms = resolveMaterialPermissions({
    myRole: "TEACHER",
    isTeacher: true,
  });
  assert.equal(teacherPerms.isReadOnly, false);
  assert.equal(teacherPerms.canUploadOfficial, true);
  assert.equal(teacherPerms.canUploadStudentResource, true);

  const crPerms = resolveMaterialPermissions({
    myRole: "CR",
    isCR: true,
  });
  assert.equal(crPerms.isReadOnly, false);
  assert.equal(crPerms.canUploadOfficial, true);
  assert.equal(crPerms.canUploadStudentResource, true);

  const studentPerms = resolveMaterialPermissions({
    myRole: "STUDENT",
  });
  assert.equal(studentPerms.isReadOnly, false);
  assert.equal(studentPerms.canUploadOfficial, false);
  assert.equal(studentPerms.canUploadStudentResource, true);

  // Archived & Admin locks
  const archivedPerms = resolveMaterialPermissions({
    myRole: "TEACHER",
    isTeacher: true,
    isArchived: true,
  });
  assert.equal(archivedPerms.isReadOnly, true);
  assert.equal(archivedPerms.canUploadOfficial, false);
  assert.equal(archivedPerms.canUploadStudentResource, false);

  const adminPerms = resolveMaterialPermissions({
    myRole: "ADMIN",
    isAdmin: true,
  });
  assert.equal(adminPerms.isReadOnly, true);
  assert.equal(adminPerms.canUploadOfficial, false);
  assert.equal(adminPerms.canUploadStudentResource, false);

  // Option A Deletion Matrix:
  // Teacher deletes any official or student material
  assert.equal(
    canDeleteMaterialItem({
      isReadOnly: false,
      effectiveIsTeacher: true,
      effectiveIsCR: false,
      currentUserId: "u-teacher",
      uploaderId: "u-other",
      isStudentNote: false,
    }),
    true,
  );
  // CR deletes own official + any student note, NOT teacher's official material
  assert.equal(
    canDeleteMaterialItem({
      isReadOnly: false,
      effectiveIsTeacher: false,
      effectiveIsCR: true,
      currentUserId: "u-cr",
      uploaderId: "u-cr",
      isStudentNote: false,
    }),
    true,
  );
  assert.equal(
    canDeleteMaterialItem({
      isReadOnly: false,
      effectiveIsTeacher: false,
      effectiveIsCR: true,
      currentUserId: "u-cr",
      uploaderId: "u-student",
      isStudentNote: true,
    }),
    true,
  );
  assert.equal(
    canDeleteMaterialItem({
      isReadOnly: false,
      effectiveIsTeacher: false,
      effectiveIsCR: true,
      currentUserId: "u-cr",
      uploaderId: "u-teacher",
      isStudentNote: false,
    }),
    false,
  );
  // Student deletes only own student note
  assert.equal(
    canDeleteMaterialItem({
      isReadOnly: false,
      effectiveIsTeacher: false,
      effectiveIsCR: false,
      currentUserId: "u-student",
      uploaderId: "u-student",
      isStudentNote: true,
    }),
    true,
  );
  assert.equal(
    canDeleteMaterialItem({
      isReadOnly: false,
      effectiveIsTeacher: false,
      effectiveIsCR: false,
      currentUserId: "u-student",
      uploaderId: "u-other",
      isStudentNote: true,
    }),
    false,
  );
  // Read-only blocks delete even for Teacher
  assert.equal(
    canDeleteMaterialItem({
      isReadOnly: true,
      effectiveIsTeacher: true,
      effectiveIsCR: false,
      currentUserId: "u-teacher",
      uploaderId: "u-teacher",
      isStudentNote: false,
    }),
    false,
  );
});

test("Materials domain: classifyMaterialsError & limits align with backend", () => {
  assert.equal(
    classifyMaterialsError(new Error("fail"), true).title,
    "You are offline",
  );
  assert.equal(
    classifyMaterialsError({ response: { status: 403 } }, false).title,
    "Access Restricted",
  );
  assert.equal(
    classifyMaterialsError({ response: { status: 404 } }, false).title,
    "Course Hub Not Found",
  );
  assert.equal(MAX_MATERIAL_TITLE_LENGTH, 200);
  assert.equal(MAX_MATERIAL_DESCRIPTION_LENGTH, 2000);
  assert.equal(MAX_MATERIAL_ATTACHMENTS, 10);
  assert.equal(MAX_MATERIAL_LINKS, 10);
});

test("Materials Mobile contract: legacy files deleted, Drive vault scoped, timeouts/guards/UI wired", () => {
  assert.equal(
    existsMobileFile("src/screens/hub-detail/components/resource-card.tsx"),
    false,
  );
  assert.equal(
    existsMobileFile("src/screens/hub-detail/components/upload-resource-modal.tsx"),
    false,
  );

  const hubServiceSrc = readMobileFile("src/services/hub-service.ts");
  const hooksSrc = readMobileFile("src/features/hubs/useHubs.ts");
  const userServiceSrc = readMobileFile("src/services/user-service.ts");
  const driveServiceSrc = readMobileFile("src/services/google-drive-service.ts");
  const driveAuthSrc = readMobileFile("src/services/google-drive/drive-auth.ts");
  const driveFilesSrc = readMobileFile("src/services/google-drive/drive-files.ts");
  const driveHookSrc = readMobileFile("src/hooks/use-google-drive.ts");
  const hubDetailSrc = readMobileFile("src/screens/hub-detail/index.tsx");
  const tabSrc = readMobileFile("src/screens/hub-detail/tabs/MaterialsTab.tsx");
  const cardSrc = readMobileFile("src/screens/hub-detail/components/materials/MaterialCard.tsx");
  const emptySrc = readMobileFile("src/screens/hub-detail/components/materials/MaterialsEmptyState.tsx");
  const uploadModalSrc = readMobileFile("src/screens/hub-detail/components/materials/UploadMaterialModal.tsx");
  const deleteModalSrc = readMobileFile("src/screens/hub-detail/components/materials/DeleteMaterialModal.tsx");

  assert.match(hubServiceSrc, /const HUB_SCHEDULE_TIMEOUT_MS = 45_000/);
  assert.match(hubServiceSrc, /getResources[\s\S]*?timeout: HUB_API_TIMEOUT_MS,\s*signal/);
  assert.match(hooksSrc, /useResources[\s\S]*?enabled:\s*isAuthenticated && !!hubId/);
  assert.equal(userServiceSrc.includes("syncGoogleDriveConnectionStatus"), false);
  assert.equal(driveHookSrc.includes("syncGoogleDriveConnectionStatus"), false);

  assert.match(driveServiceSrc, /drive-auth/);
  assert.match(driveServiceSrc, /drive-files/);
  assert.match(driveFilesSrc, /clearUserFolderCache/);
  assert.match(driveFilesSrc, /cacheNamespace/);
  assert.match(driveAuthSrc, /fetchWithTimeout/);
  assert.match(driveHookSrc, /getMemoryDriveTokens/);

  assert.match(hubDetailSrc, /<MaterialsTab[\s\S]*?readOnly=\{isAdmin \|\| isArchived\}/);
  assert.match(tabSrc, /useNetworkStatus/);
  assert.match(tabSrc, /extractApiErrorMessage/);
  assert.match(tabSrc, /classifyMaterialsError/);
  assert.match(tabSrc, /refetch\(\)/);

  assert.match(cardSrc, /canDeleteMaterialItem/);
  assert.match(emptySrc, /!readOnly &&\s*onSwitchToStudentNotes/);
  assert.match(uploadModalSrc, /ModalKeyboardAvoidingView/);
  assert.match(uploadModalSrc, /normalizeSafeMaterialUrl/);
  assert.match(uploadModalSrc, /navigationBarTranslucent=\{true\}/);
  assert.match(deleteModalSrc, /from "expo-status-bar"/);
  assert.match(deleteModalSrc, /navigationBarTranslucent=\{true\}/);
});
