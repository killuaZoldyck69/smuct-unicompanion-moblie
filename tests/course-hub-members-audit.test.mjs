import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  computeMemberCounts,
  countDriveConnectedMembers,
  getMemberManagementPermissions,
  sortHubMembers,
} from "../src/screens/hub-detail/components/members/member-logic.ts";
import {
  isDialableEmail,
  joinMetaParts,
  normalizeTimeText,
  sanitizePhoneForDial,
  toConsultationRows,
} from "../src/screens/hub-detail/components/members/modal/profile-modal-logic.ts";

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
  assert.equal(countDriveConnectedMembers(undefined), 0);
  assert.equal(
    countDriveConnectedMembers([
      { id: "m1", role: "TEACHER", user: { googleDriveConnected: true } },
      { id: "m2", role: "STUDENT", user: { googleDriveConnected: false } },
      { id: "m3", role: "CR", user: { googleDriveConnected: true } },
    ]),
    2,
  );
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

test("Member profile modal helpers normalize consultation slots, phone, email, and meta text", () => {
  assert.equal(normalizeTimeText(" 10:00 am "), "10:00 AM");
  assert.equal(normalizeTimeText("01:00 PM"), "01:00 PM");
  assert.equal(normalizeTimeText(null), "");

  assert.deepEqual(
    toConsultationRows([
      { day: "Monday", startTime: "10:00 am", endTime: "12:00 pm" },
      { day: "Wednesday", startTime: "01:00 PM", endTime: "02:00 PM" },
      { day: "  ", startTime: "09:00 AM" },
      { day: "Friday", startTime: "03:00 pm" },
      { day: "Sunday" },
    ]),
    [
      { day: "Monday", time: "10:00 AM – 12:00 PM" },
      { day: "Wednesday", time: "01:00 PM – 02:00 PM" },
      { day: "Friday", time: "03:00 PM" },
      { day: "Sunday", time: "Time not set" },
    ],
  );
  assert.deepEqual(toConsultationRows(null), []);

  assert.equal(sanitizePhoneForDial("01310-568 085"), "01310568085");
  assert.equal(sanitizePhoneForDial("+880 1310 568085"), "+8801310568085");
  assert.equal(sanitizePhoneForDial("abc"), "");
  assert.equal(sanitizePhoneForDial(undefined), "");

  assert.equal(isDialableEmail("tousif.lavlu@smuct.ac.bd"), true);
  assert.equal(isDialableEmail("not an email"), false);
  assert.equal(isDialableEmail("user@smuct.ac.bd?subject=hi"), false);
  assert.equal(isDialableEmail("user@smuct.ac.bd#frag"), false);
  assert.equal(isDialableEmail("user@smuct.ac.bd\r\nbcc:x@y.com"), false);
  assert.equal(isDialableEmail(""), false);

  assert.equal(joinMetaParts(["Lecturer", " ", null, "CSE"]), "Lecturer · CSE");
});

test("Member profile modal redesign keeps grouped sections, contact actions, radio roles, and privacy gates", () => {
  const dir = "src/screens/hub-detail/components/members/modal";
  const gridSrc = readMobileFile(`${dir}/ProfileDetailsGrid.tsx`);
  for (const token of [
    'title="Academic info"',
    'title="Faculty info"',
    'title="Contact"',
    'title="Consultation hours"',
    "toConsultationRows(",
    "sanitizePhoneForDial(",
    "`mailto:${encodeURIComponent(email)}`",
    "`tel:${dialablePhone}`",
    "Clipboard.setStringAsync",
    "isTeacher || canViewPhone || Boolean(phone)",
    "parseOrdinalParts",
    "statTilesRow",
    '"SEMESTER"',
    '"BATCH"',
    '"SECTION"',
  ]) {
    assert.ok(gridSrc.includes(token), `Expected ${token} in ProfileDetailsGrid.tsx`);
  }
  assert.equal(gridSrc.includes("formatConsultationSlots"), false);

  const heroSrc = readMobileFile(`${dir}/ProfileHeroCard.tsx`);
  assert.ok(heroSrc.includes("joinMetaParts("));
  assert.ok(heroSrc.includes("roleMeta.badgeLabel"));
  assert.equal(heroSrc.includes('member.role !== "STUDENT"'), false);
  assert.equal(heroSrc.includes("formatSemester"), false);

  const listSrc = readMobileFile(`${dir}/ProfileInfoList.tsx`);
  assert.ok(listSrc.includes("minHeight: 56"));
  assert.ok(listSrc.includes("android_ripple="));
  assert.ok(listSrc.includes("hitSlop={6}"));

  const roleSrc = readMobileFile(`${dir}/RoleSelectorSection.tsx`);
  assert.ok(roleSrc.includes('accessibilityRole="radiogroup"'));
  assert.ok(roleSrc.includes('accessibilityRole="radio"'));
  assert.ok(roleSrc.includes("checked: isCurrent"));

  const modalSrc = readMobileFile(`${dir}/ManageMemberModal.tsx`);
  assert.ok(modalSrc.includes("maxWidth: 640"));
  assert.equal(modalSrc.includes("borderBottomColor: colors.slate100"), false);

  assert.ok(gridSrc.includes('title="Google Drive"'));
  assert.ok(gridSrc.includes("GoogleDriveAccountBanner"));
  assert.ok(heroSrc.includes("Drive Linked"));

  const rowSrc = readMobileFile(
    "src/screens/hub-detail/components/members/MemberRowItem.tsx",
  );
  assert.ok(rowSrc.includes("googleDriveEmail"));
  assert.ok(rowSrc.includes("Google Drive not linked"));

  const membersTabSrc = readMobileFile("src/screens/hub-detail/tabs/MembersTab.tsx");
  assert.ok(membersTabSrc.includes("selectedMemberId"));
  assert.ok(membersTabSrc.includes("countDriveConnectedMembers"));
  assert.ok(membersTabSrc.includes("scheduleSuccessToast"));
  assert.ok(membersTabSrc.includes("toastTimerRef"));
  assert.ok(membersTabSrc.includes("memberKeyExtractor"));
  assert.equal(membersTabSrc.includes("{selectedMember &&"), false);
  assert.equal(membersTabSrc.includes("offlineBanner"), false);

  assert.ok(modalSrc.includes("useStatusBarSyncedModalVisible"));
  assert.ok(modalSrc.includes("lastMemberRef"));
  assert.ok(modalSrc.includes("SelfDriveSyncedBody"));

  assert.equal(gridSrc.includes("useGoogleDrive"), false);
  assert.equal(gridSrc.includes("colors.semantic.emerald.accent"), false);

  assert.ok(rowSrc.includes("<Pressable"));
  assert.ok(rowSrc.includes("android_ripple="));
  assert.ok(rowSrc.includes("BENTO.amberSoft"));
  assert.equal(rowSrc.includes("colors.semantic.sky.accent"), false);

  const destructiveSrc = readMobileFile(`${dir}/MemberDestructiveAction.tsx`);
  assert.ok(destructiveSrc.includes("minHeight: 48"));
  assert.ok(destructiveSrc.includes("colors.semantic.rose.deep"));

  const statusCardSrc = readMobileFile(
    "src/screens/hub-detail/components/members/MemberStatusCard.tsx",
  );
  assert.ok(statusCardSrc.includes('flexWrap: "wrap"'));
  assert.ok(statusCardSrc.includes("tabular-nums"));

  const membersConstantsSrc = readMobileFile(
    "src/screens/hub-detail/components/members/constants.ts",
  );
  assert.equal(membersConstantsSrc.includes("formatSemester"), false);
  assert.equal(membersConstantsSrc.includes("colors.semantic.rose.solid"), false);

  const modalLogicSrc = readMobileFile(`${dir}/profile-modal-logic.ts`);
  assert.equal(modalLogicSrc.includes("formatBatchSection"), false);
});
