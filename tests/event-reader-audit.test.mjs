import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const ROOT = process.cwd();

function readMobileFile(relPath) {
  return fs.readFileSync(path.resolve(ROOT, relPath), "utf8");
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

test("event-logic normalizes tabs/categories, classifies Dhaka days, preserves literal `<`, and builds bounded query params", () => {
  const noticeLogic = loadTsModule("src/features/notices/notice-logic.ts");
  const logic = loadTsModule("src/features/events/event-logic.ts", (id) => {
    if (id === "@/features/notices/notice-logic") return noticeLogic;
    throw new Error(`Unexpected import: ${id}`);
  });

  assert.equal(logic.normalizeEventTabParam("TODAY"), "today");
  assert.equal(logic.normalizeEventTabParam("invalid"), "upcoming");
  assert.equal(logic.normalizeEventCategoryParam(" tech "), "TECH");
  assert.equal(logic.normalizeEventCategoryParam("unknown"), "ALL");
  assert.equal(logic.normalizeEventCategory("workshop"), "WORKSHOP");
  assert.equal(logic.normalizeEventCategory("unknown"), "GENERAL");

  assert.equal(logic.isValidEventUuid(VALID_UUID), true);
  assert.equal(logic.isValidEventUuid("bad-id"), false);

  // Dhaka midnight boundary: 2026-12-07 00:30 BDT == 2026-12-06 18:30Z
  const dhakaNow = new Date("2026-12-06T18:30:00.000Z");
  assert.deepEqual(
    logic.classifyEventStatusInDhaka("2026-12-06T17:59:00.000Z", dhakaNow),
    { isToday: false, isPast: true, isValid: true },
  );
  assert.deepEqual(
    logic.classifyEventStatusInDhaka("2026-12-06T18:00:00.000Z", dhakaNow),
    { isToday: true, isPast: false, isValid: true },
  );
  assert.deepEqual(
    logic.classifyEventStatusInDhaka("2026-12-08T04:00:00.000Z", dhakaNow),
    { isToday: false, isPast: false, isValid: true },
  );
  assert.deepEqual(logic.classifyEventStatusInDhaka("not-a-date", dhakaNow), {
    isToday: false,
    isPast: false,
    isValid: false,
  });

  // Literal `<` preservation
  assert.equal(
    logic.extractPlainTextForEventCopyShare(
      "<p>Entry fee &lt; 200 BDT for CGPA < 3.50 &amp; clubs</p>",
    ),
    "Entry fee < 200 BDT for CGPA < 3.50 & clubs",
  );

  // Query bounds & clamping
  const built = logic.buildEventsQueryParams({
    page: 999,
    limit: 200,
    tab: "past",
    category: "  sports ",
    search: `  ${"a".repeat(150)}  `,
  });
  assert.equal(built.page, 200);
  assert.equal(built.limit, 50);
  assert.equal(built.tab, "past");
  assert.equal(built.category, "SPORTS");
  assert.equal(built.search.length, 100);

  // Deduplication
  const deduped = logic.deduplicateEventsById([
    { id: VALID_UUID, title: "First" },
    { id: VALID_UUID, title: "Duplicate" },
    { id: VALID_UUID_2, title: "Second" },
  ]);
  assert.equal(deduped.length, 2);
  assert.equal(deduped[0].title, "First");
});

test("pure Asia/Dhaka UTC+6 formatters and bounded Google Calendar URL builder behave deterministically", () => {
  const noticeLogic = loadTsModule("src/features/notices/notice-logic.ts");
  const logic = loadTsModule("src/features/events/event-logic.ts", (id) => {
    if (id === "@/features/notices/notice-logic") return noticeLogic;
    throw new Error(`Unexpected import: ${id}`);
  });

  // 2026-12-06T18:00:00.000Z === 2026-12-07 00:00 Asia/Dhaka (Monday)
  assert.equal(
    logic.formatEventDateInDhaka("2026-12-06T18:00:00.000Z"),
    "Dec 7, 2026",
  );
  assert.equal(
    logic.formatEventDateInDhaka("2026-12-06T18:00:00.000Z", "longWithWeekday"),
    "Monday, December 7, 2026",
  );
  assert.deepEqual(
    logic.formatEventFullDateInDhaka("2026-12-06T18:00:00.000Z"),
    { dayMonthYear: "7 December, 2026", weekdayText: "Monday" },
  );
  assert.deepEqual(
    logic.getEventDateComponentsInDhaka("2026-12-06T18:00:00.000Z"),
    { month: "DEC", dayNumber: "07", weekday: "Mon" },
  );
  assert.equal(
    logic.formatEventTimeInDhaka("2026-12-06T18:00:00.000Z"),
    "12:00 AM",
  );

  // 2026-12-07T06:30:00.000Z === 2026-12-07 12:30 PM Asia/Dhaka
  assert.equal(
    logic.formatEventTimeInDhaka("2026-12-07T06:30:00.000Z"),
    "12:30 PM",
  );
  // 2026-12-07T09:05:00.000Z === 2026-12-07 3:05 PM Asia/Dhaka
  assert.equal(
    logic.formatEventTimeInDhaka("2026-12-07T09:05:00.000Z"),
    "3:05 PM",
  );

  // Invalid date fallbacks
  assert.equal(logic.formatEventDateInDhaka("invalid"), "TBA");
  assert.deepEqual(logic.formatEventFullDateInDhaka(null), {
    dayMonthYear: "Date TBA",
    weekdayText: "TBA",
  });
  assert.deepEqual(logic.getEventDateComponentsInDhaka(undefined), {
    month: "TBA",
    dayNumber: "--",
    weekday: "---",
  });
  assert.equal(logic.formatEventTimeInDhaka("invalid"), "TBA");

  // Google Calendar URL builder: valid shape, 1-hour duration, HTML stripping & truncation
  const longDesc = `<p>${"x".repeat(1000)}</p>`;
  const gcalUrl = logic.buildGoogleCalendarEventUrl({
    title: "Annual Tech Fest",
    location: "Main Auditorium",
    description: longDesc,
    eventDate: "2026-12-07T09:00:00.000Z",
  });
  assert.ok(gcalUrl);
  const parsedUrl = new URL(gcalUrl);
  assert.equal(parsedUrl.origin, "https://calendar.google.com");
  assert.equal(parsedUrl.searchParams.get("action"), "TEMPLATE");
  assert.equal(parsedUrl.searchParams.get("text"), "Annual Tech Fest");
  assert.equal(
    parsedUrl.searchParams.get("dates"),
    "20261207T090000Z/20261207T100000Z",
  );
  assert.equal(parsedUrl.searchParams.get("location"), "Main Auditorium");
  const detailsParam = parsedUrl.searchParams.get("details") ?? "";
  assert.ok(detailsParam.includes("Main Auditorium"));
  assert.ok(detailsParam.includes("…"));
  const descSection = detailsParam.split("\n\n")[1] ?? "";
  assert.equal(descSection.length, logic.EVENT_CALENDAR_DESCRIPTION_MAX_LENGTH);

  assert.equal(
    logic.buildGoogleCalendarEventUrl({
      title: "Bad Date",
      eventDate: "not-a-date",
    }),
    null,
  );
});

test("notification-logic invalidates campusEvents & campusEvent caches on /events routes", () => {
  const notifLogic = loadTsModule("src/features/notifications/notification-logic.ts");

  assert.deepEqual(
    notifLogic.getHubQueryKeysToInvalidateForRoute("/(tabs)/events"),
    [["campusEvents"]],
  );
  assert.deepEqual(
    notifLogic.getHubQueryKeysToInvalidateForRoute(
      `/(tabs)/events?eventId=${VALID_UUID}`,
    ),
    [["campusEvents"], ["campusEvent", VALID_UUID]],
  );
  assert.deepEqual(
    notifLogic.getHubQueryKeysToInvalidateForRoute(
      "/(tabs)/events?eventId=invalid-id",
    ),
    [["campusEvents"]],
  );
});

test("event-service validates payloads, rejects non-UUIDs, enforces 45s timeout + AbortSignal, and omits removed endpoint", async () => {
  const logic = loadTsModule("src/features/events/event-logic.ts", (id) => {
    if (id === "@/features/notices/notice-logic") {
      return loadTsModule("src/features/notices/notice-logic.ts");
    }
    throw new Error(`Unexpected import: ${id}`);
  });

  const capturedCalls = [];
  const fakeApi = {
    get: async (url, config) => {
      capturedCalls.push({ method: "GET", url, config });
      if (url === "/events") {
        return {
          data: {
            data: {
              items: [{ id: VALID_UUID, title: "Tech Fest" }],
              pagination: { page: 1, limit: 10, totalCount: 1, totalPages: 1, hasNextPage: false, hasPrevPage: false, nextPage: null },
              counts: { upcoming: 1, today: 0, past: 0, all: 1 },
              nextUpcomingEvent: null,
            },
          },
        };
      }
      return { data: { data: { id: VALID_UUID, title: "Tech Fest" } } };
    },
    post: async (url, _body, config) => {
      capturedCalls.push({ method: "POST", url, config });
      return { data: { data: { isInterested: true, interestedCount: 5 } } };
    },
    patch: async () => ({ data: { data: {} } }),
    delete: async () => ({ data: {} }),
  };

  const service = loadTsModule("src/services/event-service.ts", (id) => {
    if (id === "./api") return fakeApi;
    if (id === "@/features/events/event-logic") return logic;
    throw new Error(`Unexpected import: ${id}`);
  });

  assert.equal("getEventInterestedAPI" in service, false);
  assert.equal("getEventsAPI" in service, false);

  const ac = new AbortController();
  const list = await service.getCampusEventsPaginated(
    { page: 1, limit: 10, tab: "upcoming" },
    ac.signal,
  );
  assert.equal(list.items.length, 1);
  assert.equal(capturedCalls[0].config.timeout, 45_000);
  assert.equal(capturedCalls[0].config.signal, ac.signal);

  await assert.rejects(() => service.getEventById("not-a-uuid"), /Invalid event ID/);
  await assert.rejects(() => service.toggleEventInterested("bad"), /Invalid event ID/);
});

test("Sub-cycle 2 security, routing, offline, tokenization, and modal parity guards hold", () => {
  assert.equal(
    fs.existsSync(
      path.resolve(ROOT, "src/screens/events/components/event-hero-card.tsx"),
    ),
    false,
  );

  const legacyRoute = readMobileFile("src/app/events.tsx");
  const adminRoute = readMobileFile("src/app/admin/events.tsx");
  assert.ok(legacyRoute.includes("useLocalSearchParams"));
  assert.ok(adminRoute.includes("useLocalSearchParams"));

  const screenSrc = readMobileFile("src/screens/events/index.tsx");
  assert.ok(!screenSrc.includes("forceAdmin"));
  assert.ok(screenSrc.includes("<ExpoStatusBar style=\"dark\" />"));
  assert.ok(screenSrc.includes("maxLength={EVENT_SEARCH_MAX_LENGTH}"));
  assert.ok(screenSrc.includes('keyboardDismissMode="on-drag"'));
  assert.ok(!/:\s*any\b|\bas\s+any\b/.test(screenSrc));

  const screenStylesSrc = readMobileFile(
    "src/screens/events/events-screen-styles.ts",
  );
  assert.ok(screenStylesSrc.includes("maxWidth: 780"));
  assert.ok(!/:\s*any\b|\bas\s+any\b/.test(screenStylesSrc));

  const utilsSrc = readMobileFile("src/screens/events/utils.ts");
  assert.ok(!utilsSrc.includes("toLocaleDateString"));
  assert.ok(!utilsSrc.includes("toLocaleTimeString"));
  assert.ok(!utilsSrc.includes("getEventTimestamp"));

  const controllerSrc = readMobileFile(
    "src/screens/events/hooks/use-events-controller.ts",
  );
  assert.ok(controllerSrc.includes("useNetworkStatus"));
  assert.ok(controllerSrc.includes("useCampusEventById"));
  assert.ok(controllerSrc.includes("isValidEventUuid"));
  assert.ok(controllerSrc.includes("AbortController"));
  assert.ok(controllerSrc.includes("deletingRef"));
  assert.ok(controllerSrc.includes("deduplicateEventsById"));
  assert.ok(!/:\s*any\b|\bas\s+any\b/.test(controllerSrc));

  const detailSrc = readMobileFile(
    "src/screens/events/components/event-detail-modal.tsx",
  );
  assert.ok(detailSrc.includes("useModalStatusBar"));
  assert.ok(detailSrc.includes("useStatusBarSyncedModalVisible"));
  assert.ok(detailSrc.includes("lastEventRef"));
  assert.ok(!detailSrc.includes("if (!event) return null;"));
  assert.ok(detailSrc.includes("buildGoogleCalendarEventUrl"));
  assert.ok(!detailSrc.includes("Linking.canOpenURL"));
  assert.ok(!detailSrc.includes("setIsInterested("));
  assert.ok(!detailSrc.includes("setInterestedCount("));
  assert.ok(detailSrc.includes("accessibilityViewIsModal={true}"));
  assert.ok(detailSrc.includes("navigationBarTranslucent={true}"));
  assert.ok(detailSrc.includes("<Toast config={toastConfig}"));
  assert.ok(!detailSrc.includes("<DeleteEventModal"));
  assert.ok(!detailSrc.includes("registrationLink"));
  assert.ok(!detailSrc.includes("isAdminProp"));
  assert.ok(detailSrc.includes("Add to Calendar"));
  assert.ok(!/:\s*any\b|\bas\s+any\b/.test(detailSrc));

  const bannersSrc = readMobileFile(
    "src/screens/events/components/event-status-banners.tsx",
  );
  assert.ok(bannersSrc.includes("getCategoryConfig"));

  const statesSrc = readMobileFile(
    "src/screens/events/components/event-states.tsx",
  );
  assert.ok(statesSrc.includes("getCategoryConfig"));

  const filterSrc = readMobileFile(
    "src/screens/events/components/event-filter-modal.tsx",
  );
  assert.ok(filterSrc.includes("useModalStatusBar"));
  assert.ok(filterSrc.includes("useStatusBarSyncedModalVisible"));
  assert.ok(filterSrc.includes("accessibilityViewIsModal={true}"));
  assert.ok(filterSrc.includes("navigationBarTranslucent={true}"));
  assert.ok(filterSrc.includes("handleResetDraft"));
  assert.ok(!/:\s*any\b|\bas\s+any\b/.test(filterSrc));

  const constantsSrc = readMobileFile("src/screens/events/constants.ts");
  assert.ok(constantsSrc.includes("@/theme/colors"));
  assert.ok(!/#[0-9a-fA-F]{3,8}|rgba?\(/.test(constantsSrc));

  const rawColorFiles = [
    "src/screens/events/index.tsx",
    "src/screens/events/events-screen-styles.ts",
    "src/screens/events/components/event-card.tsx",
    "src/screens/events/components/event-tab-filters.tsx",
    "src/screens/events/components/event-states.tsx",
    "src/screens/events/components/event-status-banners.tsx",
    "src/screens/events/components/event-filter-modal.tsx",
    "src/screens/events/components/event-detail-modal.tsx",
    "src/screens/events/components/event-detail-styles.ts",
  ];
  for (const rel of rawColorFiles) {
    const content = readMobileFile(rel);
    assert.equal(
      /#[0-9a-fA-F]{3,8}|rgba?\(/.test(content),
      false,
      `Found raw hex/rgba literal in ${rel}`,
    );
  }
});
