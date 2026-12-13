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

function loadAdminBusLogic() {
  const busLogic = loadTsModule("src/features/bus/bus-logic.ts");
  return loadTsModule("src/features/bus/bus-admin-logic.ts", (id) => {
    if (id === "./bus-logic") {
      return busLogic;
    }
    throw new Error(`Unexpected import in bus-admin-logic.ts: ${id}`);
  });
}

const UUID_1 = "11111111-1111-4111-8111-111111111111";
const UUID_2 = "22222222-2222-4222-8222-222222222222";
const UUID_3 = "33333333-3333-4333-8333-333333333333";

function makeRoute(overrides = {}) {
  return {
    id: UUID_1,
    route: "Mirpur 10 to Campus",
    direction: "TO_CAMPUS",
    busNumber: "Bus 12",
    departureTime: "07:30 AM",
    departureMinutes: 450,
    stops: ["Mirpur 10", "Kazipara", "Campus"],
    operatingDays: ["SUN", "MON", "TUE", "WED", "THU"],
    driverName: "Karim Mia",
    driverPhone: "+8801711223344",
    notes: "Leaves on time",
    isActive: true,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...overrides,
  };
}

test("bus-admin-logic parses and normalizes 12h/24h departure times", () => {
  const adminLogic = loadAdminBusLogic();

  assert.deepEqual(adminLogic.parseAndNormalizeDepartureTime("7:05 am"), {
    formatted: "07:05 AM",
    minutes: 425,
  });
  assert.deepEqual(adminLogic.parseAndNormalizeDepartureTime("16:45"), {
    formatted: "04:45 PM",
    minutes: 1005,
  });
  assert.deepEqual(adminLogic.parseAndNormalizeDepartureTime("00:00"), {
    formatted: "12:00 AM",
    minutes: 0,
  });

  assert.equal(adminLogic.parseAndNormalizeDepartureTime("25:00"), null);
  assert.equal(adminLogic.parseAndNormalizeDepartureTime("13:00 PM"), null);
  assert.equal(adminLogic.parseAndNormalizeDepartureTime(""), null);

  assert.equal(adminLogic.minutesToFormattedDepartureTime(450), "07:30 AM");
  assert.equal(adminLogic.minutesToFormattedDepartureTime(990), "04:30 PM");
});

test("bus-admin-logic validates and normalizes Bangladesh driver phones", () => {
  const adminLogic = loadAdminBusLogic();

  assert.deepEqual(adminLogic.normalizeAdminDriverPhone("01712345678"), {
    valid: true,
    value: "+8801712345678",
  });
  assert.deepEqual(adminLogic.normalizeAdminDriverPhone("8801712345678"), {
    valid: true,
    value: "+8801712345678",
  });
  assert.deepEqual(adminLogic.normalizeAdminDriverPhone("+880 1712-345678"), {
    valid: true,
    value: "+8801712345678",
  });
  assert.deepEqual(adminLogic.normalizeAdminDriverPhone("   "), {
    valid: true,
    value: null,
  });
  assert.deepEqual(adminLogic.normalizeAdminDriverPhone(null), {
    valid: true,
    value: null,
  });
  assert.deepEqual(adminLogic.normalizeAdminDriverPhone("01234567890"), {
    valid: false,
    value: null,
  });
  assert.deepEqual(adminLogic.normalizeAdminDriverPhone("abc"), {
    valid: false,
    value: null,
  });
});

test("bus-admin-logic normalizes, parses, reorders stops and toggles operating days", () => {
  const adminLogic = loadAdminBusLogic();

  assert.deepEqual(
    adminLogic.normalizeAdminStops([
      "  Mirpur  10 ",
      "mirpur 10",
      " ",
      "Kuril",
      "kuril",
    ]),
    ["Mirpur 10", "Kuril"],
  );
  assert.deepEqual(
    adminLogic.parseStopsFromText("Uttara, Airport\nKuril, , Campus"),
    ["Uttara", "Airport", "Kuril", "Campus"],
  );
  assert.deepEqual(adminLogic.moveStopInList(["A", "B", "C"], 2, 0), [
    "C",
    "A",
    "B",
  ]);
  assert.deepEqual(adminLogic.moveStopInList(["A", "B"], -1, 1), ["A", "B"]);

  assert.deepEqual(adminLogic.toggleOperatingDayInList(["THU", "SUN"], "MON"), [
    "SUN",
    "MON",
    "THU",
  ]);
  assert.deepEqual(
    adminLogic.toggleOperatingDayInList(["SUN", "MON", "THU"], "MON"),
    ["SUN", "THU"],
  );
});

test("bus-admin-logic validates create payloads and computes minimal diff + null clearing on update", () => {
  const adminLogic = loadAdminBusLogic();

  const emptyDraft = adminLogic.createEmptyBusFormDraft();
  const invalidCreate = adminLogic.validateAndBuildBusCreatePayload(emptyDraft);
  assert.equal(invalidCreate.ok, false);
  assert.ok(invalidCreate.fieldErrors.route);
  assert.ok(invalidCreate.fieldErrors.busNumber);
  assert.ok(invalidCreate.fieldErrors.stops);

  const validDraft = {
    ...emptyDraft,
    route: "  Uttara to Campus  ",
    busNumber: " Bus 21 ",
    departureTime: "14:15",
    stops: ["Uttara Sector 10", "Airport"],
    operatingDays: ["THU", "SUN"],
    driverName: "Mr. Rahim",
    driverPhone: "01811223344",
    notes: "Express shuttle",
  };
  const validCreate = adminLogic.validateAndBuildBusCreatePayload(validDraft);
  assert.equal(validCreate.ok, true);
  assert.deepEqual(validCreate.payload, {
    route: "Uttara to Campus",
    direction: "TO_CAMPUS",
    busNumber: "Bus 21",
    departureTime: "02:15 PM",
    stops: ["Uttara Sector 10", "Airport"],
    operatingDays: ["SUN", "THU"],
    isActive: true,
    driverName: "Mr. Rahim",
    driverPhone: "+8801811223344",
    notes: "Express shuttle",
  });

  // Bad driver phone + long notes rejected
  const badMetaDraft = {
    ...validDraft,
    driverPhone: "12345",
    notes: "a".repeat(305),
    operatingDays: [],
  };
  const badMetaRes = adminLogic.validateAndBuildBusCreatePayload(badMetaDraft);
  assert.equal(badMetaRes.ok, false);
  assert.ok(badMetaRes.fieldErrors.driverPhone);
  assert.ok(badMetaRes.fieldErrors.notes);
  assert.ok(badMetaRes.fieldErrors.operatingDays);

  // Update unchanged -> hasChanges: false
  const original = makeRoute();
  const sameDraft = adminLogic.busScheduleToFormDraft(original);
  const unchanged = adminLogic.validateAndBuildBusUpdatePayload(
    sameDraft,
    original,
  );
  assert.equal(unchanged.ok, true);
  assert.equal(unchanged.hasChanges, false);
  assert.deepEqual(unchanged.payload, {});

  // Update clearing nullable fields -> sends explicit nulls and only modified fields
  const clearedDraft = {
    ...sameDraft,
    driverName: "   ",
    driverPhone: "",
    notes: "",
    isActive: false,
  };
  const cleared = adminLogic.validateAndBuildBusUpdatePayload(
    clearedDraft,
    original,
  );
  assert.equal(cleared.ok, true);
  assert.equal(cleared.hasChanges, true);
  assert.deepEqual(cleared.payload, {
    driverName: null,
    driverPhone: null,
    notes: null,
    isActive: false,
  });
});

test("bus-admin-logic filters fleet stats, sorts active-first chronologically, and extracts API errors", () => {
  const adminLogic = loadAdminBusLogic();

  const r1 = makeRoute({
    id: UUID_1,
    route: "Late Active",
    departureTime: "09:00 AM",
    departureMinutes: 540,
    isActive: true,
    direction: "TO_CAMPUS",
  });
  const r2 = makeRoute({
    id: UUID_2,
    route: "Paused Early",
    departureTime: "07:00 AM",
    departureMinutes: 420,
    isActive: false,
    direction: "FROM_CAMPUS",
    driverName: "Salam Uddin",
  });
  const r3 = makeRoute({
    id: UUID_3,
    route: "Early Active",
    departureTime: "08:00 AM",
    departureMinutes: 480,
    isActive: true,
    direction: "FROM_CAMPUS",
  });

  const allRes = adminLogic.filterAdminBusSchedules([r1, r2, r3], "ALL", "ALL", "");
  assert.deepEqual(allRes.stats, {
    total: 3,
    active: 2,
    paused: 1,
    toCampus: 1,
    fromCampus: 2,
  });
  assert.deepEqual(
    allRes.items.map((x) => x.id),
    [UUID_3, UUID_1, UUID_2],
  );

  const pausedOnly = adminLogic.filterAdminBusSchedules(
    [r1, r2, r3],
    "PAUSED",
    "FROM_CAMPUS",
    "salam",
  );
  assert.deepEqual(
    pausedOnly.items.map((x) => x.id),
    [UUID_2],
  );

  assert.equal(
    adminLogic.extractBusApiErrorMessage({
      response: { data: { message: "Invalid departure window" } },
    }),
    "Invalid departure window",
  );
  assert.equal(
    adminLogic.extractBusApiErrorMessage(new Error("Network error")),
    "Network error",
  );
  assert.equal(
    adminLogic.extractBusApiErrorMessage(null, "Fallback error"),
    "Fallback error",
  );
});

test("Phase 3 admin bus source contracts and hygiene guards hold", () => {
  const routeSrc = readMobileFile("src/app/admin-bus-manage.tsx");
  const scheduleHookSrc = readMobileFile("src/features/schedule/useSchedule.ts");
  const logicSrc = readMobileFile("src/features/bus/bus-admin-logic.ts");
  const constantsSrc = readMobileFile("src/screens/admin-bus/constants.ts");
  const screenSrc = readMobileFile("src/screens/admin-bus/index.tsx");
  const summarySrc = readMobileFile(
    "src/screens/admin-bus/components/admin-bus-summary.tsx",
  );
  const cardSrc = readMobileFile(
    "src/screens/admin-bus/components/admin-bus-card.tsx",
  );
  const formModalSrc = readMobileFile(
    "src/screens/admin-bus/components/bus-form-modal.tsx",
  );
  const timePickerSrc = readMobileFile(
    "src/screens/admin-bus/components/bus-time-picker.tsx",
  );
  const deleteModalSrc = readMobileFile(
    "src/screens/admin-bus/components/bus-delete-modal.tsx",
  );

  // Route role guard
  assert.match(routeSrc, /isAuthenticated/);
  assert.match(routeSrc, /user\?\.role !== "ADMIN"/);
  assert.match(routeSrc, /AdminBusManageScreen/);

  // Legacy transition aliases removed from useSchedule.ts
  assert.doesNotMatch(scheduleHookSrc, /useCreateBusRoute|useDeleteBusRoute/);

  // Screen & modal architecture contracts
  assert.match(screenSrc, /includeInactive:\s*true/);
  assert.match(screenSrc, /FlatList/);
  assert.match(screenSrc, /removeClippedSubviews/);
  assert.match(screenSrc, /useNetworkStatus/);
  assert.match(screenSrc, /ExpoStatusBar/);

  assert.match(formModalSrc, /ModalKeyboardAvoidingView/);
  assert.match(formModalSrc, /Toast/);
  assert.match(formModalSrc, /toastConfig/);
  assert.match(timePickerSrc, /DateTimePicker/);
  assert.match(timePickerSrc, /onValueChange/);

  // Zero raw hex colors in src/app/admin-bus-manage.tsx and src/screens/admin-bus/
  const themedFiles = [
    ["admin-bus-manage.tsx", routeSrc],
    ["constants.ts", constantsSrc],
    ["index.tsx", screenSrc],
    ["admin-bus-summary.tsx", summarySrc],
    ["admin-bus-card.tsx", cardSrc],
    ["bus-form-modal.tsx", formModalSrc],
    ["bus-time-picker.tsx", timePickerSrc],
    ["bus-delete-modal.tsx", deleteModalSrc],
  ];
  for (const [name, src] of themedFiles) {
    assert.equal(
      /#[0-9a-fA-F]{3,8}\b/.test(src),
      false,
      `Raw hex color literal found in ${name}`,
    );
  }

  // Zero : any, as any, as unknown, or Alert.alert across Phase 3 files
  const allSources = [logicSrc, ...themedFiles.map(([, s]) => s)];
  for (const src of allSources) {
    assert.equal(/:\s*any\b|\bas\s+any\b|\bas\s+unknown\b/.test(src), false);
    assert.equal(/Alert\.alert/.test(src), false);
  }
});
