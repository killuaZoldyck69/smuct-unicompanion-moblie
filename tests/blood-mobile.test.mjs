import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const ROOT = process.cwd();

function readMobileFile(relPath) {
  return fs.readFileSync(path.resolve(ROOT, relPath), "utf8");
}

function fileExists(relPath) {
  return fs.existsSync(path.resolve(ROOT, relPath));
}

function loadTsModule(relPath, customRequire) {
  const src = readMobileFile(relPath);
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  });
  const mod = { exports: {} };
  new Function("exports", "module", "require", outputText)(
    mod.exports,
    mod,
    customRequire ??
      ((id) => {
        throw new Error(`Unexpected import in ${relPath}: ${id}`);
      }),
  );
  return mod.exports;
}

const VALID_UUID = "11111111-1111-4111-8111-111111111111";
const VALID_UUID_2 = "22222222-2222-4222-8222-222222222222";

test("blood-logic validates UUIDs, image URLs, urgencies, query params, payloads, and counts", () => {
  const logic = loadTsModule("src/features/blood/blood-logic.ts");

  assert.equal(logic.isValidBloodUuid(VALID_UUID), true);
  assert.equal(logic.isValidBloodUuid("bad-id"), false);
  assert.equal(logic.isValidBloodUuid(null), false);

  assert.equal(
    logic.isSafeBloodImageUrl("https://res.cloudinary.com/demo/image/upload/avatar.jpg"),
    true,
  );
  assert.equal(logic.isSafeBloodImageUrl("http://res.cloudinary.com/a.jpg"), false);
  assert.equal(logic.isSafeBloodImageUrl("https://127.0.0.1/a.jpg"), false);
  assert.equal(logic.isSafeBloodImageUrl("https://192.168.1.5/a.jpg"), false);
  assert.equal(logic.isSafeBloodImageUrl("https://localhost/a.jpg"), false);
  assert.equal(logic.isSafeBloodImageUrl("https://user:pass@example.com/a.jpg"), false);

  assert.equal(logic.normalizeBloodUrgency("high"), "High");
  assert.equal(logic.normalizeBloodUrgency("  MEDIUM "), "Medium");
  assert.equal(logic.normalizeBloodUrgency("standard"), "Standard");
  assert.equal(logic.normalizeBloodUrgency("critical"), null);

  assert.deepEqual(
    logic.buildBloodFeedQueryParams({
      page: 999,
      limit: 500,
      search: "  Dhanmondi  ",
      bloodGroup: "o_positive",
      urgency: "medium",
      isFulfilled: "false",
      myPosts: true,
    }),
    {
      page: logic.BLOOD_LIMITS.maxPage,
      limit: logic.BLOOD_LIMITS.maxLimit,
      search: "Dhanmondi",
      bloodGroup: "O_POSITIVE",
      urgency: "Medium",
      isFulfilled: "false",
      myPosts: "true",
    },
  );

  assert.deepEqual(
    logic.buildBloodFeedQueryParams({
      bloodGroup: "ALL",
      urgency: "ALL",
      search: "   ",
      isFulfilled: "",
    }),
    {},
  );

  const payload = logic.buildCreateBloodPostPayload({
    patientName: "  Rahim\n  Uddin ",
    patientCondition: "  Emergency\tSurgery  ",
    bloodGroup: " ab_positive ",
    bagsNeeded: 99,
    location: "  Dhaka\nMedical  ",
    urgency: "medium",
    contactPhone: " 01700000000 ",
    details: "  Urgent B+ / AB+ platelets needed  ",
    hospitalName: " Dhaka  Medical  ",
    hospitalAddress: "  Bakshibazar, Dhaka ",
    latitude: 0,
    longitude: 0,
  });

  assert.deepEqual(payload, {
    patientName: "Rahim Uddin",
    patientCondition: "Emergency Surgery",
    bloodGroup: "AB_POSITIVE",
    bagsNeeded: logic.BLOOD_LIMITS.bagsMax,
    location: "Dhaka Medical",
    urgency: "Medium",
    contactPhone: "01700000000",
    details: "Urgent B+ / AB+ platelets needed",
    hospitalName: "Dhaka Medical",
    hospitalAddress: "Bakshibazar, Dhaka",
  });

  const payloadWithCoords = logic.buildCreateBloodPostPayload({
    patientName: "Karim Mia",
    patientCondition: "Dengue",
    bloodGroup: "O_POSITIVE",
    bagsNeeded: 2,
    location: "Uttara",
    urgency: "High",
    contactPhone: "01800000000",
    latitude: 23.8759,
    longitude: 90.3795,
  });
  assert.equal(payloadWithCoords.latitude, 23.8759);
  assert.equal(payloadWithCoords.longitude, 90.3795);

  assert.deepEqual(
    logic.deduplicateBloodPostsById([
      { posts: [{ id: VALID_UUID }, { id: VALID_UUID_2 }] },
      { posts: [{ id: VALID_UUID }, { id: "3" }] },
    ]),
    [{ id: VALID_UUID }, { id: VALID_UUID_2 }, { id: "3" }],
  );

  assert.deepEqual(
    logic.sanitizeBloodCounts({
      total: 10.9,
      active: -3,
      urgent: Number.NaN,
      fulfilled: 4,
    }),
    {
      total: 10,
      active: 0,
      urgent: 0,
      fulfilled: 4,
      myPosts: 0,
    },
  );
});

test("blood-logic detects UGC_TERMS_REQUIRED and extracts structured server errors", () => {
  const logic = loadTsModule("src/features/blood/blood-logic.ts");

  assert.equal(
    logic.isUgcTermsRequiredError({
      response: { status: 403, data: { code: "UGC_TERMS_REQUIRED" } },
    }),
    true,
  );
  assert.equal(
    logic.isUgcTermsRequiredError({
      response: { status: 403, data: { code: "FORBIDDEN" } },
    }),
    false,
  );

  assert.equal(
    logic.extractBloodErrorMessage({
      response: {
        status: 400,
        data: {
          errorSources: [{ message: "Invalid phone" }, { message: "Bags required" }],
        },
      },
    }),
    "Invalid phone. Bags required",
  );

  assert.equal(
    logic.extractBloodErrorMessage({ code: "ECONNABORTED" }),
    "Request timed out. Please try again shortly.",
  );
  assert.equal(
    logic.extractBloodErrorMessage({ message: "Network Error" }),
    "Cannot connect to server. Please check your network connection.",
  );
});

test("notification-logic invalidates bloodPosts list and detail queries for blood routes", () => {
  const notifLogic = loadTsModule("src/features/notifications/notification-logic.ts");

  assert.deepEqual(
    notifLogic.getHubQueryKeysToInvalidateForRoute(`/blood/${VALID_UUID}?from=notif`),
    [["bloodPosts"], ["bloodPosts", "detail", VALID_UUID]],
  );
  assert.deepEqual(
    notifLogic.getHubQueryKeysToInvalidateForRoute("/(tabs)/admin_blood"),
    [["bloodPosts"]],
  );
  assert.deepEqual(
    notifLogic.getHubQueryKeysToInvalidateForRoute("/(tabs)/blood"),
    [["bloodPosts"]],
  );
});

test("Sub-cycle 2 source guards: route guards, dead code removal, UGC & theme tokenization", () => {
  assert.equal(
    fileExists("src/screens/blood/components/blood-filter-pills.tsx"),
    false,
    "Dead blood-filter-pills.tsx should be deleted",
  );

  const cloudinarySrc = readMobileFile("src/services/cloudinary-service.ts");
  assert.equal(
    cloudinarySrc.includes("BLOOD:"),
    false,
    "Unused CLOUDINARY_FOLDERS.BLOOD should be removed",
  );

  const bloodServiceSrc = readMobileFile("src/services/blood-service.ts");
  assert.equal(bloodServiceSrc.includes("getBloodFeedAPI"), false);
  assert.equal(bloodServiceSrc.includes("getBloodFeed ="), false);
  assert.equal(bloodServiceSrc.includes("assertValidBloodId"), true);
  assert.equal(bloodServiceSrc.includes("reportBloodPost"), true);

  const useBloodSrc = readMobileFile("src/features/blood/useBlood.ts");
  assert.equal(useBloodSrc.includes("export function useBloodFeed"), false);
  assert.equal(useBloodSrc.includes("useReportBloodPost"), true);
  assert.equal(useBloodSrc.includes("removeBloodPostFromFeedCaches"), true);
  assert.equal(useBloodSrc.includes("refetchOnReconnect: true"), true);

  const typesSrc = readMobileFile("src/features/blood/types.ts");
  assert.equal(typesSrc.includes("studentId"), false);
  assert.equal(typesSrc.includes("canContact"), true);

  const adminBloodRouteSrc = readMobileFile("src/app/(tabs)/admin_blood.tsx");
  assert.equal(adminBloodRouteSrc.includes("useCurrentUser"), true);
  assert.equal(adminBloodRouteSrc.includes("forceAdmin"), false);
  assert.equal(adminBloodRouteSrc.includes("<Redirect"), true);

  const bloodRouteSrc = readMobileFile("src/app/(tabs)/blood.tsx");
  assert.equal(bloodRouteSrc.includes("useCurrentUser"), true);
  assert.equal(bloodRouteSrc.includes("<Redirect"), true);

  const adminAidSrc = readMobileFile("src/app/admin/aid.tsx");
  assert.equal(adminAidSrc.includes("useCurrentUser"), true);
  assert.equal(adminAidSrc.includes("<Redirect"), true);

  const bloodScreenSrc = readMobileFile("src/screens/blood/index.tsx");
  assert.equal(bloodScreenSrc.includes("forceAdmin"), false);
  assert.equal(bloodScreenSrc.includes("UgcReportModal"), true);
  assert.equal(bloodScreenSrc.includes("UgcGuidelinesModal"), true);
  assert.equal(bloodScreenSrc.includes("windowSize={5}"), true);

  const cardSrc = readMobileFile("src/screens/blood/components/blood-post-card.tsx");
  assert.equal(cardSrc.includes('from "expo-image"'), true);
  assert.equal(cardSrc.includes('cachePolicy="memory-disk"'), true);
  assert.equal(cardSrc.includes("isSafeBloodImageUrl"), true);
  assert.equal(cardSrc.includes("onReport"), true);

  const filterModalSrc = readMobileFile("src/screens/blood/components/blood-filter-modal.tsx");
  assert.equal(filterModalSrc.includes('"Medium"'), true);
  assert.equal(filterModalSrc.includes("useModalStatusBar"), true);

  const ugcFiles = [
    "src/services/ugc-service.ts",
    "src/features/ugc/useUgcModeration.ts",
    "src/screens/forum/components/ugc/ugc-report-modal.tsx",
    "src/screens/forum/components/ugc/moderation-report-card.tsx",
    "src/screens/forum/components/ugc/admin-moderation-modal.tsx",
  ];
  for (const relPath of ugcFiles) {
    assert.equal(
      readMobileFile(relPath).includes("BLOOD_POST"),
      true,
      `${relPath} should integrate BLOOD_POST`,
    );
  }

  const colorTokenizedFiles = [
    "src/app/admin/aid.tsx",
    "src/app/(tabs)/blood.tsx",
    "src/app/(tabs)/admin_blood.tsx",
    "src/screens/blood/constants.ts",
    "src/screens/blood/index.tsx",
    "src/screens/blood/components/blood-status-banners.tsx",
    "src/screens/blood/components/blood-post-card.tsx",
    "src/screens/blood/components/blood-hero-card.tsx",
    "src/screens/blood/components/blood-filter-modal.tsx",
    "src/screens/blood/components/blood-states.tsx",
  ];

  const rawColorRegex = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/;
  for (const relPath of colorTokenizedFiles) {
    const content = readMobileFile(relPath);
    assert.equal(
      rawColorRegex.test(content),
      false,
      `${relPath} should not contain raw hex or rgb/rgba literals`,
    );
  }
});

test("blood-service validates UUIDs, forwards AbortSignal/timeout, rejects malformed payloads, and clamps report details (S2, Q3)", async () => {
  const bloodLogic = loadTsModule("src/features/blood/blood-logic.ts");
  const apiCalls = [];
  let nextResponse = { data: { data: [], meta: {} } };

  const fakeApi = {
    async get(url, config) {
      apiCalls.push({ method: "GET", url, config });
      return nextResponse;
    },
    async post(url, body, config) {
      apiCalls.push({ method: "POST", url, body, config });
      return nextResponse;
    },
    async patch(url, body, config) {
      apiCalls.push({ method: "PATCH", url, body, config });
      return nextResponse;
    },
    async delete(url, config) {
      apiCalls.push({ method: "DELETE", url, config });
      return nextResponse;
    },
  };

  const service = loadTsModule("src/services/blood-service.ts", (id) => {
    if (id === "./api") return { __esModule: true, default: fakeApi };
    if (id === "@/features/blood/blood-logic") return bloodLogic;
    throw new Error(`Unexpected import: ${id}`);
  });

  const controller = new AbortController();
  nextResponse = {
    data: {
      data: [{ id: VALID_UUID, patientName: "Rahim" }],
      meta: {
        page: 1,
        limit: 15,
        total: 1,
        totalPages: 1,
        hasMore: false,
        counts: { total: 1, active: 1, urgent: 0, fulfilled: 0, myPosts: 1 },
      },
    },
  };
  const feedRes = await service.getBloodFeedPaginated(
    { search: "DMCH", urgency: "medium" },
    controller.signal,
  );
  assert.equal(feedRes.posts.length, 1);
  assert.equal(apiCalls[0].config.signal, controller.signal);
  assert.equal(apiCalls[0].config.timeout, bloodLogic.BLOOD_LIMITS.requestTimeoutMs);
  assert.deepEqual(apiCalls[0].config.params, { search: "DMCH", urgency: "Medium" });

  nextResponse = { data: { unexpected: true } };
  await assert.rejects(
    () => service.getBloodFeedPaginated(),
    /Invalid blood feed response\./,
  );

  await assert.rejects(
    () => service.getBloodPostById("not-a-uuid"),
    /Invalid blood request ID format\./,
  );
  await assert.rejects(
    () => service.resolveBloodPost("bad"),
    /Invalid blood request ID format\./,
  );
  await assert.rejects(
    () => service.deleteBloodPost("bad"),
    /Invalid blood request ID format\./,
  );
  await assert.rejects(
    () => service.reportBloodPost("bad", { reason: "SPAM" }),
    /Invalid blood request ID format\./,
  );

  const overlongDetails = `  ${"x".repeat(600)}  `;
  nextResponse = { data: { data: { reportId: VALID_UUID_2, autoHidden: false } } };
  const reportRes = await service.reportBloodPost(VALID_UUID, {
    reason: "SPAM",
    details: overlongDetails,
  });
  assert.equal(reportRes.reportId, VALID_UUID_2);
  const lastPostCall = apiCalls[apiCalls.length - 1];
  assert.equal(lastPostCall.url, `/blood/${VALID_UUID}/reports`);
  assert.equal(lastPostCall.body.details.length, bloodLogic.BLOOD_LIMITS.messageMax);

  nextResponse = { data: { ok: true } };
  await assert.rejects(
    () => service.reportBloodPost(VALID_UUID, { reason: "SPAM" }),
    /Invalid server response\./,
  );
});

test("removeBloodPostFromFeedCaches removes target post while preserving unaffected page references (S3, Q3)", () => {
  const bloodLogic = loadTsModule("src/features/blood/blood-logic.ts");
  const useBloodMod = loadTsModule("src/features/blood/useBlood.ts", (id) => {
    if (id === "@tanstack/react-query") {
      return {
        keepPreviousData: () => undefined,
        useInfiniteQuery: () => undefined,
        useMutation: () => undefined,
        useQuery: () => undefined,
        useQueryClient: () => undefined,
      };
    }
    if (id === "@/services/blood-service") return {};
    if (id === "./blood-logic") return bloodLogic;
    throw new Error(`Unexpected import: ${id}`);
  });

  const page1 = { posts: [{ id: VALID_UUID }, { id: VALID_UUID_2 }], meta: {} };
  const page2 = { posts: [{ id: "33333333-3333-4333-8333-333333333333" }], meta: {} };
  let cacheValue = { pages: [page1, page2], pageParams: [1, 2] };

  const fakeQueryClient = {
    setQueriesData(_filter, updater) {
      cacheValue = updater(cacheValue);
    },
  };

  useBloodMod.removeBloodPostFromFeedCaches(fakeQueryClient, VALID_UUID);
  assert.deepEqual(cacheValue.pages[0].posts, [{ id: VALID_UUID_2 }]);
  assert.equal(cacheValue.pages[1], page2, "Unaffected page reference should be preserved");

  const snapshotBeforeNoop = cacheValue;
  useBloodMod.removeBloodPostFromFeedCaches(fakeQueryClient, "44444444-4444-4444-8444-444444444444");
  assert.equal(cacheValue, snapshotBeforeNoop, "No-op eviction should preserve cache identity");
});

test("Sub-cycle 2 multi-lens remediation guards (S1-S4, U1-U3, Q1-Q2)", () => {
  const ugcReportSrc = readMobileFile("src/screens/forum/components/ugc/ugc-report-modal.tsx");
  assert.equal(ugcReportSrc.includes("<Toast config={toastConfig}"), true);

  const ugcGuidelinesSrc = readMobileFile("src/screens/forum/components/ugc/ugc-guidelines-modal.tsx");
  assert.equal(ugcGuidelinesSrc.includes("<Toast config={toastConfig}"), true);

  const adminModSrc = readMobileFile("src/screens/forum/components/ugc/admin-moderation-modal.tsx");
  assert.equal(adminModSrc.includes("isValidBloodUuid(postId)"), true);
  assert.equal(adminModSrc.includes("`/blood/${postId}?from=admin` as any"), false);

  const useBloodSrc = readMobileFile("src/features/blood/useBlood.ts");
  assert.equal(useBloodSrc.includes("removeBloodPostFromFeedCaches(queryClient, id)"), true);

  const controllerSrc = readMobileFile("src/screens/blood/hooks/use-blood-controller.ts");
  assert.equal(controllerSrc.includes("EMPTY_BLOOD_COUNTS"), true);
  assert.equal(controllerSrc.includes("fromGuidelinesRetry"), true);
  assert.equal(controllerSrc.includes("handleCloseGuidelines"), true);
  assert.equal(controllerSrc.includes("statusCode === 409"), true);
  assert.equal(controllerSrc.includes("isPlaceholderData"), true);

  const screenSrc = readMobileFile("src/screens/blood/index.tsx");
  assert.equal(screenSrc.includes("{isFilterModalVisible && ("), false);
  assert.equal(screenSrc.includes("onPressPledge="), false);
  const filterModalUsageMatch = screenSrc.match(/<BloodFilterModal[\s\S]*?\/>/);
  assert.ok(filterModalUsageMatch, "BloodFilterModal should be rendered in Blood screen");
  assert.equal(filterModalUsageMatch[0].includes("onReset"), false);
  assert.equal(screenSrc.includes("handleHeroStatPress"), true);
  assert.equal(screenSrc.includes("handleEndReached"), true);

  const filterModalSrc = readMobileFile("src/screens/blood/components/blood-filter-modal.tsx");
  assert.equal(filterModalSrc.includes("onReset:"), false);
  assert.equal(filterModalSrc.includes("maxWidth: BLOOD_THEME.contentMaxWidth"), true);

  const heroSrc = readMobileFile("src/screens/blood/components/blood-hero-card.tsx");
  assert.equal(heroSrc.includes('accessibilityRole="summary"'), false);
  assert.equal(heroSrc.includes("onPressPledge"), false);

  const cardSrc = readMobileFile("src/screens/blood/components/blood-post-card.tsx");
  assert.equal(cardSrc.includes("mediumBadge"), true);
  assert.equal(cardSrc.includes("MEDIUM"), true);

  const aidSrc = readMobileFile("src/app/admin/aid.tsx");
  assert.equal(aidSrc.includes("maxWidth: 780"), true);
  assert.equal(aidSrc.includes('flexWrap: "wrap"'), true);

  const constantsSrc = readMobileFile("src/screens/blood/constants.ts");
  assert.equal(constantsSrc.includes("colors.semantic.rose.alpha08"), true);
});

