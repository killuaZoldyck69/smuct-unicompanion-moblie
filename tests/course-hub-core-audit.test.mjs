import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  HUB_MAX_ADMIN_PAGE,
  JOIN_CODE_LENGTH,
  MIN_HUB_CREDIT,
  MAX_HUB_CREDIT,
  MAX_HUB_ROOM_LENGTH,
  MAX_HUB_SCHEDULE_SLOTS,
  MAX_HUB_SEMESTER,
  canUserArchiveHub,
  canUserDeleteHub,
  canUserEditHub,
  canUserLeaveHub,
  classifyHubDetailError,
  formatAssessmentCountdown,
  isAssessmentCountdownDueSoon,
  isValidHubUuid,
  normalizeJoinCodeInput,
  resolveEffectiveClientHubRole,
  resolveHubDetailBackHref,
  resolveLeaveMembershipId,
  shouldRetryHubQuery,
  validateJoinCode,
} from "../src/features/hubs/hub-core-logic.ts";
import {
  MAX_HUB_MEET_URL_LENGTH,
  normalizeSafeMeetUrl,
} from "../src/screens/schedule/schedule-logic.ts";
import { normalizeSafeHttpUrl } from "../src/screens/profile/profile-form-logic.ts";

const MOBILE_ROOT = process.cwd();

function readMobileFile(relPath) {
  return fs.readFileSync(path.resolve(MOBILE_ROOT, relPath), "utf8");
}

test("Course Hub join code helpers normalize, upper-case, and enforce 6-char codes", () => {
  assert.equal(JOIN_CODE_LENGTH, 6);
  assert.equal(normalizeJoinCodeInput(" aB-12 x9z "), "AB12X9");
  assert.equal(validateJoinCode("   ").valid, false);
  assert.equal(validateJoinCode("AB12").valid, false);
  assert.deepEqual(validateJoinCode(" ab12cd "), {
    valid: true,
    code: "AB12CD",
  });
});

test("formatAssessmentCountdown computes overdue, same-day, tomorrow, and multi-day labels", () => {
  const now = new Date("2026-06-10T10:00:00.000Z");
  assert.equal(formatAssessmentCountdown("not-a-date", now), null);
  assert.equal(formatAssessmentCountdown(null, now), null);

  assert.deepEqual(
    formatAssessmentCountdown("2026-06-10T09:30:00.000Z", now),
    { label: "Past Due", daysLeft: 0, isDueToday: false, isOverdue: true },
  );
  assert.deepEqual(
    formatAssessmentCountdown("2026-06-10T10:30:00.000Z", now),
    { label: "Due Soon", daysLeft: 0, isDueToday: true, isOverdue: false },
  );
  assert.deepEqual(
    formatAssessmentCountdown("2026-06-10T13:00:00.000Z", now),
    { label: "3h left", daysLeft: 0, isDueToday: true, isOverdue: false },
  );
  assert.deepEqual(
    formatAssessmentCountdown("2026-06-11T16:00:00.000Z", now),
    { label: "Due Tomorrow", daysLeft: 1, isDueToday: false, isOverdue: false },
  );
  assert.deepEqual(
    formatAssessmentCountdown("2026-06-13T12:00:00.000Z", now),
    { label: "3d left", daysLeft: 3, isDueToday: false, isOverdue: false },
  );
});

test("Role capability guards match Course Hub lifecycle & moderation rules", () => {
  assert.equal(canUserArchiveHub("ADMIN", null), true);
  assert.equal(canUserArchiveHub("TEACHER", "TEACHER"), true);
  assert.equal(canUserArchiveHub("STUDENT", "CR"), true);
  assert.equal(canUserArchiveHub("STUDENT", "STUDENT"), false);

  assert.equal(canUserDeleteHub("ADMIN", null), true);
  assert.equal(canUserDeleteHub("TEACHER", "TEACHER"), true);
  assert.equal(canUserDeleteHub("STUDENT", "CR"), false);
  assert.equal(canUserDeleteHub("STUDENT", "STUDENT"), false);

  assert.equal(canUserEditHub("TEACHER", "TEACHER", false), true);
  assert.equal(canUserEditHub("STUDENT", "CR", false), true);
  assert.equal(canUserEditHub("TEACHER", "TEACHER", true), false);
  assert.equal(canUserEditHub("STUDENT", "CR", true), false);
  assert.equal(canUserEditHub("STUDENT", "STUDENT", false), false);

  assert.equal(canUserLeaveHub("TEACHER", "TEACHER", 1), false);
  assert.equal(canUserLeaveHub("TEACHER", "TEACHER", 2), true);
  assert.equal(canUserLeaveHub("STUDENT", "STUDENT", 1), true);
  assert.equal(canUserLeaveHub("ADMIN", null, 1), false);
});

test("resolveLeaveMembershipId and numeric hub edit constants behave accurately", () => {
  assert.equal(MIN_HUB_CREDIT, 0.5);
  assert.equal(MAX_HUB_CREDIT, 20);
  assert.equal(MAX_HUB_SEMESTER, 12);

  const members = [
    { id: "mem-1", userId: "user-1" },
    { id: "mem-2", user: { id: "user-2" } },
  ];
  assert.equal(resolveLeaveMembershipId(members, "user-1"), "mem-1");
  assert.equal(resolveLeaveMembershipId(members, "user-2"), "mem-2");
  assert.equal(resolveLeaveMembershipId(members, "missing"), null);
});

test("classifyHubDetailError distinguishes offline, 404, 403, network, and generic errors", () => {
  assert.equal(classifyHubDetailError(new Error("fail"), true).kind, "offline");
  assert.equal(
    classifyHubDetailError({ response: { status: 404 } }, false).kind,
    "not_found",
  );
  assert.equal(
    classifyHubDetailError(
      { response: { status: 403, data: { message: "Forbidden" } } },
      false,
    ).kind,
    "forbidden",
  );
  assert.equal(
    classifyHubDetailError({ code: "ERR_NETWORK", message: "Network Error" }, false)
      .kind,
    "network",
  );
});

test("URL helpers reject javascript:/data: payloads and accept safe https URLs", () => {
  assert.equal(normalizeSafeMeetUrl("javascript:alert(1)"), null);
  assert.equal(normalizeSafeMeetUrl("ftp://files.example.com"), null);
  assert.equal(
    normalizeSafeMeetUrl("meet.google.com/abc-defg-hij"),
    "https://meet.google.com/abc-defg-hij",
  );

  assert.equal(normalizeSafeHttpUrl(""), "");
  assert.equal(normalizeSafeHttpUrl("javascript:alert(1)"), null);
  assert.equal(
    normalizeSafeHttpUrl("https://linkedin.com/in/faculty"),
    "https://linkedin.com/in/faculty",
  );
});

test("Sub-cycle 1 source & deletion guards hold across routes, services, hooks, and UI", () => {
  for (const removedRel of [
    "src/screens/hubs/components/hub-card.tsx",
    "src/screens/hub-detail/components/live-class-banner.tsx",
    "src/screens/hub-detail/components/hub-confirm-modal.tsx",
  ]) {
    assert.equal(fs.existsSync(path.resolve(MOBILE_ROOT, removedRel)), false);
  }

  const hubServiceSrc = readMobileFile("src/services/hub-service.ts");
  assert.match(hubServiceSrc, /getMyHubsList/);
  assert.match(hubServiceSrc, /view:\s*"list"/);
  assert.equal(/\bgetAvailableTeachersAPI\b/.test(hubServiceSrc), false);

  const useHubsSrc = readMobileFile("src/features/hubs/useHubs.ts");
  assert.match(useHubsSrc, /export const useMyHubsList/);
  assert.match(useHubsSrc, /queryKey:\s*\["hubDetails", hubId\]/);
  assert.equal(/\buseAvailableTeachers\b/.test(useHubsSrc), false);

  assert.match(
    readMobileFile("src/app/(tabs)/hubs.tsx"),
    /<Redirect\s+href="\/\(tabs\)\/admin_course_hubs"/,
  );
  assert.match(
    readMobileFile("src/app/(tabs)/admin_course_hubs.tsx"),
    /<Redirect\s+href="\/\(tabs\)\/hubs"/,
  );
  assert.match(
    readMobileFile("src/app/hub/[id].tsx"),
    /<Redirect\s+href="\/\(tabs\)\/hubs"/,
  );

  const hubsSrc = readMobileFile("src/screens/hubs/index.tsx");
  assert.match(hubsSrc, /useMyHubsList\(!isAdmin\)/);
  assert.match(hubsSrc, /useNetworkStatus/);
  assert.match(hubsSrc, /ExpoStatusBar/);

  const courseCardSrc = readMobileFile(
    "src/screens/hubs/components/course-card.tsx",
  );
  assert.match(courseCardSrc, /useMinuteClock/);
  assert.equal(/\bsetInterval\b/.test(courseCardSrc), false);

  const adminSrc = readMobileFile("src/screens/admin-course-hubs/index.tsx");
  assert.match(adminSrc, /enabled:\s*isAuthenticated\s*&&\s*isAdmin/);
  assert.match(adminSrc, /useNetworkStatus/);

  const hubDetailSrc = readMobileFile("src/screens/hub-detail/index.tsx");
  const hubDetailControllerSrc = readMobileFile(
    "src/screens/hub-detail/useHubDetailController.ts",
  );
  assert.match(hubDetailSrc, /useHubDetailController/);
  assert.match(hubDetailSrc, /classifyHubDetailError/);
  assert.match(hubDetailSrc, /onToggleLive=\{handleToggleLive\}/);
  assert.match(hubDetailControllerSrc, /useMyHubsList\(!isAdmin\)/);

  const hubOptionsSrc = readMobileFile(
    "src/screens/hub-detail/components/hub-options-modal.tsx",
  );
  assert.match(hubOptionsSrc, /Admin Moderation Access/);
  assert.equal(/read-only observation/i.test(hubOptionsSrc), false);

  const classLinkSrc = readMobileFile(
    "src/screens/hub-detail/components/edit-class-link-modal.tsx",
  );
  assert.match(classLinkSrc, /onToggleLive/);
  assert.match(classLinkSrc, /normalizeSafeMeetUrl/);
});

test("Batch 2 hardening guards hold across forms, admin guard, skeletons, modals, and modular splits", () => {
  // B2-5 & B2-7: section clearing sends null and Create/Edit share 0.5..20 credit bounds
  const editHookSrc = readMobileFile(
    "src/screens/hub-detail/components/edit-hub/use-edit-hub.ts",
  );
  assert.match(editHookSrc, /parsedCredit < MIN_HUB_CREDIT \|\|\s*parsedCredit > MAX_HUB_CREDIT/);
  assert.match(editHookSrc, /section:\s*form\.section\.trim\(\)\s*\|\|\s*null/);

  const createUtilsSrc = readMobileFile(
    "src/screens/hubs/components/create-hub/utils.ts",
  );
  assert.match(createUtilsSrc, /credit < MIN_HUB_CREDIT \|\|\s*credit > MAX_HUB_CREDIT/);
  assert.match(createUtilsSrc, /semesterNumber > MAX_HUB_SEMESTER/);

  // B2-8 & B2-15: URL tab sync excludes activeTab feedback loop, JoinHubModal & useHubDetailController extracted
  const controllerSrc = readMobileFile(
    "src/screens/hub-detail/useHubDetailController.ts",
  );
  assert.match(controllerSrc, /\}, \[searchParams\.tab, searchParams\.assessmentId\]\);/);
  assert.match(controllerSrc, /actionInFlightRef/);
  assert.match(controllerSrc, /isExiting/);

  const hubsSrc = readMobileFile("src/screens/hubs/index.tsx");
  assert.match(hubsSrc, /<JoinHubModal/);
  assert.equal(fs.existsSync(path.resolve(MOBILE_ROOT, "src/screens/hubs/components/join-hub-modal.tsx")), true);

  // B2-9 & B2-10: hub-confirm-view uses theme tokens cleanly, EditClassLinkModal scrolls, CourseHubSkeleton uses insets
  const confirmViewSrc = readMobileFile(
    "src/screens/hub-detail/components/hub-confirm-view.tsx",
  );
  assert.match(confirmViewSrc, /from "@\/theme\/colors"/);
  assert.equal(/#[0-9a-fA-F]{3,8}/.test(confirmViewSrc), false);

  const classLinkSrc = readMobileFile(
    "src/screens/hub-detail/components/edit-class-link-modal.tsx",
  );
  assert.match(classLinkSrc, /<ScrollView/);

  const skeletonSrc = readMobileFile(
    "src/screens/hub-detail/components/course-hub-skeleton.tsx",
  );
  assert.match(skeletonSrc, /useSafeAreaInsets/);

  // B2-12: AdminCourseHubsScreen has defensive screen-level Redirect
  const adminSrc = readMobileFile("src/screens/admin-course-hubs/index.tsx");
  assert.match(adminSrc, /<Redirect href="\/\(tabs\)\/hubs" \/>/);

  // B2-13 & B2-14: no any casts on Batch 2 modal/create props and no dead teacher prop plumbing
  for (const rel of [
    "src/screens/hub-detail/components/hub-options-modal.tsx",
    "src/screens/hub-detail/components/hub-confirm-view.tsx",
    "src/screens/hubs/components/create-hub/types.ts",
    "src/screens/hubs/components/create-hub/components/InstructorSection.tsx",
  ]) {
    const src = readMobileFile(rel);
    assert.equal(/\bhubDetails\?:\s*any\b/.test(src), false, `Found hubDetails?: any in ${rel}`);
    assert.equal(/\bteachers\?:\s*any\[\]/.test(src), false, `Found teachers?: any[] in ${rel}`);
  }
});

test("resolveHubDetailBackHref returns users to Course Hubs instead of Home on <Slot /> root", () => {
  assert.equal(resolveHubDetailBackHref({}), "/(tabs)/hubs");
  assert.equal(
    resolveHubDetailBackHref({ isAdmin: false }),
    "/(tabs)/hubs",
  );
  assert.equal(
    resolveHubDetailBackHref({ isAdmin: true }),
    "/(tabs)/admin_course_hubs",
  );
  assert.equal(
    resolveHubDetailBackHref({ fromNotification: "true" }),
    "/(tabs)/notifications",
  );
  assert.equal(
    resolveHubDetailBackHref({ assessmentId: "assess-1", isAdmin: true }),
    "/(tabs)/notifications",
  );
});

test("Edit Course Hub supports collapsible Weekly Class Schedule and Term Examinations sections", () => {
  const modalSrc = readMobileFile(
    "src/screens/hub-detail/components/edit-hub/EditHubModal.tsx",
  );
  assert.match(modalSrc, /useState\(false\)/);
  assert.ok(modalSrc.includes("isScheduleExpanded"));
  assert.ok(modalSrc.includes("isExamsExpanded"));
  assert.ok(modalSrc.includes("onExpandSection: handleExpandSection"));
  assert.ok(modalSrc.includes("isExpanded={isScheduleExpanded}"));
  assert.ok(modalSrc.includes("isExpanded={isExamsExpanded}"));
  assert.ok(
    modalSrc.includes(
      "onToggleExpanded={() => setIsScheduleExpanded((prev) => !prev)}",
    ),
  );
  assert.ok(
    modalSrc.includes(
      "onToggleExpanded={() => setIsExamsExpanded((prev) => !prev)}",
    ),
  );

  const hookSrc = readMobileFile(
    "src/screens/hub-detail/components/edit-hub/use-edit-hub.ts",
  );
  assert.ok(hookSrc.includes('onExpandSection?.("schedule")'));
  assert.ok(hookSrc.includes('onExpandSection?.("exams")'));

  for (const relPath of [
    "src/screens/hub-detail/components/edit-hub/components/ScheduleSection.tsx",
    "src/screens/hub-detail/components/edit-hub/components/ExamsSection.tsx",
  ]) {
    const src = readMobileFile(relPath);
    assert.ok(src.includes("<Pressable"), `Expected Pressable header in ${relPath}`);
    assert.ok(
      src.includes("accessibilityState={{ expanded: isExpanded }}"),
      `Expected expanded a11y state in ${relPath}`,
    );
    assert.ok(
      src.includes('isExpanded ? "chevron-up" : "chevron-down"'),
      `Expected chevron indicator in ${relPath}`,
    );
    assert.ok(src.includes("android_ripple="), `Expected android_ripple in ${relPath}`);
    assert.ok(src.includes("borderless: false"), `Expected bounded ripple in ${relPath}`);
    assert.ok(src.includes("{isExpanded ? ("), `Expected collapsible body in ${relPath}`);
  }
});

test("Sub-cycle 2 mobile core hardening: UUID gate, effective role, retry policy, dueSoon, meetUrl, Admin DTO & form parity", () => {
  // isValidHubUuid & 400 error mapping
  assert.equal(isValidHubUuid("11111111-1111-4111-8111-111111111111"), true);
  assert.equal(isValidHubUuid("not-a-uuid"), false);
  assert.equal(isValidHubUuid(""), false);
  assert.equal(classifyHubDetailError({ response: { status: 400 } }, false).kind, "not_found");

  // resolveEffectiveClientHubRole mirrors backend verifyHubRole
  assert.equal(resolveEffectiveClientHubRole("STUDENT", "ADMIN", false), "ADMIN");
  assert.equal(resolveEffectiveClientHubRole("STUDENT", "TEACHER", false), "TEACHER");
  assert.equal(resolveEffectiveClientHubRole("STUDENT", "STUDENT", true), "CR");
  assert.equal(resolveEffectiveClientHubRole("TEACHER", "STUDENT", true), "TEACHER");
  assert.equal(resolveEffectiveClientHubRole(undefined, "STUDENT", false), "STUDENT");

  // shouldRetryHubQuery suppresses 4xx & ERR_CANCELED, retries 5xx up to 2 failures
  assert.equal(shouldRetryHubQuery(0, { response: { status: 403 } }), false);
  assert.equal(shouldRetryHubQuery(0, { response: { status: 404 } }), false);
  assert.equal(shouldRetryHubQuery(0, { code: "ERR_CANCELED" }), false);
  assert.equal(shouldRetryHubQuery(0, { response: { status: 503 } }), true);
  assert.equal(shouldRetryHubQuery(2, { response: { status: 503 } }), false);

  // isAssessmentCountdownDueSoon avoids matching 11h/12h/21h/22h
  assert.equal(isAssessmentCountdownDueSoon("Due Soon"), true);
  assert.equal(isAssessmentCountdownDueSoon("Past Due"), true);
  assert.equal(isAssessmentCountdownDueSoon("15m left"), true);
  assert.equal(isAssessmentCountdownDueSoon("1h left"), true);
  assert.equal(isAssessmentCountdownDueSoon("2h left"), true);
  assert.equal(isAssessmentCountdownDueSoon("11h left"), false);
  assert.equal(isAssessmentCountdownDueSoon("12h left"), false);
  assert.equal(isAssessmentCountdownDueSoon("21h left"), false);
  assert.equal(isAssessmentCountdownDueSoon("22h left"), false);

  // normalizeSafeMeetUrl blocks loopback/private IPs & oversized URLs
  assert.equal(MAX_HUB_MEET_URL_LENGTH, 500);
  assert.equal(normalizeSafeMeetUrl("https://meet.google.com/abc-defg-hij"), "https://meet.google.com/abc-defg-hij");
  assert.equal(normalizeSafeMeetUrl("http://localhost:3000/room"), null);
  assert.equal(normalizeSafeMeetUrl("http://127.0.0.1/room"), null);
  assert.equal(normalizeSafeMeetUrl("http://10.0.0.5/room"), null);
  assert.equal(normalizeSafeMeetUrl("http://192.168.1.20/room"), null);
  assert.equal(normalizeSafeMeetUrl("https://example.com/" + "a".repeat(500)), null);

  // Constants and contract checks
  assert.equal(MAX_HUB_SCHEDULE_SLOTS, 21);
  assert.equal(MAX_HUB_ROOM_LENGTH, 60);
  assert.equal(HUB_MAX_ADMIN_PAGE, 200);

  const adminDtoSrc = readMobileFile("src/services/admin-course-hubs.ts");
  assert.ok(adminDtoSrc.includes("export interface AdminCourseHubEntry"));
  assert.ok(adminDtoSrc.includes("resources?: number"));
  assert.equal(adminDtoSrc.includes("announcements?: number"), false);

  const createUtilsSrc = readMobileFile("src/screens/hubs/components/create-hub/utils.ts");
  assert.ok(createUtilsSrc.includes(".slice(0, 120)"));
  assert.ok(createUtilsSrc.includes("[^A-Za-z0-9\\s-]"));

  const editUtilsSrc = readMobileFile("src/screens/hub-detail/components/edit-hub/utils.ts");
  assert.ok(editUtilsSrc.includes("MAX_HUB_SCHEDULE_SLOTS"));
  assert.ok(editUtilsSrc.includes("MAX_HUB_ROOM_LENGTH"));
});
