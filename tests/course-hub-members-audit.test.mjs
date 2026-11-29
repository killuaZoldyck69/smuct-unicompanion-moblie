import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  computeMemberCounts,
  getMemberManagementPermissions,
  sortHubMembers,
} from "../src/screens/hub-detail/components/members/member-logic.ts";

const MOBILE_ROOT = process.cwd();

function readMobileFile(relPath) {
  return fs.readFileSync(path.resolve(MOBILE_ROOT, relPath), "utf8");
}

test("sortHubMembers and computeMemberCounts group TEACHER -> CR -> STUDENT alphabetically", () => {
  const members = [
    { id: "m4", userId: "u4", role: "STUDENT", user: { id: "u4", name: "Zara" } },
    { id: "m2", userId: "u2", role: "CR", user: { id: "u2", name: "Bilal" } },
    { id: "m3", userId: "u3", role: "STUDENT", user: { id: "u3", name: "Amina" } },
    { id: "m1", userId: "u1", role: "TEACHER", user: { id: "u1", name: "Dr. Karim" } },
  ];

  const sorted = sortHubMembers(members);
  assert.deepEqual(
    sorted.map((m) => m.id),
    ["m1", "m2", "m3", "m4"],
  );
  assert.deepEqual(computeMemberCounts(members), {
    total: 4,
    teachers: 1,
    students: 3,
  });
});

test("getMemberManagementPermissions enforces Sub-cycle 2 role, teacher, peer-CR, and archive matrix", () => {
  const teacherTarget = { id: "m1", userId: "t1", role: "TEACHER", user: { id: "t1", role: "TEACHER" } };
  const crTarget = { id: "m2", userId: "c1", role: "CR", user: { id: "c1", role: "STUDENT" } };
  const studentTarget = { id: "m3", userId: "s1", role: "STUDENT", user: { id: "s1", role: "STUDENT" } };

  // Teacher managing CR and STUDENT in active hub
  assert.deepEqual(
    getMemberManagementPermissions({
      myRole: "TEACHER",
      myUserId: "t1",
      targetMember: crTarget,
      isArchived: false,
      teacherCount: 1,
    }),
    {
      isSelf: false,
      isTargetTeacher: false,
      isTargetCR: true,
      canChangeRole: true,
      canRemoveOther: true,
      canLeaveSelf: false,
      noticeMessage: null,
    },
  );

  // CR managing STUDENT allowed; CR managing peer CR blocked; anyone managing TEACHER blocked
  assert.equal(
    getMemberManagementPermissions({
      myRole: "CR",
      myUserId: "c0",
      targetMember: studentTarget,
    }).canChangeRole,
    true,
  );
  const peerCrPerms = getMemberManagementPermissions({
    myRole: "CR",
    myUserId: "c0",
    targetMember: crTarget,
  });
  assert.equal(peerCrPerms.canChangeRole, false);
  assert.equal(peerCrPerms.canRemoveOther, false);
  assert.ok(peerCrPerms.noticeMessage);

  const targetTeacherPerms = getMemberManagementPermissions({
    myRole: "CR",
    myUserId: "c0",
    targetMember: teacherTarget,
  });
  assert.equal(targetTeacherPerms.canRemoveOther, false);
  assert.equal(targetTeacherPerms.canChangeRole, false);

  // Archived hub locks role/kick actions for others, but still allows student self-leave
  const archivedManagePerms = getMemberManagementPermissions({
    myRole: "TEACHER",
    myUserId: "t1",
    targetMember: studentTarget,
    isArchived: true,
  });
  assert.equal(archivedManagePerms.canChangeRole, false);
  assert.equal(archivedManagePerms.canRemoveOther, false);

  const archivedStudentSelfPerms = getMemberManagementPermissions({
    myRole: "STUDENT",
    myUserId: "s1",
    targetMember: studentTarget,
    isArchived: true,
  });
  assert.equal(archivedStudentSelfPerms.isSelf, true);
  assert.equal(archivedStudentSelfPerms.canLeaveSelf, true);

  // Sole teacher cannot leave, co-teacher can leave voluntarily
  const soleTeacherSelfPerms = getMemberManagementPermissions({
    myRole: "TEACHER",
    myUserId: "t1",
    targetMember: teacherTarget,
    teacherCount: 1,
  });
  assert.equal(soleTeacherSelfPerms.canLeaveSelf, false);
  assert.ok(soleTeacherSelfPerms.noticeMessage);

  const coTeacherSelfPerms = getMemberManagementPermissions({
    myRole: "TEACHER",
    myUserId: "t1",
    targetMember: teacherTarget,
    teacherCount: 2,
  });
  assert.equal(coTeacherSelfPerms.canLeaveSelf, true);
});

test("Sub-cycle 2 source & deletion guards hold across MembersTab, modals, and services", () => {
  // Dead legacy files deleted
  assert.equal(
    fs.existsSync(
      path.resolve(MOBILE_ROOT, "src/screens/hub-detail/components/member-row.tsx"),
    ),
    false,
  );
  assert.equal(
    fs.existsSync(
      path.resolve(
        MOBILE_ROOT,
        "src/screens/hub-detail/components/manage-member-modal.tsx",
      ),
    ),
    false,
  );

  const hubServiceSrc = readMobileFile("src/services/hub-service.ts");
  assert.match(hubServiceSrc, /updateMemberRole[\s\S]*HUB_API_TIMEOUT_MS/);
  assert.match(hubServiceSrc, /removeMember[\s\S]*HUB_API_TIMEOUT_MS/);

  const membersTabSrc = readMobileFile("src/screens/hub-detail/tabs/MembersTab.tsx");
  assert.match(membersTabSrc, /useNetworkStatus/);
  assert.match(membersTabSrc, /inFlightRef/);
  assert.match(membersTabSrc, /router\.replace\("\/\(tabs\)\/hubs"\)/);
  assert.match(membersTabSrc, /initialNumToRender=\{10\}/);

  const modalSrc = readMobileFile(
    "src/screens/hub-detail/components/members/modal/ManageMemberModal.tsx",
  );
  assert.match(modalSrc, /ExpoStatusBar/);
  assert.match(modalSrc, /navigationBarTranslucent/);
  assert.equal(
    /import\s*\{[^}]*\bStatusBar\b[^}]*\}\s*from\s*["']react-native["']/.test(
      modalSrc,
    ),
    false,
  );

  const rowSrc = readMobileFile(
    "src/screens/hub-detail/components/members/MemberRowItem.tsx",
  );
  assert.match(rowSrc, /from "expo-image"/);

  const heroSrc = readMobileFile(
    "src/screens/hub-detail/components/members/modal/ProfileHeroCard.tsx",
  );
  assert.match(heroSrc, /from "expo-image"/);

  const destructiveSrc = readMobileFile(
    "src/screens/hub-detail/components/members/modal/MemberDestructiveAction.tsx",
  );
  assert.equal(/\bAlert\.alert\b/.test(destructiveSrc), false);
});

test("Batch 6 members mobile hardening: ManageMemberModal toast, status bar sync, clamped elevation, and ProfileDetailsGrid phone gate", () => {
  const modalSrc = readMobileFile(
    "src/screens/hub-detail/components/members/modal/ManageMemberModal.tsx",
  );
  assert.ok(modalSrc.includes("useModalStatusBar"));
  assert.ok(modalSrc.includes("<Toast config={toastConfig}"));
  assert.ok(modalSrc.includes("accessibilityViewIsModal={true}"));
  assert.ok(modalSrc.includes("elevation: 4"));
  assert.equal(modalSrc.includes("elevation: 6"), false);
  assert.ok(modalSrc.includes("canViewPhone={canViewPhone}"));

  const gridSrc = readMobileFile(
    "src/screens/hub-detail/components/members/modal/ProfileDetailsGrid.tsx",
  );
  assert.ok(gridSrc.includes("canViewPhone"));
});
