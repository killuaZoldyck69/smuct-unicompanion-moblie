import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const ROOT = process.cwd();
const VALID_UUID = "11111111-1111-4111-8111-111111111111";
const VALID_UUID_2 = "22222222-2222-4222-8222-222222222222";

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

test("field-logic validates UUIDs, safe HTTPS images, deletion permissions, query clamping, and Dhaka date keys", () => {
  const logic = loadTsModule("src/features/field-booking/field-logic.ts");

  assert.equal(logic.isValidFieldBookingUuid(VALID_UUID), true);
  assert.equal(logic.isValidFieldBookingUuid("not-a-uuid"), false);
  assert.equal(logic.assertValidFieldBookingUuid(` ${VALID_UUID} `), VALID_UUID);
  assert.throws(() => logic.assertValidFieldBookingUuid("bad-id"));

  assert.equal(
    logic.isSafeFieldImageUrl("https://res.cloudinary.com/demo/image/upload/a.jpg"),
    true,
  );
  assert.equal(logic.isSafeFieldImageUrl("http://example.com/a.jpg"), false);
  assert.equal(logic.isSafeFieldImageUrl("javascript:alert(1)"), false);
  assert.equal(logic.isSafeFieldImageUrl("https://127.0.0.1/a.jpg"), false);
  assert.equal(logic.isSafeFieldImageUrl("https://192.168.1.10/a.jpg"), false);
  assert.equal(logic.isSafeFieldImageUrl("https://sub.localhost/a.png"), false);
  assert.equal(logic.isSafeFieldImageUrl("https://metadata/a.png"), false);
  assert.equal(
    logic.isSafeFieldImageUrl(" https://cdn.example.com/a.png "),
    false,
  );
  assert.equal(logic.isSafeFieldImageUrl("https://[::1]/a.png"), false);
  assert.equal(logic.isSafeFieldImageUrl("https://[fc00::1]/a.png"), false);
  assert.equal(
    logic.isSafeFieldImageUrl("https://user:pass@cdn.example.com/a.png"),
    false,
  );

  const deduped = logic.deduplicateFieldBookingsById([
    { id: VALID_UUID, purpose: "A" },
    { id: VALID_UUID, purpose: "B" },
    { id: VALID_UUID_2, purpose: "C" },
  ]);
  assert.deepEqual(
    deduped.map((x) => x.id),
    [VALID_UUID, VALID_UUID_2],
  );

  assert.equal(logic.canMemberDeleteBooking({ status: "PENDING" }, false), true);
  assert.equal(logic.canMemberDeleteBooking({ status: "APPROVED" }, false), false);
  assert.equal(logic.canMemberDeleteBooking({ status: "REJECTED" }, false), false);
  assert.equal(logic.canMemberDeleteBooking({ status: "APPROVED" }, true), true);

  assert.deepEqual(
    logic.buildBookingsQueryParams({
      page: 999,
      limit: 100,
      status: "  all ",
      search: `  ${"x".repeat(120)}  `,
    }),
    {
      page: 200,
      limit: 50,
      search: "x".repeat(100),
    },
  );
  assert.deepEqual(
    logic.buildBookingsQueryParams({ status: "approved", page: 0, limit: -5 }),
    { page: 1, limit: 1, status: "APPROVED" },
  );
  assert.deepEqual(
    logic.buildBookingsQueryParams({
      startDate: "2026-02-31",
      endDate: "not-a-date",
    }),
    {},
  );
  assert.deepEqual(
    logic.buildBookingsQueryParams({
      startDate: "2026-12-10",
      endDate: "2026-12-09",
    }),
    {},
  );
  assert.deepEqual(
    logic.buildMyBookingsQueryParams({
      page: 2,
      limit: 15,
      status: "pending",
      search: "cricket",
      startDate: "2026-12-09",
      endDate: "2026-12-10",
    }),
    { page: 2, limit: 15, status: "PENDING" },
  );

  assert.deepEqual(logic.buildScheduleQueryParams({ limit: 500 }), {
    limit: 150,
  });
  assert.deepEqual(
    logic.buildScheduleQueryParams({
      startDate: "2026-12-10",
      endDate: "2026-12-09",
      limit: 50,
    }),
    { limit: 50 },
  );

  assert.deepEqual(
    logic.sanitizeBookingCounts({
      all: 10,
      pending: 3.9,
      approved: -2,
      rejected: "bad",
    }),
    { all: 10, pending: 3, approved: 0, rejected: 0 },
  );

  assert.equal(
    logic.formatDhakaDateKey("2026-12-08T23:00:00.000Z"),
    "2026-12-09",
  );
  assert.equal(logic.formatDhakaDateKey("2026-12-10"), "2026-12-10");
  assert.equal(logic.formatDhakaDateKey("2026-02-31"), "");

  const bounds = logic.getScheduleDateBounds(
    new Date("2026-12-08T12:00:00.000Z"),
  );
  assert.equal(bounds.todayDateKey, "2026-12-08");
  assert.equal(bounds.maxDateKey, "2027-03-07");
  assert.equal(bounds.maxBookableDateKey, "2027-01-07");

  const safeBounds = logic.getScheduleDateBounds(new Date("invalid"));
  assert.equal(safeBounds.todayDateKey.includes("NaN"), false);
  assert.equal(safeBounds.maxDateKey.includes("NaN"), false);

  assert.equal(
    logic.extractFieldBookingErrorMessage(
      { response: { data: { message: "Slot overlaps." } } },
      "Fallback",
    ),
    "Slot overlaps.",
  );
  assert.equal(
    logic.extractFieldBookingErrorMessage({ code: "ERR_NETWORK" }, "Fallback"),
    "Network unavailable. Please check your connection and try again.",
  );
  assert.equal(
    logic.extractFieldBookingErrorMessage(
      { code: "ERR_CANCELED", message: "canceled" },
      "Fallback",
    ),
    "Fallback",
  );
  assert.equal(
    logic.extractFieldBookingErrorMessage(
      { response: { status: 502 }, message: "Request failed with status code 502" },
      "Fallback",
    ),
    "Fallback",
  );
});

test("field-service forwards AbortSignal/timeout, rejects malformed payloads & invalid UUIDs, and omits deprecated fields", async () => {
  const logic = loadTsModule("src/features/field-booking/field-logic.ts");
  const calls = [];
  let nextResponse = { data: {} };

  const fakeApi = {
    get: async (url, config) => {
      calls.push({ method: "GET", url, config });
      return nextResponse;
    },
    patch: async (url, body, config) => {
      calls.push({ method: "PATCH", url, body, config });
      return nextResponse;
    },
    post: async (url, body, config) => {
      calls.push({ method: "POST", url, body, config });
      return nextResponse;
    },
    delete: async (url, config) => {
      calls.push({ method: "DELETE", url, config });
      return nextResponse;
    },
  };

  const service = loadTsModule("src/services/field-service.ts", (id) => {
    if (id === "./api") return { __esModule: true, default: fakeApi };
    if (id === "@/features/field-booking/field-logic") return logic;
    throw new Error(`Unexpected import: ${id}`);
  });

  const controller = new AbortController();
  nextResponse = {
    data: {
      success: true,
      data: { id: VALID_UUID, isBookingOpen: true, closedNotice: null },
    },
  };
  const settings = await service.getFieldSettings(controller.signal);
  assert.equal(settings.isBookingOpen, true);
  assert.equal(calls.at(-1).config.signal, controller.signal);
  assert.equal(calls.at(-1).config.timeout, 45_000);

  nextResponse = {
    data: {
      success: true,
      data: { id: VALID_UUID, isBookingOpen: false, closedNotice: "Rain" },
    },
  };
  await service.updateFieldSettings({
    isBookingOpen: false,
    closedNotice: "Rain",
  });
  assert.deepEqual(calls.at(-1).body, {
    isBookingOpen: false,
    closedNotice: "Rain",
  });
  assert.equal("closureReason" in calls.at(-1).body, false);

  nextResponse = {
    data: {
      success: true,
      data: [{ id: VALID_UUID, purpose: "Match", status: "APPROVED" }],
      meta: {
        page: 1,
        limit: 15,
        total: 1,
        totalPages: 1,
        hasMore: false,
        counts: { all: 1, pending: 0, approved: 1, rejected: 0 },
      },
    },
  };
  const adminPage = await service.getAllFieldBookingsAdmin(
    { status: "ALL", limit: 15 },
    controller.signal,
  );
  assert.equal(adminPage.data.length, 1);
  assert.equal(adminPage.meta.counts.approved, 1);
  assert.equal(calls.at(-1).config.params.status, undefined);

  await assert.rejects(() => service.deleteFieldBooking("bad-uuid"));
  await assert.rejects(() =>
    service.updateFieldBookingStatus("bad-uuid", { status: "APPROVED" }),
  );
  assert.equal(
    calls.some((c) => c.url.includes("bad-uuid")),
    false,
  );

  nextResponse = { data: { success: true, data: "not-an-array" } };
  await assert.rejects(() => service.getFieldSchedule());
});

test("notification-logic invalidates ['fieldBooking'] for /(tabs)/field-booking deep links", () => {
  const notifLogic = loadTsModule("src/features/notifications/notification-logic.ts");
  const keys = notifLogic.getHubQueryKeysToInvalidateForRoute(
    "/(tabs)/field-booking",
  );
  assert.equal(
    keys.some((k) => Array.isArray(k) && k[0] === "fieldBooking"),
    true,
  );
});

test("auth-session-policy ignores domain 403 notices with 'restricted' while invalidating restricted accounts", () => {
  const policy = loadTsModule("src/services/auth-session-policy.ts");
  assert.equal(
    policy.shouldHandleSessionInvalidation(403, "/api/field/book", {
      message: "Ground access restricted for Convocation",
    }),
    false,
  );
  assert.equal(
    policy.shouldHandleSessionInvalidation(403, "/api/field/book", {
      message: "Forbidden. Your account has been restricted by an administrator.",
    }),
    true,
  );
  assert.equal(
    policy.shouldHandleSessionInvalidation(403, "/api/field/book", {
      code: "ACCOUNT_RESTRICTED",
      message: "Access denied",
    }),
    true,
  );
});

test("field-booking utils format Asia/Dhaka dates/times deterministically and guard invalid durations", () => {
  const logic = loadTsModule("src/features/field-booking/field-logic.ts");
  const utils = loadTsModule("src/screens/field-booking/utils.ts", (id) => {
    if (id === "@/features/field-booking/field-logic") return logic;
    throw new Error(`Unexpected import: ${id}`);
  });

  assert.equal(utils.formatDate("2026-12-08T19:30:00.000Z"), "Wed, 9 Dec 2026");
  assert.equal(
    utils.formatRequestedDate("2026-12-08T19:30:00.000Z"),
    "Dec 9, 2026",
  );
  assert.equal(utils.formatTime("2026-12-08T19:30:00.000Z"), "1:30 AM");
  assert.equal(
    utils.formatFullHeaderDate("2026-12-08T19:30:00.000Z"),
    "Wed, 9 Dec 2026",
  );

  assert.equal(
    utils.getBookingDuration({ startTime: "bad", endTime: "bad" }),
    "",
  );
  const badDuration = utils.calculateDurationString("bad", "bad", "bad");
  assert.equal(badDuration.isValid, false);
  assert.equal(badDuration.durationText.includes("NaN"), false);

  const week = utils.getScheduleWeekDates(
    new Date(2026, 11, 6),
    14,
    "2026-12-09",
  );
  assert.equal(week.length, 14);
  assert.equal(
    week.find((d) => d.dateString === "2026-12-09")?.isToday,
    true,
  );
  assert.equal(
    week.filter((d) => d.isToday).length,
    1,
  );

  // Q1 Sub-cycle 3 utils boundary checks
  const year99Date = new Date(2026, 0, 5);
  year99Date.setFullYear(99);
  assert.equal(utils.toISODateString(year99Date), "0099-01-05");
  assert.equal(utils.formatTime12h("00:05"), "12:05 AM");
  assert.equal(utils.formatTime12h("13:45"), "1:45 PM");
  assert.equal(utils.formatPurposeWithEmoji("  Cricket Practice "), "🏏 Cricket Practice");
  assert.equal(utils.formatPurposeWithEmoji("⚽ Evening Match"), "⚽ Evening Match");

  const midnightCross = utils.calculateDurationString("2026-12-09", "00:30", "02:00");
  assert.equal(midnightCross.isValid, true);
  assert.equal(midnightCross.minutes, 90);
  assert.equal(midnightCross.durationText, "1h 30m");
  assert.equal(utils.calculateDurationString("2026-12-09", "24:00", "25:00").isValid, false);

  assert.equal(
    utils.isPastBooking({ endTime: new Date(Date.now() - 60_000).toISOString() }),
    true,
  );
  assert.equal(
    utils.isPastBooking({ endTime: new Date(Date.now() + 3_600_000).toISOString() }),
    false,
  );
  assert.equal(
    utils.isPastBooking({ bookingDate: "2020-01-01", endTime: "10:00" }),
    true,
  );
});

test("Sub-cycle 2 guards: dead files deleted, route/hook guards, FIELD_THEME tokens, expo-image, modal UX & FlatList windowing hold", () => {
  for (const deadFile of [
    "src/screens/field-booking/components/my-booking-card.tsx",
    "src/screens/field-booking/components/schedule-card.tsx",
    "src/screens/field-booking/components/card-sport-motifs.tsx",
    "src/screens/field-booking/components/sport-icon.tsx",
  ]) {
    assert.equal(fileExists(deadFile), false, `Dead file must be deleted: ${deadFile}`);
  }

  const tabsRoute = readMobileFile("src/app/(tabs)/field-booking.tsx");
  const adminRoute = readMobileFile("src/app/admin/field-booking.tsx");
  const hooksSrc = readMobileFile("src/features/field-booking/useFieldBooking.ts");
  assert.equal(tabsRoute.includes("useCurrentUser"), true);
  assert.equal(tabsRoute.includes('/(auth)/login'), true);
  assert.equal(adminRoute.includes("useCurrentUser"), true);
  assert.equal(adminRoute.includes('user?.role !== "ADMIN"'), true);
  assert.equal(hooksSrc.includes("useCurrentUser"), true);

  const subCycle2UiFiles = [
    "src/app/(tabs)/field-booking.tsx",
    "src/app/admin/field-booking.tsx",
    "src/screens/field-booking/constants.ts",
    "src/screens/field-booking/index.tsx",
    "src/screens/field-booking/hooks/use-field-booking-controller.ts",
    "src/screens/field-booking/components/field-status-banners.tsx",
    "src/screens/field-booking/components/booking-card.tsx",
    "src/screens/field-booking/components/booking-empty-state.tsx",
    "src/screens/field-booking/components/booking-header.tsx",
    "src/screens/field-booking/components/booking-skeleton.tsx",
    "src/screens/field-booking/components/booking-status-badge.tsx",
    "src/screens/field-booking/components/booking-tabs.tsx",
    "src/screens/field-booking/components/campus-field-art.tsx",
    "src/screens/field-booking/components/delete-booking-modal.tsx",
    "src/screens/field-booking/components/public-schedule-view.tsx",
    "src/screens/field-booking/components/reserver-profile-modal.tsx",
    "src/screens/field-booking/components/schedule-date-strip.tsx",
    "src/screens/field-booking/components/schedule-timeline-card.tsx",
  ];

  for (const relPath of subCycle2UiFiles) {
    const src = readMobileFile(relPath);
    assert.equal(
      /#[0-9a-fA-F]{3,8}\b/.test(src),
      false,
      `${relPath} must not contain raw hex color literals`,
    );
    assert.equal(
      /\brgba?\s*\(/i.test(src),
      false,
      `${relPath} must not contain raw rgb/rgba color literals`,
    );
    assert.equal(
      /\bas\s+any\b|:\s*any\b/.test(src),
      false,
      `${relPath} must not contain any casts or annotations`,
    );
  }

  for (const mediaFile of [
    "src/screens/field-booking/components/schedule-timeline-card.tsx",
    "src/screens/field-booking/components/reserver-profile-modal.tsx",
  ]) {
    const src = readMobileFile(mediaFile);
    assert.equal(src.includes('from "expo-image"'), true);
    assert.equal(src.includes('cachePolicy="memory-disk"'), true);
    assert.equal(src.includes("isSafeFieldImageUrl"), true);
    assert.equal(src.includes("failedImageUrl"), true);
  }

  for (const modalFile of [
    "src/screens/field-booking/components/delete-booking-modal.tsx",
    "src/screens/field-booking/components/reserver-profile-modal.tsx",
  ]) {
    const src = readMobileFile(modalFile);
    assert.equal(src.includes("useModalStatusBar"), true);
    assert.equal(src.includes("useStatusBarSyncedModalVisible"), true);
    assert.equal(src.includes("accessibilityViewIsModal"), true);
    assert.equal(src.includes("navigationBarTranslucent"), true);
    assert.equal(src.includes("topOffset={Math.max(insets.top + 8, 44)}"), true);
    assert.equal(/elevation:\s*([7-9]|\d{2,})/.test(src), false);
  }

  const shellSrc = readMobileFile("src/screens/field-booking/index.tsx");
  assert.equal(shellSrc.includes("windowSize={5}"), true);
  assert.equal(shellSrc.includes("removeClippedSubviews"), true);
  assert.equal(shellSrc.includes("FieldStatusBanners"), true);
});

test("field-logic compose & admin validation helpers enforce §33.2/§33.3 Dhaka rules and sanitization", () => {
  const logic = loadTsModule("src/features/field-booking/field-logic.ts");

  assert.equal(
    logic.sanitizeBookingPurpose("  Cricket\u0007   Final \n Match "),
    "Cricket Final Match",
  );
  assert.equal(
    logic.sanitizeBookingPurpose("x".repeat(300)).length,
    250,
  );

  assert.equal(logic.sanitizeClosedNotice("   \r\n  "), null);
  assert.equal(
    logic.sanitizeClosedNotice("  Rain\r\n  Closed\u0000notice  "),
    "Rain\nClosed notice",
  );

  const range = logic.buildDhakaIsoRange("2026-12-09", "14:00", "16:30");
  assert.equal(range?.startIso, "2026-12-09T08:00:00.000Z");
  assert.equal(range?.endIso, "2026-12-09T10:30:00.000Z");
  assert.equal(range?.durationMinutes, 150);
  assert.equal(logic.buildDhakaIsoRange("2026-02-31", "14:00", "16:00"), null);

  const nowMs = Date.parse("2026-12-09T06:00:00.000Z"); // 2026-12-09 12:00 Dhaka
  assert.equal(
    logic.validateFieldBookingDraft({
      purpose: "a",
      dateYmd: "2026-12-10",
      startTime: "14:00",
      endTime: "16:00",
      nowMs,
    }).ok,
    false,
  );
  assert.equal(
    logic.validateFieldBookingDraft({
      purpose: "Short match",
      dateYmd: "2026-12-10",
      startTime: "14:00",
      endTime: "14:20",
      nowMs,
    }).ok,
    false,
  );
  assert.equal(
    logic.validateFieldBookingDraft({
      purpose: "Long match",
      dateYmd: "2026-12-10",
      startTime: "08:00",
      endTime: "15:00",
      nowMs,
    }).ok,
    false,
  );
  assert.equal(
    logic.validateFieldBookingDraft({
      purpose: "Past slot",
      dateYmd: "2026-12-09",
      startTime: "10:00",
      endTime: "11:00",
      nowMs,
    }).ok,
    false,
  );
  assert.equal(
    logic.validateFieldBookingDraft({
      purpose: "Far future slot",
      dateYmd: "2027-01-20",
      startTime: "14:00",
      endTime: "16:00",
      nowMs,
    }).ok,
    false,
  );

  const valid = logic.validateFieldBookingDraft({
    purpose: "CSE Cricket Match",
    dateYmd: "2026-12-10",
    startTime: "14:00",
    endTime: "16:30",
    nowMs,
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.deepEqual(valid.payload, {
      purpose: "CSE Cricket Match",
      startTime: "2026-12-10T08:00:00.000Z",
      endTime: "2026-12-10T10:30:00.000Z",
    });
  }

  assert.equal(
    logic.hasBookingStarted({ startTime: "2026-12-09T05:00:00.000Z" }, nowMs),
    true,
  );
  assert.equal(
    logic.hasBookingStarted({ startTime: "2026-12-09T07:00:00.000Z" }, nowMs),
    false,
  );
  assert.equal(
    logic.hasBookingStarted({ startTime: "2026-12-09T06:00:00.000Z" }, nowMs),
    false,
  );
  assert.equal(logic.hasBookingStarted(null, nowMs), false);
  assert.equal(logic.hasBookingStarted({ startTime: "invalid" }, nowMs), false);

  // Q1 Sub-cycle 3 runtime boundary tests
  assert.equal(logic.normalizeHHmmTime("9:30"), "09:30");
  assert.equal(logic.normalizeHHmmTime("09:30:45"), "09:30");
  assert.equal(logic.normalizeHHmmTime("23:59:60"), null);
  assert.equal(logic.normalizeHHmmTime("24:00"), null);
  assert.equal(logic.normalizeHHmmTime("12:60"), null);

  const postSlicePurpose = logic.sanitizeBookingPurpose(`${"a".repeat(249)} tail`);
  assert.equal(postSlicePurpose.length, 249);
  const postSliceNotice = logic.sanitizeClosedNotice(`${"b".repeat(499)} tail`);
  assert.equal(postSliceNotice?.length, 499);

  const earlyMorning = logic.buildDhakaIsoRange("2026-12-09", "00:30", "01:30");
  assert.equal(earlyMorning?.startIso, "2026-12-08T18:30:00.000Z");
  assert.equal(earlyMorning?.endIso, "2026-12-08T19:30:00.000Z");
  assert.equal(logic.buildDhakaIsoRange("2026-12-09", "24:00", "25:00"), null);

  const emptySanitized = logic.validateFieldBookingDraft({
    purpose: "   \n\t   ",
    dateYmd: "2026-12-10",
    startTime: "14:00",
    endTime: "16:00",
    nowMs,
  });
  assert.equal(emptySanitized.ok, false);

  const badDateDraft = logic.validateFieldBookingDraft({
    purpose: "Valid Match",
    dateYmd: "2026-02-30",
    startTime: "14:00",
    endTime: "16:00",
    nowMs,
  });
  assert.equal(badDateDraft.ok, false);
  if (!badDateDraft.ok) {
    assert.equal(badDateDraft.title, "Invalid Date or Time");
  }

  // Exact boundary checks at nowMs = 2026-12-09 12:00 Dhaka (06:00Z):
  // - 5m past grace -> 11:55 Dhaka allowed, 11:54 Dhaka rejected
  assert.equal(
    logic.validateFieldBookingDraft({
      purpose: "Grace Edge Ok",
      dateYmd: "2026-12-09",
      startTime: "11:55",
      endTime: "12:30",
      nowMs,
    }).ok,
    true,
  );
  assert.equal(
    logic.validateFieldBookingDraft({
      purpose: "Grace Edge Past",
      dateYmd: "2026-12-09",
      startTime: "11:54",
      endTime: "12:30",
      nowMs,
    }).ok,
    false,
  );
  // - Exact 30m minimum and exact 360m (6h) maximum
  assert.equal(
    logic.validateFieldBookingDraft({
      purpose: "Min 30m Slot",
      dateYmd: "2026-12-10",
      startTime: "14:00",
      endTime: "14:30",
      nowMs,
    }).ok,
    true,
  );
  assert.equal(
    logic.validateFieldBookingDraft({
      purpose: "Max 6h Slot",
      dateYmd: "2026-12-10",
      startTime: "08:00",
      endTime: "14:00",
      nowMs,
    }).ok,
    true,
  );
  // - Exact +30d future day (2027-01-08) allowed, +31d (2027-01-09) rejected
  assert.equal(
    logic.validateFieldBookingDraft({
      purpose: "Horizon Day 30",
      dateYmd: "2027-01-08",
      startTime: "14:00",
      endTime: "15:00",
      nowMs,
    }).ok,
    true,
  );
  assert.equal(
    logic.validateFieldBookingDraft({
      purpose: "Horizon Day 31",
      dateYmd: "2027-01-09",
      startTime: "14:00",
      endTime: "15:00",
      nowMs,
    }).ok,
    false,
  );
});

test("Sub-cycle 3 guards: retired aliases, FIELD_THEME tokens, expo-image, modal UX, presets & AdminRequestsView resilience hold", () => {
  const constantsSrc = readMobileFile("src/screens/field-booking/constants.ts");
  const serviceSrc = readMobileFile("src/services/field-service.ts");
  assert.equal(/\bexport\s+const\s+BENTO\b/.test(constantsSrc), false);
  assert.equal(serviceSrc.includes("closureReason"), false);

  const subCycle3Files = [
    "src/screens/field-booking/hooks/use-field-booking-form.ts",
    "src/screens/field-booking/components/compose/booking-compose-modal.tsx",
    "src/screens/field-booking/components/compose/date-section.tsx",
    "src/screens/field-booking/components/compose/guidelines-card.tsx",
    "src/screens/field-booking/components/compose/purpose-section.tsx",
    "src/screens/field-booking/components/compose/time-section.tsx",
    "src/screens/field-booking/components/admin/admin-booking-card.tsx",
    "src/screens/field-booking/components/admin/admin-filter-modal.tsx",
    "src/screens/field-booking/components/admin/admin-requests-view.tsx",
    "src/screens/field-booking/components/admin/manage-ground-modal.tsx",
  ];

  for (const relPath of subCycle3Files) {
    const src = readMobileFile(relPath);
    assert.equal(
      /\bBENTO\b/.test(src),
      false,
      `${relPath} must use FIELD_THEME instead of deprecated BENTO`,
    );
    assert.equal(
      /#[0-9a-fA-F]{3,8}\b/.test(src),
      false,
      `${relPath} must not contain raw hex color literals`,
    );
    assert.equal(
      /\brgba?\s*\(/i.test(src),
      false,
      `${relPath} must not contain raw rgb/rgba color literals`,
    );
    assert.equal(
      /\bas\s+any\b|:\s*any\b/.test(src),
      false,
      `${relPath} must not contain any casts or annotations`,
    );
  }

  const timeSectionSrc = readMobileFile(
    "src/screens/field-booking/components/compose/time-section.tsx",
  );
  assert.equal(timeSectionSrc.includes("TIME_SLOT_PRESETS"), true);

  const adminCardSrc = readMobileFile(
    "src/screens/field-booking/components/admin/admin-booking-card.tsx",
  );
  assert.equal(adminCardSrc.includes('from "expo-image"'), true);
  assert.equal(adminCardSrc.includes('cachePolicy="memory-disk"'), true);
  assert.equal(adminCardSrc.includes("isSafeFieldImageUrl"), true);
  assert.equal(adminCardSrc.includes("failedImageUrl"), true);
  assert.equal(adminCardSrc.includes("hasBookingStarted"), true);

  const adminListSrc = readMobileFile(
    "src/screens/field-booking/components/admin/admin-requests-view.tsx",
  );
  assert.equal(adminListSrc.includes("deduplicateFieldBookingsById"), true);
  assert.equal(adminListSrc.includes("isFetchNextPageError"), true);
  assert.equal(adminListSrc.includes("FieldListFooter"), true);
  assert.equal(adminListSrc.includes("FieldStatusBanners"), true);
  assert.equal(adminListSrc.includes("windowSize={5}"), true);
  assert.equal(adminListSrc.includes("removeClippedSubviews"), true);
  assert.equal(adminListSrc.includes("maxLength={FIELD_LIMITS.searchMax}"), true);

  const composeSrc = readMobileFile(
    "src/screens/field-booking/components/compose/booking-compose-modal.tsx",
  );
  assert.equal(composeSrc.includes('presentationStyle="fullScreen"'), true);
  assert.equal(composeSrc.includes("is24Hour"), true);
  assert.equal(composeSrc.includes('keyboardDismissMode="on-drag"'), true);
  assert.equal(/onDismiss=\{\(\)\s*=>/.test(composeSrc), false);

  const formHookSrc = readMobileFile(
    "src/screens/field-booking/hooks/use-field-booking-form.ts",
  );
  assert.equal(formHookSrc.includes('Platform.OS !== "ios"'), true);
  assert.equal(formHookSrc.includes("Keyboard.dismiss()"), true);

  const manageModalSrc = readMobileFile(
    "src/screens/field-booking/components/admin/manage-ground-modal.tsx",
  );
  assert.equal(manageModalSrc.includes("wasVisibleRef"), true);
  assert.equal(manageModalSrc.includes("useSoftKeyboardOpen"), true);
  assert.equal(manageModalSrc.includes("flexShrink: 1"), true);
  assert.equal(manageModalSrc.includes('accessibilityRole="switch"'), true);

  const hooksFileSrc = readMobileFile("src/features/field-booking/useFieldBooking.ts");
  assert.equal(
    hooksFileSrc.includes("return queryClient.invalidateQueries({ queryKey: fieldKeys.all })"),
    true,
  );
  assert.equal(
    hooksFileSrc.includes("queryClient.setQueryData(fieldKeys.settings(), updated)"),
    true,
  );

  const controllerSrc = readMobileFile(
    "src/screens/field-booking/hooks/use-field-booking-controller.ts",
  );
  assert.equal(controllerSrc.includes("statusMutatingRef"), true);
  assert.equal(controllerSrc.includes("deleteMutatingRef"), true);
  assert.equal(controllerSrc.includes("settingsMutatingRef"), true);

  assert.equal(/cardPast:\s*\{[^}]*opacity/.test(adminCardSrc), false);
  assert.equal(adminListSrc.includes("!isOffline && isError"), true);
  assert.equal(adminListSrc.includes('clearButtonMode="while-editing"'), false);
  assert.equal(adminListSrc.includes('returnKeyType="search"'), true);

  for (const modalFile of [
    "src/screens/field-booking/components/compose/booking-compose-modal.tsx",
    "src/screens/field-booking/components/admin/admin-filter-modal.tsx",
    "src/screens/field-booking/components/admin/manage-ground-modal.tsx",
  ]) {
    const src = readMobileFile(modalFile);
    assert.equal(src.includes("useModalStatusBar"), true);
    assert.equal(src.includes("useStatusBarSyncedModalVisible"), true);
    assert.equal(src.includes("accessibilityViewIsModal"), true);
    assert.equal(src.includes("navigationBarTranslucent"), true);
    assert.equal(/elevation:\s*([7-9]|\d{2,})/.test(src), false);
    assert.equal(/\bStatusBar\b/.test(src), false);
  }

  for (const keyboardModalFile of [
    "src/screens/field-booking/components/compose/booking-compose-modal.tsx",
    "src/screens/field-booking/components/admin/manage-ground-modal.tsx",
  ]) {
    const src = readMobileFile(keyboardModalFile);
    assert.equal(src.includes("ModalKeyboardAvoidingView"), true);
    assert.equal(src.includes("topOffset={Math.max(insets.top + 8, 44)}"), true);
  }
});
