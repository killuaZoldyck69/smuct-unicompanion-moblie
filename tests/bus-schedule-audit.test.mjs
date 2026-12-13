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

test("bus-logic filters, enriches matched stops, counts unique stops, and sorts pinned-first", () => {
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
    "mirpur",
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
  assert.deepEqual(res.items[0].matchedStopIndices, [1]);
  assert.deepEqual(res.items[0].matchedStopNames, ["Mirpur Link"]);

  const toCampusOnly = logic.filterAndEnrichBusSchedules(
    [r1, r2, r3],
    "TO_CAMPUS",
    "",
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
  const screenSrc = readMobileFile("src/screens/bus-schedule/index.tsx");
  const heroSrc = readMobileFile(
    "src/screens/bus-schedule/components/bus-hero-card.tsx",
  );
  const constantsSrc = readMobileFile("src/screens/bus-schedule/constants.ts");
  const routeCardSrc = readMobileFile(
    "src/screens/bus-schedule/components/bus-route-card.tsx",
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
  assert.match(screenSrc, /FlatList/);
  assert.match(screenSrc, /removeClippedSubviews/);
  assert.match(screenSrc, /useNetworkStatus/);
  assert.match(screenSrc, /ExpoStatusBar/);
  assert.match(screenSrc, /\/\(tabs\)\/notices/);
  assert.match(screenSrc, /TRANSPORT/);

  // Hero must not hardcode static MON - THU or Daily
  assert.doesNotMatch(heroSrc, /MON\s*-\s*THU/);
  assert.doesNotMatch(heroSrc, />Daily</);

  // Zero raw hex colors in src/screens/bus-schedule/
  const screenFiles = [
    ["constants.ts", constantsSrc],
    ["index.tsx", screenSrc],
    ["bus-hero-card.tsx", heroSrc],
    ["bus-route-card.tsx", routeCardSrc],
    ["bus-filter-pills.tsx", pillsSrc],
    ["bus-states.tsx", statesSrc],
  ];
  for (const [name, src] of screenFiles) {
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
