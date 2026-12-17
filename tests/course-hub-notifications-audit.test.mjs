import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  formatNotificationDateSafe,
  getHubQueryKeysToInvalidateForRoute,
  isSafeToFlushNotificationNavigation,
  parseHubNotificationTarget,
  sanitizeNotificationRoute,
} from "../src/features/notifications/notification-logic.ts";
import {
  computeCatCloudBox,
  formatNotificationCount,
} from "../src/components/ui/notification-bell-logic.ts";

const MOBILE_ROOT = process.cwd();

function readMobileFile(relPath) {
  return fs.readFileSync(path.resolve(MOBILE_ROOT, relPath), "utf8");
}

test("sanitizeNotificationRoute allows valid internal routes and blocks unsafe targets", () => {
  assert.equal(
    sanitizeNotificationRoute("/hub/abc-123?tab=classwork&assessmentId=a1&fromNotification=true"),
    "/hub/abc-123?tab=classwork&assessmentId=a1&fromNotification=true",
  );
  assert.equal(sanitizeNotificationRoute("/(tabs)/notifications"), "/(tabs)/notifications");
  assert.equal(sanitizeNotificationRoute("/blood/req-1"), "/blood/req-1");
  assert.equal(sanitizeNotificationRoute("/campus-hub/lost-found/p1"), "/campus-hub/lost-found/p1");

  assert.equal(sanitizeNotificationRoute("https://evil.example"), null);
  assert.equal(sanitizeNotificationRoute("//evil.example/hub/1"), null);
  assert.equal(sanitizeNotificationRoute("/\\evil"), null);
  assert.equal(sanitizeNotificationRoute("/hub/../admin"), null);
  assert.equal(sanitizeNotificationRoute("/unknown/route"), null);
  assert.equal(sanitizeNotificationRoute("   "), null);
  assert.equal(sanitizeNotificationRoute(null), null);
});

test("parseHubNotificationTarget & getHubQueryKeysToInvalidateForRoute extract hub sub-keys", () => {
  const assessmentRoute =
    "/hub/hub-1?tab=classwork&assessmentId=ass-9&fromNotification=true";
  assert.deepEqual(parseHubNotificationTarget(assessmentRoute), {
    hubId: "hub-1",
    tab: "classwork",
    assessmentId: "ass-9",
    section: undefined,
  });
  assert.deepEqual(getHubQueryKeysToInvalidateForRoute(assessmentRoute), [
    ["myHubs"],
    ["hubDetails", "hub-1"],
    ["assessments", "hub-1"],
    ["submissions", "hub-1", "ass-9"],
  ]);

  const studentMatRoute =
    "/hub/hub-2?tab=materials&section=student&fromNotification=true";
  assert.deepEqual(parseHubNotificationTarget(studentMatRoute), {
    hubId: "hub-2",
    tab: "materials",
    assessmentId: undefined,
    section: "student",
  });
  assert.deepEqual(getHubQueryKeysToInvalidateForRoute(studentMatRoute), [
    ["myHubs"],
    ["hubDetails", "hub-2"],
    ["resources", "hub-2"],
  ]);

  assert.deepEqual(
    getHubQueryKeysToInvalidateForRoute("/hub/hub-3?tab=review&fromNotification=true"),
    [
      ["myHubs"],
      ["hubDetails", "hub-3"],
      ["reviews", "hub-3"],
    ],
  );
  assert.deepEqual(
    getHubQueryKeysToInvalidateForRoute("/hub/hub-4?tab=stream&fromNotification=true"),
    [
      ["myHubs"],
      ["hubDetails", "hub-4"],
      ["announcements", "hub-4"],
    ],
  );
  assert.deepEqual(parseHubNotificationTarget("/hub/hub-1/assessments"), null);
  assert.deepEqual(
    getHubQueryKeysToInvalidateForRoute("/hub/hub-5?tab=members&fromNotification=true"),
    [["myHubs"], ["hubDetails", "hub-5"]],
  );
  assert.deepEqual(parseHubNotificationTarget("/(tabs)/notices"), null);
  assert.deepEqual(getHubQueryKeysToInvalidateForRoute("/(tabs)/exams"), [["myHubs"]]);
});

test("isSafeToFlushNotificationNavigation & formatNotificationDateSafe handle auth states and bad dates", () => {
  assert.equal(isSafeToFlushNotificationNavigation(["(tabs)", "index"], true), true);
  assert.equal(isSafeToFlushNotificationNavigation(["hub", "123"], true), true);
  assert.equal(isSafeToFlushNotificationNavigation(["(auth)", "onboard"], true), false);
  assert.equal(isSafeToFlushNotificationNavigation(["index"], true), false);
  assert.equal(isSafeToFlushNotificationNavigation([], true), false);
  assert.equal(isSafeToFlushNotificationNavigation(["(tabs)"], false), false);

  assert.equal(formatNotificationDateSafe("not-a-date"), "");
  assert.equal(formatNotificationDateSafe(null), "");
  assert.notEqual(formatNotificationDateSafe("2026-11-29T12:00:00.000Z"), "");
});

test("Batch 7 Mobile notification observer, hooks, inbox UI & cross-hub wiring source guards", () => {
  const observerSrc = readMobileFile("src/features/notifications/useNotificationObserver.ts");
  assert.match(observerSrc, /isSafeToFlushNotificationNavigation\(segments,\s*isAuthenticated\)/);
  assert.match(observerSrc, /markNotificationResponseHandled/);
  assert.match(observerSrc, /sanitizeNotificationRoute/);
  assert.match(observerSrc, /getHubQueryKeysToInvalidateForRoute/);
  assert.equal(observerSrc.includes("invalidateScheduleIfRelevant(queryClient, rawRoute)"), false);

  const hooksSrc = readMobileFile("src/features/notifications/useNotifications.ts");
  assert.match(hooksSrc, /export const notificationKeys/);
  assert.match(hooksSrc, /onMutate:/);
  assert.match(hooksSrc, /onError:/);
  assert.match(hooksSrc, /onSettled:/);

  const inboxSrc = readMobileFile("src/screens/notifications/index.tsx");
  assert.match(inboxSrc, /ExpoStatusBar/);
  assert.match(inboxSrc, /sanitizeNotificationRoute/);
  assert.match(inboxSrc, /formatNotificationDateSafe/);
  assert.match(inboxSrc, /navLockRef/);
  assert.match(inboxSrc, /refreshErrorBanner/);
  assert.match(inboxSrc, /removeClippedSubviews=\{Platform\.OS === "android"\}/);
  assert.match(inboxSrc, /from "@\/theme\/colors"/);
  assert.equal(inboxSrc.includes("await markRead.mutateAsync"), false);
  assert.equal(/#[0-9a-fA-F]{3,8}/.test(inboxSrc), false);

  const bellSrc = readMobileFile("src/components/ui/notification-bell.tsx");
  assert.match(bellSrc, /from "@\/theme\/colors"/);
  assert.match(bellSrc, /minWidth:\s*44/);
  assert.match(bellSrc, /maxFontSizeMultiplier=\{1\.1\}/);
  assert.match(bellSrc, /<CatLottie/);
  assert.match(bellSrc, /useFocusEffect/);
  assert.match(bellSrc, /AppState/);
  assert.match(bellSrc, /computeCatCloudBox/);
  assert.match(bellSrc, /showZero:\s*true/);
  assert.equal(/#[0-9a-fA-F]{3,8}/.test(bellSrc), false);
  assert.equal(/:\s*any\b|\bas\s+any\b|\bas\s+unknown\b/.test(bellSrc), false);

  const catNativeSrc = readMobileFile("src/components/ui/cat-lottie.tsx");
  assert.match(catNativeSrc, /play\(0, CAT_TOTAL_FRAMES\)/);
  assert.match(catNativeSrc, /onAnimationFinish=\{handleFinish\}/);
  assert.match(catNativeSrc, /loop=\{false\}/);
  assert.equal(catNativeSrc.includes("createAnimatedComponent"), false);

  const catWebSrc = readMobileFile("src/components/ui/cat-lottie.web.tsx");
  assert.match(catWebSrc, /DotLottieReact/);
  assert.match(catWebSrc, /addEventListener\("frame"/);

  const pushServiceSrc = readMobileFile("src/services/push-token.service.ts");
  assert.match(pushServiceSrc, /Platform\.OS === "web"/);
  assert.match(pushServiceSrc, /resolveEasProjectId/);
  assert.match(pushServiceSrc, /lastRegisteredSync/);
  assert.match(pushServiceSrc, /colors\.semantic\.indigo\.solid/);

  const runtimeSrc = readMobileFile("src/services/notifications-runtime.ts");
  assert.equal(runtimeSrc.includes("notificationsModule!"), false);
  assert.equal(runtimeSrc.includes("shouldShowAlert"), false);

  const classworkTabSrc = readMobileFile("src/screens/hub-detail/tabs/ClassworkTab.tsx");
  assert.match(classworkTabSrc, /onClearInitialAssessment\?\.\(\)/);
  assert.match(classworkTabSrc, /Coursework Unavailable/);
  assert.equal(
    classworkTabSrc.includes('router.replace("/(tabs)/notifications")'),
    false,
  );

  const materialsTabSrc = readMobileFile("src/screens/hub-detail/tabs/MaterialsTab.tsx");
  assert.match(materialsTabSrc, /initialSection/);
  const materialsHookSrc = readMobileFile(
    "src/screens/hub-detail/components/materials/useMaterialsActions.ts",
  );
  assert.match(materialsHookSrc, /resolveInitialMaterialSection/);

  const useHubsSrc = readMobileFile("src/features/hubs/useHubs.ts");
  assert.match(useHubsSrc, /useDeleteHub[\s\S]*removeQueries\(\{\s*queryKey:\s*\["assessments", hubId\]/);
  assert.match(useHubsSrc, /useRemoveMember[\s\S]*isSelf/);
  assert.match(useHubsSrc, /useSubmitAssessment[\s\S]*queryKey:\s*\["myHubs"\]/);
});

test("Notification cat callout geometry centers inside Top 4 cloud and shows 0 when empty", () => {
  const box144 = computeCatCloudBox(144);
  const cx144 = box144.left + box144.width / 2;
  const cy144 = box144.top + box144.height / 2;
  assert.ok(Math.abs(cx144 - 57.66) < 0.1, `Expected cx ~57.66, got ${cx144}`);
  assert.ok(Math.abs(cy144 - 53.88) < 0.1, `Expected cy ~53.88, got ${cy144}`);
  assert.ok(box144.width > 35 && box144.height > 18);

  const box100 = computeCatCloudBox(100);
  const cx100 = box100.left + box100.width / 2;
  const cy100 = box100.top + box100.height / 2;
  assert.ok(Math.abs(cx100 / 100 - cx144 / 144) < 0.001);
  assert.ok(Math.abs(cy100 / 100 - cy144 / 144) < 0.001);

  assert.equal(formatNotificationCount(0, { showZero: true }), "0");
  assert.equal(formatNotificationCount(-3, { showZero: true }), "0");
  assert.equal(formatNotificationCount(0, { showZero: false }), null);
  assert.equal(formatNotificationCount(12, { showZero: true }), "12");
  assert.equal(formatNotificationCount(99, { showZero: true }), "99");
  assert.equal(formatNotificationCount(100, { showZero: true }), "99+");
});
