import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  deduplicateNotificationsById,
  formatNotificationDateSafe,
  getHubQueryKeysToInvalidateForRoute,
  getNotificationQueryKeysToInvalidate,
  isSafeToFlushNotificationNavigation,
  MAX_NOTIFICATION_PAGE,
  parseHubNotificationTarget,
  sanitizeNotificationRoute,
  shouldRetryNotificationQuery,
  shouldSyncRotatedDevicePushToken,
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
  const inboxConstantsSrc = readMobileFile("src/screens/notifications/constants.ts");
  const inboxStylesSrc = readMobileFile("src/screens/notifications/styles.ts");
  const inboxControllerSrc = readMobileFile(
    "src/screens/notifications/hooks/use-notifications-controller.ts",
  );
  const inboxCardSrc = readMobileFile(
    "src/screens/notifications/components/notification-card.tsx",
  );
  const inboxStatesSrc = readMobileFile(
    "src/screens/notifications/components/notifications-states.tsx",
  );
  assert.ok(inboxSrc.split(/\r?\n/).length <= 300);
  assert.match(inboxSrc, /ExpoStatusBar/);
  assert.match(inboxSrc, /NOTIFICATION_FLATLIST_WINDOWING/);
  assert.match(inboxSrc, /removeClippedSubviews=\{Platform\.OS === "android"\}/);
  assert.match(inboxControllerSrc, /sanitizeNotificationRoute/);
  assert.match(inboxControllerSrc, /navLockRef/);
  assert.equal(inboxControllerSrc.includes("await markRead.mutateAsync"), false);
  assert.match(inboxCardSrc, /formatNotificationDateSafe/);
  assert.match(inboxCardSrc, /<Pressable/);
  assert.match(inboxCardSrc, /android_ripple/);
  assert.match(inboxStatesSrc, /refreshErrorBanner/);
  assert.match(inboxStatesSrc, /offlineBanner/);
  assert.match(inboxStatesSrc, /footerRetryBtn/);
  assert.match(inboxConstantsSrc, /from "@\/theme\/colors"/);
  for (const modSrc of [
    inboxSrc,
    inboxConstantsSrc,
    inboxStylesSrc,
    inboxControllerSrc,
    inboxCardSrc,
    inboxStatesSrc,
  ]) {
    assert.equal(/#[0-9a-fA-F]{3,8}/.test(modSrc), false);
  }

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

test("Sub-cycle 2 cross-app deep-link cache invalidation, OAuth flush guard, retry suppression & source guards", () => {
  const sampleUuid = "11111111-1111-4111-8111-111111111111";

  assert.deepEqual(
    getNotificationQueryKeysToInvalidate(`/(tabs)/notices?noticeId=${sampleUuid}`),
    [["notices"], ["notice", sampleUuid]],
  );
  assert.deepEqual(
    getNotificationQueryKeysToInvalidate(`/(tabs)/forum/${sampleUuid}`),
    [["forumPosts"], ["forumPosts", "detail", sampleUuid]],
  );
  assert.deepEqual(
    getNotificationQueryKeysToInvalidate("/(tabs)/forum?section=MEMES"),
    [["memes"]],
  );
  assert.deepEqual(
    getNotificationQueryKeysToInvalidate(`/campus-hub/lost-found/${sampleUuid}`),
    [
      ["lostFound"],
      ["lostFound", "detail", sampleUuid],
      ["lostFound", "claims", sampleUuid],
    ],
  );
  assert.deepEqual(
    getNotificationQueryKeysToInvalidate(`/campus-hub/marketplace/${sampleUuid}`),
    [["marketplace"], ["marketplace", "post", sampleUuid]],
  );
  assert.deepEqual(getNotificationQueryKeysToInvalidate("https://evil.example/forum/1"), []);

  assert.equal(isSafeToFlushNotificationNavigation(["oauth", "google-drive"], true), false);
  assert.equal(MAX_NOTIFICATION_PAGE, 200);

  assert.equal(shouldRetryNotificationQuery(0, { code: "ERR_CANCELED" }), false);
  assert.equal(shouldRetryNotificationQuery(0, { name: "AbortError" }), false);
  assert.equal(shouldRetryNotificationQuery(0, { response: { status: 400 } }), false);
  assert.equal(shouldRetryNotificationQuery(0, { response: { status: 401 } }), false);
  assert.equal(shouldRetryNotificationQuery(0, { response: { status: 404 } }), false);
  assert.equal(shouldRetryNotificationQuery(0, { response: { status: 429 } }), false);
  assert.equal(shouldRetryNotificationQuery(0, { response: { status: 500 } }), true);
  assert.equal(shouldRetryNotificationQuery(1, { response: { status: 503 } }), true);
  assert.equal(shouldRetryNotificationQuery(2, { response: { status: 503 } }), false);

  const observerSrc = readMobileFile("src/features/notifications/useNotificationObserver.ts");
  assert.match(observerSrc, /addPushTokenListener/);
  assert.match(observerSrc, /AppState/);
  assert.match(observerSrc, /registerSessionCleanupListener/);
  assert.match(observerSrc, /getLastNotificationResponse/);

  const runtimeSrc = readMobileFile("src/services/notifications-runtime.ts");
  assert.match(runtimeSrc, /Platform\.OS === "web"/);

  const pushServiceSrc = readMobileFile("src/services/push-token.service.ts");
  assert.equal(pushServiceSrc.includes("FALLBACK_EAS_PROJECT_ID"), false);
  assert.match(pushServiceSrc, /PUSH_REGISTER_TIMEOUT_MS\s*=\s*45_000/);

  const notifServiceSrc = readMobileFile("src/services/notification-service.ts");
  assert.match(notifServiceSrc, /NOTIFICATION_TIMEOUT_MS\s*=\s*45_000/);
  assert.match(notifServiceSrc, /signal\?: AbortSignal/);
  assert.match(notifServiceSrc, /NOTIFICATION_UUID_PATTERN/);

  const hooksSrc = readMobileFile("src/features/notifications/useNotifications.ts");
  assert.match(hooksSrc, /MAX_NOTIFICATION_PAGE/);
  assert.match(hooksSrc, /shouldRetryNotificationQuery/);
  assert.match(hooksSrc, /refetchOnReconnect:\s*true/);
});

test("Sub-cycle 3 inbox auth gate, deduplication, WCAG contrast, Reduce Motion & lazy web Lottie guards", () => {
  const deduped = deduplicateNotificationsById([
    { items: [{ id: "n1" }, { id: "n2" }] },
    { items: [{ id: "n2" }, { id: "n3" }, { id: "" }] },
  ]);
  assert.deepEqual(
    deduped.map((item) => item.id),
    ["n1", "n2", "n3"],
  );

  const tabRouteSrc = readMobileFile("src/app/(tabs)/notifications.tsx");
  assert.match(tabRouteSrc, /useCurrentUser/);
  assert.match(tabRouteSrc, /isPending/);
  assert.match(tabRouteSrc, /!isAuthenticated/);
  assert.match(tabRouteSrc, /Redirect href="\/\(auth\)\/login"/);

  const constantsSrc = readMobileFile("src/screens/notifications/constants.ts");
  assert.match(constantsSrc, /timestamp:\s*colors\.slate500/);

  const bellSrc = readMobileFile("src/components/ui/notification-bell.tsx");
  assert.match(bellSrc, /colors\.semantic\.red\.accent/);
  assert.match(bellSrc, /isReduceMotionEnabled/);
  assert.match(bellSrc, /AnimatedCatBell/);
  assert.match(bellSrc, /tabular-nums/);
  assert.match(bellSrc, /navLockRef/);

  const catWebSrc = readMobileFile("src/components/ui/cat-lottie.web.tsx");
  assert.match(catWebSrc, /function getCatLottieJson/);
  assert.equal(
    catWebSrc.includes('const CAT_LOTTIE_JSON = JSON.stringify(require("@/assets/icons/cat.json"))'),
    false,
  );

  const hooksSrc = readMobileFile("src/features/notifications/useNotifications.ts");
  assert.match(hooksSrc, /useNetworkStatus/);
  assert.match(hooksSrc, /refetchInterval:\s*isOffline\s*\?\s*false\s*:\s*60_000/);

  const observerSrc = readMobileFile("src/features/notifications/useNotificationObserver.ts");
  assert.match(observerSrc, /!isPending\s*&&\s*!isAuthenticated/);
  assert.match(observerSrc, /segments\[0\]\s*===\s*"\(auth\)"/);
  assert.match(observerSrc, /markNotificationRead/);
  assert.match(observerSrc, /pendingNotificationIdRef/);
});

test("shouldSyncRotatedDevicePushToken prevents Android onDevicePushToken infinite loop", () => {
  // First emission establishes baseline without triggering a duplicate sync
  assert.deepEqual(shouldSyncRotatedDevicePushToken(null, "fcm-token-1"), {
    shouldSync: false,
    nextDeviceToken: "fcm-token-1",
  });

  // Re-emission of the same token is ignored
  assert.deepEqual(
    shouldSyncRotatedDevicePushToken("fcm-token-1", "  fcm-token-1  "),
    {
      shouldSync: false,
      nextDeviceToken: "fcm-token-1",
    },
  );

  // Genuine rotation to a new token triggers sync and updates baseline
  assert.deepEqual(
    shouldSyncRotatedDevicePushToken("fcm-token-1", "fcm-token-2"),
    {
      shouldSync: true,
      nextDeviceToken: "fcm-token-2",
    },
  );

  // Empty or non-string inputs are ignored while preserving baseline
  assert.deepEqual(shouldSyncRotatedDevicePushToken("fcm-token-2", "   "), {
    shouldSync: false,
    nextDeviceToken: "fcm-token-2",
  });
  assert.deepEqual(shouldSyncRotatedDevicePushToken("fcm-token-2", null), {
    shouldSync: false,
    nextDeviceToken: "fcm-token-2",
  });

  const observerSrc = readMobileFile("src/features/notifications/useNotificationObserver.ts");
  assert.match(observerSrc, /shouldSyncRotatedDevicePushToken/);
  assert.match(observerSrc, /devicePushToken,/);
  assert.match(observerSrc, /lastDevicePushTokenRef\.current = null/);

  const pushServiceSrc = readMobileFile("src/services/push-token.service.ts");
  assert.match(pushServiceSrc, /inFlightRegistration/);
  assert.match(pushServiceSrc, /isUnregistering/);
  assert.match(pushServiceSrc, /devicePushToken:\s*options\.devicePushToken/);
});
