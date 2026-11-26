import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  JOIN_CODE_LENGTH,
  MAX_HUB_CREDIT,
  MAX_HUB_SEMESTER,
  canUserArchiveHub,
  canUserDeleteHub,
  canUserEditHub,
  canUserLeaveHub,
  classifyHubDetailError,
  formatAssessmentCountdown,
  normalizeJoinCodeInput,
  resolveHubDetailBackHref,
  resolveLeaveMembershipId,
  validateJoinCode,
} from "../src/features/hubs/hub-core-logic.ts";
import { normalizeSafeMeetUrl } from "../src/screens/schedule/schedule-logic.ts";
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
  assert.match(hubDetailSrc, /useMyHubsList\(!isAdmin\)/);
  assert.match(hubDetailSrc, /classifyHubDetailError/);
  assert.match(hubDetailSrc, /onToggleLive=\{handleToggleLive\}/);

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
