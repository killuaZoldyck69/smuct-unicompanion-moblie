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

const UUID_1 = "11111111-1111-4111-8111-111111111111";
const UUID_2 = "22222222-2222-4222-8222-222222222222";
const UUID_3 = "33333333-3333-4333-8333-333333333333";
const UUID_4 = "44444444-4444-4444-8444-444444444444";

function makeSchedule(overrides = {}) {
  return {
    id: UUID_1,
    route: "Uttara to Campus",
    direction: "TO_CAMPUS",
    busNumber: "Bus 12",
    departureTime: "08:00 AM",
    departureMinutes: 480,
    stops: ["Uttara Sector 10", "Airport", "Kuril"],
    operatingDays: ["SUN", "MON", "TUE", "WED", "THU"],
    driverName: "Karim Mia",
    driverPhone: "+8801711223344",
    notes: "Leaves promptly from main gate",
    isActive: true,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...overrides,
  };
}

test("bus-logic validates UUIDs and builds query params cleanly", () => {
  const logic = loadTsModule("src/features/bus/bus-logic.ts");

  assert.equal(logic.BUS_REQUEST_TIMEOUT_MS, 45_000);
  assert.equal(logic.isValidBusUuid(UUID_1), true);
  assert.equal(logic.isValidBusUuid(`  ${UUID_1}  `), true);
  assert.equal(logic.isValidBusUuid("not-a-uuid"), false);
  assert.equal(logic.isValidBusUuid(null), false);
  assert.equal(logic.isValidBusUuid(undefined), false);

  assert.deepEqual(logic.buildBusQueryParams(), {});
  assert.deepEqual(
    logic.buildBusQueryParams({ direction: "ALL", includeInactive: false }),
    {},
  );
  assert.deepEqual(
    logic.buildBusQueryParams({ direction: "TO_CAMPUS", includeInactive: true }),
    { direction: "TO_CAMPUS", includeInactive: "true" },
  );
  assert.deepEqual(
    logic.buildBusQueryParams({ direction: "FROM_CAMPUS" }),
    { direction: "FROM_CAMPUS" },
  );
});

test("bus-logic converts UTC timestamps to Asia/Dhaka including midnight rollover", () => {
  const logic = loadTsModule("src/features/bus/bus-logic.ts");

  // 2026-12-13 is Sunday UTC; 19:30 UTC + 6h = Monday 2026-12-14 01:30 AM Dhaka
  const crossed = logic.getDhakaNowContext(new Date("2026-12-13T19:30:00.000Z"));
  assert.equal(crossed.day, "MON");
  assert.equal(crossed.minutesSinceMidnight, 90);
  assert.equal(crossed.formattedTime, "01:30 AM");

  // 2026-12-14 01:45 UTC + 6h = Monday 07:45 AM Dhaka
  const morning = logic.getDhakaNowContext(new Date("2026-12-14T01:45:00.000Z"));
  assert.equal(morning.day, "MON");
  assert.equal(morning.minutesSinceMidnight, 7 * 60 + 45);
  assert.equal(morning.formattedTime, "07:45 AM");
});

test("bus-logic computes UPCOMING, DEPARTED, NOT_TODAY, and PAUSED departure statuses", () => {
  const logic = loadTsModule("src/features/bus/bus-logic.ts");
  // Monday 07:45 AM Dhaka (minutes = 465)
  const monMorning = new Date("2026-12-14T01:45:00.000Z");

  const soon = logic.computeBusDepartureStatus(
    makeSchedule({ departureMinutes: 480 }),
    monMorning,
  );
  assert.deepEqual(soon, {
    state: "UPCOMING",
    minutesUntil: 15,
    label: "In 15m",
    isNextSoon: true,
  });

  const nowStatus = logic.computeBusDepartureStatus(
    makeSchedule({ departureMinutes: 465 }),
    monMorning,
  );
  assert.equal(nowStatus.state, "UPCOMING");
  assert.equal(nowStatus.label, "Departing now");
  assert.equal(nowStatus.isNextSoon, true);

  const later = logic.computeBusDepartureStatus(
    makeSchedule({ departureMinutes: 465 + 150 }),
    monMorning,
  );
  assert.equal(later.state, "UPCOMING");
  assert.equal(later.label, "In 2h 30m");
  assert.equal(later.isNextSoon, false);

  const departed = logic.computeBusDepartureStatus(
    makeSchedule({ departureMinutes: 420 }),
    monMorning,
  );
  assert.equal(departed.state, "DEPARTED");
  assert.equal(departed.label, "Departed");

  const notToday = logic.computeBusDepartureStatus(
    makeSchedule({ operatingDays: ["SUN", "WED"] }),
    monMorning,
  );
  assert.equal(notToday.state, "NOT_TODAY");
  assert.equal(notToday.label, "Not today");

  const paused = logic.computeBusDepartureStatus(
    makeSchedule({ isActive: false }),
    monMorning,
  );
  assert.equal(paused.state, "PAUSED");
  assert.equal(paused.label, "Suspended");
});

test("bus-logic finds nearest upcoming active bus today or wraps to next operating day", () => {
  const logic = loadTsModule("src/features/bus/bus-logic.ts");
  // Monday 07:45 AM Dhaka (465)
  const monMorning = new Date("2026-12-14T01:45:00.000Z");

  const schedules = [
    makeSchedule({
      id: UUID_1,
      route: "Already Left",
      departureTime: "07:00 AM",
      departureMinutes: 420,
    }),
    makeSchedule({
      id: UUID_2,
      route: "Paused Earlier",
      departureTime: "07:50 AM",
      departureMinutes: 470,
      isActive: false,
    }),
    makeSchedule({
      id: UUID_3,
      route: "Next Active",
      departureTime: "08:05 AM",
      departureMinutes: 485,
    }),
  ];

  const nextToday = logic.findNextBusDeparture(schedules, monMorning);
  assert.ok(nextToday);
  assert.equal(nextToday.route.id, UUID_3);
  assert.equal(nextToday.isToday, true);
  assert.equal(nextToday.minutesUntil, 20);
  assert.equal(nextToday.label, "In 20m");

  // Thursday 08:00 PM Dhaka (1200) -> wraps to Sunday (Sun-Thu fleet)
  const thuNight = new Date("2026-12-17T14:00:00.000Z");
  const wrapNext = logic.findNextBusDeparture(
    [
      makeSchedule({
        id: UUID_4,
        route: "Morning Shuttle",
        departureTime: "07:30 AM",
        departureMinutes: 450,
        operatingDays: ["SUN", "MON", "TUE", "WED", "THU"],
      }),
    ],
    thuNight,
  );
  assert.ok(wrapNext);
  assert.equal(wrapNext.isToday, false);
  assert.equal(wrapNext.dayLabel, "Sun");
  assert.equal(wrapNext.label, "Sun · 07:30 AM");
});

test("bus-logic summarizes operating days accurately", () => {
  const logic = loadTsModule("src/features/bus/bus-logic.ts");

  assert.equal(
    logic.formatOperatingDaysSummary([
      "SUN",
      "MON",
      "TUE",
      "WED",
      "THU",
      "FRI",
      "SAT",
    ]),
    "Daily",
  );
  assert.equal(
    logic.formatOperatingDaysSummary(["SUN", "MON", "TUE", "WED", "THU"]),
    "Sun – Thu",
  );
  assert.equal(
    logic.formatOperatingDaysSummary([
      "SAT",
      "SUN",
      "MON",
      "TUE",
      "WED",
      "THU",
    ]),
    "Sat – Thu",
  );
  assert.equal(
    logic.formatOperatingDaysSummary(["MON", "TUE", "WED"]),
    "Mon – Wed",
  );
  assert.equal(
    logic.formatOperatingDaysSummary(["SUN", "TUE", "THU"]),
    "Sun, Tue, Thu",
  );

  const fleetLabel = logic.summarizeFleetOperatingDays([
    makeSchedule({ operatingDays: ["SUN", "MON"] }),
    makeSchedule({ id: UUID_2, operatingDays: ["TUE", "WED", "THU"] }),
  ]);
  assert.equal(fleetLabel, "Sun – Thu");
});

test("bus-logic filters by direction, counts unique stops, and sorts pinned-first", () => {
  const logic = loadTsModule("src/features/bus/bus-logic.ts");
  const monMorning = new Date("2026-12-14T01:45:00.000Z");

  const r1 = makeSchedule({
    id: UUID_1,
    route: "Mirpur Express",
    direction: "TO_CAMPUS",
    departureTime: "09:00 AM",
    departureMinutes: 540,
    stops: ["Mirpur 10", "Kazipara", "Campus"],
  });
  const r2 = makeSchedule({
    id: UUID_2,
    route: "Campus to Uttara",
    direction: "FROM_CAMPUS",
    departureTime: "04:00 PM",
    departureMinutes: 960,
    stops: ["Campus", "Mirpur Link", "Uttara"],
  });
  const r3 = makeSchedule({
    id: UUID_3,
    route: "Early Savar",
    direction: "TO_CAMPUS",
    departureTime: "07:00 AM",
    departureMinutes: 420,
    stops: ["Savar", "mirpur 10", "Campus"],
  });

  const pinned = new Set([UUID_2]);
  const res = logic.filterAndEnrichBusSchedules(
    [r1, r2, r3],
    "ALL",
    pinned,
    monMorning,
  );

  assert.deepEqual(res.counts, {
    total: 3,
    toCampus: 2,
    fromCampus: 1,
    totalStops: 6, // Mirpur 10, Kazipara, Campus, Mirpur Link, Uttara, Savar (case-insensitive)
    pinnedCount: 1,
  });

  // Pinned r2 first, then r3 (07:00 AM) before r1 (09:00 AM)
  assert.deepEqual(
    res.items.map((e) => e.item.id),
    [UUID_2, UUID_3, UUID_1],
  );
  assert.equal(res.items[0].isPinned, true);

  const toCampusOnly = logic.filterAndEnrichBusSchedules(
    [r1, r2, r3],
    "TO_CAMPUS",
    pinned,
    monMorning,
  );
  assert.deepEqual(
    toCampusOnly.items.map((e) => e.item.id),
    [UUID_3, UUID_1],
  );
});

test("bus-logic sanitizes phone numbers and parses stored pinned UUID arrays safely", () => {
  const logic = loadTsModule("src/features/bus/bus-logic.ts");

  assert.equal(logic.sanitizePhoneForDial("+880 1711-223344"), "+8801711223344");
  assert.equal(logic.sanitizePhoneForDial("01711223344"), "01711223344");
  assert.equal(logic.sanitizePhoneForDial("abc123"), null);
  assert.equal(logic.sanitizePhoneForDial("123"), null);
  assert.equal(logic.sanitizePhoneForDial(null), null);

  assert.deepEqual(logic.parseStoredPinnedBusIds("not-json"), []);
  assert.deepEqual(logic.parseStoredPinnedBusIds('{"a":1}'), []);

  const manyIds = Array.from({ length: 25 }, (_, idx) => {
    const suffix = String(idx + 10).padStart(2, "0");
    return `11111111-1111-4111-8111-1111111111${suffix}`;
  });
  const parsed = logic.parseStoredPinnedBusIds(
    JSON.stringify([UUID_1, "bad-id", UUID_1, ...manyIds]),
  );
  assert.equal(parsed.length, 20);
  assert.equal(parsed[0], UUID_1);
  assert.equal(parsed.includes("bad-id"), false);
});

test("Phase 2 mobile bus source contracts and hygiene guards hold", () => {
  const serviceSrc = readMobileFile("src/services/bus-service.ts");
  const hooksSrc = readMobileFile("src/features/bus/useBusSchedules.ts");
  const themeSrc = readMobileFile("src/features/bus/bus-theme.ts");
  const pressableSrc = readMobileFile(
    "src/features/bus/components/bus-pressable.tsx",
  );
  const badgeSrc = readMobileFile(
    "src/features/bus/components/bus-direction-badge.tsx",
  );
  const screenSrc = readMobileFile("src/screens/bus-schedule/index.tsx");
  const controllerSrc = readMobileFile(
    "src/screens/bus-schedule/hooks/use-bus-schedule-controller.ts",
  );
  const heroSrc = readMobileFile(
    "src/screens/bus-schedule/components/bus-hero-card.tsx",
  );
  const routeCardSrc = readMobileFile(
    "src/screens/bus-schedule/components/bus-route-card.tsx",
  );
  const timelineSrc = readMobileFile(
    "src/screens/bus-schedule/components/bus-stop-timeline.tsx",
  );
  const driverBarSrc = readMobileFile(
    "src/screens/bus-schedule/components/bus-driver-bar.tsx",
  );
  const pillsSrc = readMobileFile(
    "src/screens/bus-schedule/components/bus-filter-pills.tsx",
  );
  const statesSrc = readMobileFile(
    "src/screens/bus-schedule/components/bus-states.tsx",
  );

  // Service contracts
  assert.match(serviceSrc, /BUS_REQUEST_TIMEOUT_MS/);
  assert.match(serviceSrc, /signal/);
  assert.match(serviceSrc, /isValidBusUuid/);
  assert.doesNotMatch(
    serviceSrc,
    /getBusSchedulesAPI|createBusRouteAPI|deleteBusRouteAPI/,
  );

  // Hook contracts
  assert.match(hooksSrc, /isAuthenticated/);
  assert.match(hooksSrc, /queryFn:\s*\(\{\s*signal\s*\}\)/);
  assert.match(hooksSrc, /usePinnedBusRoutes/);

  // Screen & Reader contracts
  const routeSrc = readMobileFile("src/app/(tabs)/bus-schedule.tsx");
  assert.match(routeSrc, /useCurrentUser/);
  assert.match(routeSrc, /isPending/);
  assert.match(routeSrc, /!isAuthenticated/);
  assert.match(routeSrc, /\/\(auth\)\/login/);
  assert.match(routeSrc, /\/\(tabs\)/);

  const legacyRedirectSrc = readMobileFile("src/app/bus-schedule.tsx");
  assert.match(legacyRedirectSrc, /Redirect/);
  assert.match(legacyRedirectSrc, /\/\(tabs\)\/bus-schedule/);

  const tabsLayoutSrc = readMobileFile("src/app/(tabs)/_layout.tsx");
  assert.match(
    tabsLayoutSrc,
    /<Tabs\.Screen\s+name="bus-schedule"\s+options=\{\{\s*href:\s*null\s*\}\}\s*\/>/,
  );

  assert.match(screenSrc, /useBusScheduleController/);
  assert.match(screenSrc, /from "expo-image"/);
  assert.match(screenSrc, /header-bg-images\/bus-schedule\.png/);
  assert.match(screenSrc, /insets\.bottom\s*\+\s*16/);
  assert.match(screenSrc, /FlatList/);
  assert.match(screenSrc, /initialNumToRender=\{8\}/);
  assert.match(screenSrc, /maxToRenderPerBatch=\{8\}/);
  assert.match(screenSrc, /windowSize=\{5\}/);
  assert.match(screenSrc, /removeClippedSubviews/);
  assert.match(screenSrc, /keyboardDismissMode="on-drag"/);
  assert.match(controllerSrc, /useNetworkStatus/);
  assert.match(controllerSrc, /useFocusEffect/);
  assert.match(controllerSrc, /AppState/);
  assert.match(controllerSrc, /refreshingRef/);
  assert.match(controllerSrc, /extractBusErrorMessage/);
  assert.match(screenSrc, /edges=\{\["top",\s*"left",\s*"right"\]\}/);
  assert.match(screenSrc, /ExpoStatusBar/);
  assert.match(controllerSrc, /\/\(tabs\)\/notices/);
  assert.match(controllerSrc, /TRANSPORT/);
  assert.match(screenSrc, /accessibilityRole="header"/);
  assert.match(screenSrc, /accessibilityLiveRegion="polite"/);
  assert.match(screenSrc, /BusPressable/);
  assert.match(screenSrc, /includeFontPadding:\s*false/);
  assert.match(pressableSrc, /android_ripple/);

  // Back button & search bar removed from commuter bus schedule screen
  assert.doesNotMatch(screenSrc, /Go back|arrow-left|TextInput|Search by stop/);
  assert.doesNotMatch(controllerSrc, /searchQuery|handleBack/);

  // Compact hero & single-row segmented filter tabs + accessibility regression guards
  assert.match(heroSrc, /metricsStrip/);
  assert.match(heroSrc, /Notices/);
  assert.match(heroSrc, /onManageFleet/);
  assert.match(heroSrc, /Manage bus routes/);
  assert.match(heroSrc, /BusPressable/);
  assert.match(heroSrc, /tabular-nums/);
  assert.match(pillsSrc, /BusPressable/);
  assert.match(pillsSrc, /tabular-nums/);
  assert.match(pillsSrc, /numberOfLines=\{1\}/);
  assert.doesNotMatch(pillsSrc, /flexWrap:\s*"wrap"/);
  assert.match(routeCardSrc, /BusDirectionBadge/);
  assert.match(routeCardSrc, /BusStopTimeline/);
  assert.match(routeCardSrc, /BusDriverBar/);
  assert.match(driverBarSrc, /driverBar:[\s\S]*?flexWrap:\s*"wrap"/);
  assert.match(driverBarSrc, /tabular-nums/);
  assert.match(timelineSrc, /importantForAccessibility="no-hide-descendants"/);
  assert.match(badgeSrc, /includeFontPadding:\s*false/);
  assert.match(routeCardSrc, /includeFontPadding:\s*false/);
  assert.match(routeCardSrc, /tabular-nums/);
  assert.doesNotMatch(
    routeCardSrc,
    /name="bookmark"[\s\S]{0,120}?colors\.slate400/,
  );
  assert.match(statesSrc, /skeletonHero/);
  assert.match(statesSrc, /BusPressable/);

  // Hook contracts
  assert.match(hooksSrc, /!isPending\s*&&\s*isAuthenticated/);
  assert.match(hooksSrc, /refetchOnReconnect:\s*true/);
  assert.match(hooksSrc, /shouldRetryBusQuery/);
  assert.match(hooksSrc, /hydratedRef/);
  assert.match(hooksSrc, /pendingPinOpsRef/);
  assert.match(hooksSrc, /mergeHydratedPinnedBusIds/);
  assert.match(
    hooksSrc,
    /\[direction,\s*includeInactiveRequested,\s*user\?\.role\]/,
  );

  // Dead search logic removed from shared bus modules
  const typesSrc = readMobileFile("src/features/bus/types.ts");
  const logicSrc = readMobileFile("src/features/bus/bus-logic.ts");
  assert.doesNotMatch(
    logicSrc,
    /BUS_SEARCH_MAX_LENGTH|normalizeBusSearchQuery/,
  );
  assert.doesNotMatch(
    typesSrc,
    /matchedStopIndices|matchedStopNames/,
  );

  // Dead legacy wrappers & screen-local constants removed
  assert.equal(
    fs.existsSync(path.resolve(ROOT, "src/screens/bus-schedule/utils.ts")),
    false,
  );
  assert.equal(
    fs.existsSync(path.resolve(ROOT, "src/screens/bus-schedule/constants.ts")),
    false,
  );
  assert.doesNotMatch(
    readMobileFile("src/services/schedule-service.ts"),
    /bus-service/,
  );
  assert.doesNotMatch(
    readMobileFile("src/features/schedule/types.ts"),
    /BusRouteItem|CreateBusRouteInput|features\/bus/,
  );
  assert.doesNotMatch(
    readMobileFile("src/features/schedule/useSchedule.ts"),
    /features\/bus|useBusSchedules/,
  );

  // Hero must not hardcode static MON - THU or Daily
  assert.doesNotMatch(heroSrc, /MON\s*-\s*THU/);
  assert.doesNotMatch(heroSrc, />Daily</);

  // BUS_UI_THEME consolidated (no BENTO_COLORS or raw hex colors in bus UI files)
  const screenFiles = [
    ["bus-theme.ts", themeSrc],
    ["bus-pressable.tsx", pressableSrc],
    ["bus-direction-badge.tsx", badgeSrc],
    ["index.tsx", screenSrc],
    ["use-bus-schedule-controller.ts", controllerSrc],
    ["bus-hero-card.tsx", heroSrc],
    ["bus-route-card.tsx", routeCardSrc],
    ["bus-stop-timeline.tsx", timelineSrc],
    ["bus-driver-bar.tsx", driverBarSrc],
    ["bus-filter-pills.tsx", pillsSrc],
    ["bus-states.tsx", statesSrc],
  ];
  for (const [name, src] of screenFiles) {
    assert.equal(
      /BENTO_COLORS/.test(src),
      false,
      `Legacy BENTO_COLORS reference found in src/screens/bus-schedule/${name}`,
    );
    assert.equal(
      /#[0-9a-fA-F]{3,8}\b/.test(src),
      false,
      `Raw hex color literal found in src/screens/bus-schedule/${name}`,
    );
  }

  // Zero : any, as any, as unknown, or Alert.alert across Phase 2 files
  const allSources = [
    readMobileFile("src/features/bus/types.ts"),
    readMobileFile("src/features/bus/bus-logic.ts"),
    readMobileFile("src/features/bus/bus-favorites-storage.ts"),
    hooksSrc,
    serviceSrc,
    ...screenFiles.map(([, s]) => s),
  ];
  for (const src of allSources) {
    assert.equal(/:\s*any\b|\bas\s+any\b|\bas\s+unknown\b/.test(src), false);
    assert.equal(/Alert\.alert/.test(src), false);
  }
});

test("bus-logic validates BusScheduleItem payloads, retry suppression, and safe error extraction", () => {
  const logic = loadTsModule("src/features/bus/bus-logic.ts");

  assert.equal(logic.isBusScheduleItem(makeSchedule()), true);
  assert.equal(logic.isBusScheduleItem(null), false);
  assert.equal(logic.isBusScheduleItem([]), false);
  assert.equal(logic.isBusScheduleItem(makeSchedule({ id: "   " })), false);
  assert.equal(
    logic.isBusScheduleItem(makeSchedule({ direction: "SIDEWAYS" })),
    false,
  );
  assert.equal(
    logic.isBusScheduleItem(makeSchedule({ departureMinutes: Number.NaN })),
    false,
  );
  assert.equal(logic.isBusScheduleItem(makeSchedule({ stops: [123] })), false);
  assert.equal(
    logic.isBusScheduleItem(makeSchedule({ operatingDays: ["FUNDAY"] })),
    false,
  );
  assert.equal(
    logic.isBusScheduleItem(makeSchedule({ driverName: 123 })),
    false,
  );
  assert.equal(
    logic.isBusScheduleItem(makeSchedule({ driverPhone: { raw: "017" } })),
    false,
  );
  assert.equal(
    logic.isBusScheduleItem(makeSchedule({ notes: ["bad"] })),
    false,
  );
  assert.equal(
    logic.isBusScheduleItem(
      makeSchedule({ driverName: null, driverPhone: null, notes: undefined }),
    ),
    true,
  );

  // Pre-hydration pin merge regression guards
  assert.deepEqual(
    logic.mergeHydratedPinnedBusIds([UUID_1], [{ id: UUID_2, pinned: true }]),
    [UUID_2, UUID_1],
  );
  assert.deepEqual(
    logic.mergeHydratedPinnedBusIds([UUID_1], [{ id: UUID_1, pinned: true }]),
    [UUID_1],
  );
  assert.deepEqual(
    logic.mergeHydratedPinnedBusIds([UUID_1], [
      { id: UUID_2, pinned: true },
      { id: UUID_2, pinned: false },
    ]),
    [UUID_1],
  );
  assert.deepEqual(
    logic.mergeHydratedPinnedBusIds(
      [UUID_1, UUID_2],
      [
        { id: "not-a-uuid", pinned: true },
        { id: UUID_3, pinned: true },
      ],
      2,
    ),
    [UUID_3, UUID_1],
  );

  const canceled = { code: "ERR_CANCELED", message: "canceled" };
  assert.equal(logic.isBusCanceledError(canceled), true);
  assert.equal(logic.shouldRetryBusQuery(0, canceled), false);
  assert.equal(
    logic.shouldRetryBusQuery(0, { response: { status: 403 } }),
    false,
  );
  assert.equal(
    logic.shouldRetryBusQuery(0, { response: { status: 503 } }),
    true,
  );
  assert.equal(
    logic.shouldRetryBusQuery(2, { response: { status: 503 } }),
    false,
  );

  assert.equal(logic.extractBusErrorMessage(canceled), "");
  assert.match(
    logic.extractBusErrorMessage({ code: "ECONNABORTED", message: "timeout" }),
    /timed out/i,
  );
  assert.match(
    logic.extractBusErrorMessage({ code: "ERR_NETWORK", message: "Network Error" }),
    /internet connection/i,
  );
  assert.match(
    logic.extractBusErrorMessage({ response: { status: 401 } }),
    /sign in again/i,
  );
  assert.match(
    logic.extractBusErrorMessage({ response: { status: 403 } }),
    /permission/i,
  );
  assert.match(
    logic.extractBusErrorMessage({
      response: { status: 409, data: { message: "Maximum bus route limit (100) reached." } },
    }),
    /Maximum bus route limit/,
  );
  assert.equal(
    logic.extractBusErrorMessage(
      { response: { status: 400, data: { message: "<html>Bad Gateway</html>" } } },
      "Fallback error",
    ),
    "Fallback error",
  );
  assert.equal(
    logic.extractBusErrorMessage(
      { response: { status: 500, data: { message: "Raw SQL error" } } },
      "Fallback error",
    ),
    "Fallback error",
  );
});

test("bus-service validates UUIDs, response payloads, and forwards AbortSignal", async () => {
  const logic = loadTsModule("src/features/bus/bus-logic.ts");
  const calls = [];
  let nextGetResponse = { data: { data: [makeSchedule()] } };
  let nextPostResponse = { data: { data: makeSchedule() } };
  let nextPatchResponse = { data: { data: makeSchedule() } };

  const busService = loadTsModule("src/services/bus-service.ts", (id) => {
    if (id === "./api") {
      return {
        __esModule: true,
        default: {
          get: async (url, config) => {
            calls.push(["get", url, config]);
            return nextGetResponse;
          },
          post: async (url, body, config) => {
            calls.push(["post", url, body, config]);
            return nextPostResponse;
          },
          patch: async (url, body, config) => {
            calls.push(["patch", url, body, config]);
            return nextPatchResponse;
          },
          delete: async (url, config) => {
            calls.push(["delete", url, config]);
            return { data: { success: true } };
          },
        },
      };
    }
    if (id === "@/features/bus/bus-logic") {
      return logic;
    }
    throw new Error(`Unexpected import: ${id}`);
  });

  const controller = new AbortController();
  const list = await busService.getBusSchedules(
    { direction: "TO_CAMPUS", includeInactive: true },
    controller.signal,
  );
  assert.equal(list.length, 1);
  assert.equal(calls[0][0], "get");
  assert.equal(calls[0][2].signal, controller.signal);
  assert.equal(calls[0][2].timeout, 45_000);
  assert.deepEqual(calls[0][2].params, {
    direction: "TO_CAMPUS",
    includeInactive: "true",
  });

  nextGetResponse = { data: { data: { unexpected: true } } };
  await assert.rejects(
    () => busService.getBusSchedules(),
    /invalid bus schedule response/i,
  );

  nextGetResponse = { data: { data: [makeSchedule({ direction: "BROKEN" })] } };
  await assert.rejects(
    () => busService.getBusSchedules(),
    /invalid bus schedule response/i,
  );

  await assert.rejects(
    () => busService.getBusScheduleById("bad-uuid"),
    /Invalid bus schedule ID/,
  );
  await assert.rejects(
    () => busService.updateBusSchedule("bad-uuid", { isActive: false }),
    /Invalid bus schedule ID/,
  );
  await assert.rejects(
    () => busService.deleteBusSchedule("bad-uuid"),
    /Invalid bus schedule ID/,
  );

  nextPostResponse = { data: { data: { id: "bad" } } };
  await assert.rejects(
    () =>
      busService.createBusSchedule({
        route: "Test",
        departureTime: "08:00 AM",
        stops: ["Stop A"],
      }),
    /Failed to create bus schedule/,
  );

  nextPatchResponse = { data: { data: makeSchedule({ route: "Updated" }) } };
  const updated = await busService.updateBusSchedule(UUID_1, { route: "Updated" });
  assert.equal(updated.route, "Updated");
});

test("bus-favorites-storage isolates user keys, validates UUIDs, and persists across native and web", async () => {
  const logic = loadTsModule("src/features/bus/bus-logic.ts");
  const nativeStore = new Map();
  let currentOs = "android";

  const loadStorage = () =>
    loadTsModule("src/features/bus/bus-favorites-storage.ts", (id) => {
      if (id === "react-native") {
        return { Platform: { OS: currentOs } };
      }
      if (id === "expo-secure-store") {
        return {
          getItemAsync: async (key) => nativeStore.get(key) ?? null,
          setItemAsync: async (key, value) => {
            nativeStore.set(key, value);
          },
        };
      }
      if (id === "./bus-logic") {
        return logic;
      }
      throw new Error(`Unexpected import: ${id}`);
    });

  const nativeStorage = loadStorage();
  await nativeStorage.savePinnedBusRouteIds(
    [UUID_1, "not-a-uuid", UUID_1, UUID_2],
    "user/1",
  );
  assert.equal(
    nativeStore.get("smuct_bus_pinned_user_1"),
    JSON.stringify([UUID_1, UUID_2]),
  );
  assert.deepEqual(await nativeStorage.getPinnedBusRouteIds("user/1"), [
    UUID_1,
    UUID_2,
  ]);
  assert.deepEqual(await nativeStorage.getPinnedBusRouteIds("user/2"), []);

  // Web localStorage path
  currentOs = "web";
  const webStore = new Map();
  const prevWindow = globalThis.window;
  globalThis.window = {
    localStorage: {
      getItem: (key) => webStore.get(key) ?? null,
      setItem: (key, value) => webStore.set(key, value),
    },
  };
  try {
    const webStorage = loadStorage();
    await webStorage.savePinnedBusRouteIds([UUID_3, UUID_1], "web@user");
    assert.deepEqual(await webStorage.getPinnedBusRouteIds("web@user"), [
      UUID_3,
      UUID_1,
    ]);
  } finally {
    globalThis.window = prevWindow;
  }
});
