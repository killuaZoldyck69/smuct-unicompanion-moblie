import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import * as calendarDateUtils from "../src/utils/calendar-date.ts";

const ROOT = process.cwd();

function readSrc(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

describe("Academic Calendar security, DB & reliability audit checks", () => {
  it("extracts backend API error messages safely with fallback via getCalendarApiErrorMessage", () => {
    const start = readSrc("src/services/calendar-service.ts").indexOf(
      "export const getCalendarApiErrorMessage",
    );
    assert.notEqual(start, -1);
    const snippet = readSrc("src/services/calendar-service.ts").slice(
      start,
      readSrc("src/services/calendar-service.ts").indexOf("\n};", start) + 3,
    );
    const { outputText } = ts.transpileModule(snippet, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    });
    const mod = { exports: {} };
    new Function("exports", "module", outputText)(mod.exports, mod);
    const getCalendarApiErrorMessage = mod.exports.getCalendarApiErrorMessage;

    assert.equal(
      getCalendarApiErrorMessage(
        {
          message: "Request failed with status code 422",
          response: { data: { message: "CSV validation failed at Row 2" } },
        },
        "Fallback",
      ),
      "CSV validation failed at Row 2",
    );
    assert.equal(
      getCalendarApiErrorMessage({ message: "Network Error" }, "Fallback"),
      "Network Error",
    );
    assert.equal(
      getCalendarApiErrorMessage({ response: { data: { message: "   " } } }, "Fallback"),
      "Fallback",
    );
    assert.equal(getCalendarApiErrorMessage(null, "Fallback"), "Fallback");
  });

  it("invalidates calendarKeys.upcoming on calendar and event mutations", () => {
    const useScheduleSrc = readSrc("src/features/schedule/useSchedule.ts");
    assert.ok(useScheduleSrc.includes("upcoming: [\"academicEvents\", \"upcoming\"] as const"));
    assert.ok(
      useScheduleSrc.includes("qc.invalidateQueries({ queryKey: calendarKeys.upcoming });"),
      "invalidateCalendarQueries must invalidate calendarKeys.upcoming",
    );
  });

  it("avoids duplicate parallel fetches on student AcademicCalendarScreen mount & refresh", () => {
    const studentScreen = readSrc("src/screens/academic-calendar/index.tsx");
    assert.ok(studentScreen.includes("shouldFetchFallbackList"));
    assert.ok(studentScreen.includes("useAcademicCalendars(shouldFetchFallbackList)"));
    assert.ok(studentScreen.includes("const currentRes = await refetchCurrent();"));
    assert.equal(
      studentScreen.includes("Promise.all([refetchCurrent(), refetchAll()])"),
      false,
      "onRefresh should not unconditionally fire both queries in parallel",
    );
  });

  it("enforces MAX_CSV_BYTES size check before reading file contents into memory", () => {
    const csvModal = readSrc("src/screens/admin-calendar/components/CsvImportModal.tsx");
    assert.ok(csvModal.includes("const MAX_CSV_BYTES = 500_000;"));
    assert.ok(csvModal.includes("asset.size > MAX_CSV_BYTES"));
    assert.ok(csvModal.includes("content.length > MAX_CSV_BYTES"));
    assert.ok(csvModal.includes("getCalendarApiErrorMessage"));
  });

  it("rethrows errors cleanly, rolls back orphaned CSV calendars, and guards concurrent mutations", () => {
    const adminController = readSrc("src/screens/admin-calendar/hooks/useAdminCalendarController.ts");
    const adminModals = readSrc("src/screens/admin-calendar/components/AdminCalendarModals.tsx");
    assert.ok(adminController.includes("getCalendarApiErrorMessage"));
    assert.ok(adminController.includes("isExportingRef"));
    assert.ok(adminController.includes("if (updateStatusMutation.isPending) return;"));
    assert.ok(adminController.includes("if (duplicateCalendarMutation.isPending) return;"));
    assert.ok(adminController.includes("if (deleteCalendarMutation.isPending) return;"));
    assert.ok(adminController.includes("if (deleteEventMutation.isPending) return false;"));
    assert.ok(adminModals.includes("disabled={isCloning}"));
    assert.ok(adminController.includes("let createdCalendarId: string | null = null;"));
    assert.ok(
      adminController.includes("deleteCalendarMutation.mutateAsync(createdCalendarId)"),
      "handleCommitCsvImport must roll back orphaned draft calendar if step 2 fails",
    );

    const nodeModal = readSrc("src/screens/admin-calendar/components/NodeInspectorModal.tsx");
    const createModal = readSrc("src/screens/admin-calendar/components/CreateCalendarModal.tsx");
    const audienceModal = readSrc("src/screens/admin-calendar/components/EditAudienceModal.tsx");
    assert.ok(nodeModal.includes("getCalendarApiErrorMessage"));
    assert.ok(createModal.includes("getCalendarApiErrorMessage"));
    assert.ok(audienceModal.includes("getCalendarApiErrorMessage"));
    assert.ok(audienceModal.includes('targetBatch: isGlobal ? "" : targetBatch.trim()'));
  });

  it("formats local picker dates via formatLocalDateYmd without UTC -1 day shift", () => {
    const localMidnight = new Date(2026, 7, 22, 0, 5, 0);
    assert.equal(calendarDateUtils.formatLocalDateYmd(localMidnight), "2026-08-22");
    const nodeModal = readSrc("src/screens/admin-calendar/components/NodeInspectorModal.tsx");
    assert.ok(nodeModal.includes("formatLocalDateYmd"));
    assert.equal(nodeModal.includes("selectedDate.toISOString()"), false);
  });

  it("propagates EXAM WEEK across the full week, preserves cross-month spans, and aligns dedup counts", () => {
    let utilsSrc = readSrc("src/screens/academic-calendar/utils.ts");
    utilsSrc = utilsSrc
      .replace(/^import[^;]*@\/services\/calendar-service[^;]*;\r?\n/gm, "")
      .replace(
        /import\s*\{[\s\S]*?\}\s*from\s*"@\/utils\/calendar-date";\r?\n/,
        "",
      );
    const { outputText } = ts.transpileModule(utilsSrc, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    });
    const mod = { exports: {} };
    new Function(
      "exports",
      "module",
      "formatEventDate",
      "formatLocalDateYmd",
      "getMonthAndDay",
      outputText,
    )(
      mod.exports,
      mod,
      calendarDateUtils.formatEventDate,
      calendarDateUtils.formatLocalDateYmd,
      calendarDateUtils.getMonthAndDay,
    );
    const calendarUtils = mod.exports;
    const events = [
      {
        id: "ev-1",
        calendarId: "cal-1",
        title: "Regular Session",
        category: "CLASS",
        startDate: "2026-09-26",
        endDate: null,
        weekNumber: 8,
        isHoliday: false,
        isAllDay: true,
        createdAt: "2026-08-01T00:00:00.000Z",
      },
      {
        id: "ev-2",
        calendarId: "cal-1",
        title: "Regular Session",
        category: "DEADLINE",
        startDate: "2026-09-26",
        endDate: null,
        weekNumber: 8,
        isHoliday: false,
        isAllDay: true,
        createdAt: "2026-08-01T00:00:00.000Z",
      },
      {
        id: "ev-3",
        calendarId: "cal-1",
        title: "Mid-term Examination",
        category: "EXAM",
        startDate: "2026-09-28",
        endDate: "2026-10-15",
        weekNumber: 8,
        isHoliday: false,
        isAllDay: true,
        createdAt: "2026-08-01T00:00:00.000Z",
      },
    ];

    const deduped = calendarUtils.dedupeCalendarEvents(events);
    assert.equal(deduped.length, 3, "Events with distinct categories must not be deduplicated together");
    const groups = calendarUtils.groupEventsChronologically(events, 8);
    assert.equal(groups[0]?.weekHeading?.hasExam, true, "First date group in week must inherit EXAM WEEK when an exam falls later in the week");

    const rowSrc = readSrc("src/screens/admin-calendar/components/NestedTimelineEventRow.tsx");
    assert.ok(rowSrc.includes("export { getDateBlockInfo }"));
    assert.deepEqual(
      calendarDateUtils.getDateBlockInfo("2026-09-30", "2026-10-15"),
      { month: "SEP–OCT", dayText: "30–15", isSpan: true },
    );
  });

  it("enforces inline confirm modal, keyboard avoidance, timeouts, virtualization, contrast & modern FileSystem", () => {
    const confirmModal = readSrc("src/screens/admin-calendar/components/AdminConfirmModal.tsx");
    assert.ok(confirmModal.includes("renderInline"));
    assert.ok(confirmModal.includes('btnBg: "#b45309"'));
    assert.ok(confirmModal.includes('btnBg: "#047857"'));

    const nodeModal = readSrc("src/screens/admin-calendar/components/NodeInspectorModal.tsx");
    const createModal = readSrc("src/screens/admin-calendar/components/CreateCalendarModal.tsx");
    const audienceModal = readSrc("src/screens/admin-calendar/components/EditAudienceModal.tsx");
    const csvModal = readSrc("src/screens/admin-calendar/components/CsvImportModal.tsx");

    assert.ok(nodeModal.includes("renderInline={true}"));
    for (const modalSrc of [nodeModal, createModal, audienceModal, csvModal]) {
      assert.ok(modalSrc.includes("ModalKeyboardAvoidingView"));
      assert.ok(modalSrc.includes('accessibilityLabel="Close modal"'));
    }

    const calService = readSrc("src/services/calendar-service.ts");
    assert.ok(calService.includes("export const CALENDAR_REQUEST_TIMEOUT_MS = 45_000;"));
    assert.ok(calService.includes("signal?: AbortSignal"));

    const studentScreen = readSrc("src/screens/academic-calendar/index.tsx");
    assert.ok(studentScreen.includes("<FlatList"));
    assert.ok(studentScreen.includes("autoScrollTimerRef"));
    assert.ok(studentScreen.includes("colors.slate600"));

    const adminScreen = readSrc("src/screens/admin-calendar/index.tsx");
    const adminController = readSrc("src/screens/admin-calendar/hooks/useAdminCalendarController.ts");
    const adminListView = readSrc("src/screens/admin-calendar/components/AdminCalendarListView.tsx");
    const adminDetailView = readSrc("src/screens/admin-calendar/components/AdminCalendarDetailView.tsx");
    const csvIo = readSrc("src/screens/admin-calendar/utils/csv-file-io.ts");
    assert.ok(adminController.includes("isErrorCalendars"));
    assert.ok(adminController.includes("isErrorCalendarDetail"));
    assert.ok(adminListView.includes("<FlatList"));
    assert.ok(adminDetailView.includes("<FlatList"));
    assert.equal(adminScreen.includes("expo-file-system/legacy"), false);
    assert.equal(csvIo.includes("expo-file-system/legacy"), false);
    assert.equal(csvModal.includes("expo-file-system/legacy"), false);

    const eventRow = readSrc("src/screens/admin-calendar/components/NestedTimelineEventRow.tsx");
    assert.ok(eventRow.includes("{isMenuOpen && ("));

    const weekCard = readSrc("src/screens/admin-calendar/components/WeekBentoContainer.tsx");
    assert.ok(weekCard.includes('backgroundColor: "#b45309"'));

    const studentEventCard = readSrc("src/screens/academic-calendar/components/timeline-event-card.tsx");
    assert.ok(studentEventCard.includes('backgroundColor: "#0e7490"'));
  });

  it("enforces Android Bento UI/UX consistency, pagination clearance, contrast, and responsive layout fixes", () => {
    const studentConstants = readSrc("src/screens/academic-calendar/constants.ts");
    const adminConstants = readSrc("src/screens/admin-calendar/constants.ts");
    for (const src of [studentConstants, adminConstants]) {
      assert.ok(src.includes('from "@/theme/colors"'));
      assert.ok(src.includes("cardRadius: 20"));
      assert.ok(src.includes("colors.semantic.violet.deep"));
      assert.ok(src.includes("colors.semantic.rose.deep"));
      assert.ok(src.includes("colors.semantic.amber.deep"));
      assert.ok(src.includes("colors.semantic.emerald.darker"));
      assert.ok(src.includes('"#0e7490"'));
    }

    const studentScreen = readSrc("src/screens/academic-calendar/index.tsx");
    const dateStripSrc = readSrc("src/screens/academic-calendar/components/calendar-date-strip.tsx");
    assert.ok(studentScreen.includes('from "expo-status-bar"'));
    assert.ok(studentScreen.includes('edges={isPreviewMode ? [] : ["top"]}'));
    assert.ok(studentScreen.includes("useWindowDimensions"));
    assert.ok(studentScreen.includes("maxWidth: 760"));
    assert.ok(studentScreen.includes("activeCalendar.academicYear"));
    assert.equal(studentScreen.includes("borderless: true"), false);
    assert.equal(
      studentScreen.slice(studentScreen.indexOf("backBtn:"), studentScreen.indexOf("btnPressed:")).includes("pillRadius"),
      false,
    );
    assert.equal(dateStripSrc.includes("borderless: true"), false);

    const adminScreen = readSrc("src/screens/admin-calendar/index.tsx");
    const adminListView = readSrc("src/screens/admin-calendar/components/AdminCalendarListView.tsx");
    const adminDetailView = readSrc("src/screens/admin-calendar/components/AdminCalendarDetailView.tsx");
    assert.ok(adminScreen.includes('from "expo-status-bar"'));
    assert.ok(adminScreen.includes("useWindowDimensions"));
    assert.ok(adminListView.includes("AdminStatusTabsSkeleton"));
    assert.ok(adminListView.includes("ListFooterComponent"));
    assert.ok(adminListView.includes("onEndReached"));
    assert.ok(adminListView.includes("onEndReachedThreshold"));
    assert.ok(adminListView.includes("RefreshControl"));
    assert.equal(adminListView.includes("paginationBar"), false);
    assert.ok(adminListView.includes("insets.bottom + 112"));
    assert.ok(adminDetailView.includes("CATEGORY_VISUALS"));
    assert.equal(adminDetailView.includes("borderless: true"), false);

    const skeletonSrc = readSrc("src/screens/admin-calendar/components/AdminCalendarSkeleton.tsx");
    assert.ok(skeletonSrc.includes("export const AdminStatusTabsSkeleton"));
    const listSkeletonStart = skeletonSrc.indexOf("export const AdminCalendarListSkeleton");
    const listSkeletonEnd = skeletonSrc.indexOf("export const AdminCalendarDetailSkeleton");
    assert.equal(
      skeletonSrc.slice(listSkeletonStart, listSkeletonEnd).includes("styles.tabsRow"),
      false,
      "AdminCalendarListSkeleton must not duplicate tabsRow",
    );

    const actionTiles = readSrc("src/screens/admin-calendar/components/ActionTilesRow.tsx");
    assert.ok(actionTiles.includes("Pressable"));
    assert.ok(actionTiles.includes("android_ripple"));
    assert.ok(actionTiles.includes("useWindowDimensions"));
    assert.ok(actionTiles.includes("colors.semantic.amber.deep"));

    const nodeModal = readSrc("src/screens/admin-calendar/components/NodeInspectorModal.tsx");
    assert.ok(nodeModal.includes("ALL_EVENT_CATEGORIES.map"));
    assert.ok(nodeModal.includes("borderTopLeftRadius: 24"));
    assert.ok(nodeModal.includes("useWindowDimensions"));

    const createModal = readSrc("src/screens/admin-calendar/components/CreateCalendarModal.tsx");
    const audienceModal = readSrc("src/screens/admin-calendar/components/EditAudienceModal.tsx");
    const csvModal = readSrc("src/screens/admin-calendar/components/CsvImportModal.tsx");
    for (const modalSrc of [createModal, audienceModal, csvModal, nodeModal]) {
      assert.ok(modalSrc.includes("accessibilityState={{"));
      assert.ok(modalSrc.includes("disabled:"));
      assert.ok(modalSrc.includes("returnKeyType="));
    }
  });

  it("enforces calendar code-quality refactors: canonical service exports, shared date formatters, modular admin UI", () => {
    const calService = readSrc("src/services/calendar-service.ts");
    assert.equal(/\bexport const \w+API\b/.test(calService), false);
    assert.equal(calService.includes('"6 Months" | "4 Months" | string'), false);

    assert.equal(calendarDateUtils.formatEventDate("2026-08-05", "2026-08-08"), "5 – 8 Aug");
    assert.equal(calendarDateUtils.formatDisplayDateRange("2026-09-29", "2026-10-02"), "Sep 29 – Oct 2, 2026");
    assert.equal(calendarDateUtils.formatFormattedDateRange("2026-08-22", "2026-08-28"), "22 – 28 Aug 2026");
    assert.equal(calendarDateUtils.formatEventMonthYear("2026-08-05"), "AUG 2026");

    const studentUtils = readSrc("src/screens/academic-calendar/utils.ts");
    const adminConstants = readSrc("src/screens/admin-calendar/constants.ts");
    assert.equal(studentUtils.includes("getEventDatesSet"), false);
    assert.equal(adminConstants.includes("ALL_SMUCT_PROGRAMS"), false);

    const adminScreenLines = readSrc("src/screens/admin-calendar/index.tsx").split(/\r?\n/).length;
    assert.ok(adminScreenLines <= 250, `Expected slim AdminCalendarScreen, got ${adminScreenLines} lines`);

    const controllerSrc = readSrc("src/screens/admin-calendar/hooks/useAdminCalendarController.ts");
    const mutationHandlersSrc = controllerSrc.slice(controllerSrc.indexOf("const handleStatusChange"));
    assert.equal(mutationHandlersSrc.includes("refetchCalendars()"), false);
    assert.equal(mutationHandlersSrc.includes("refetchCalendarDetail()"), false);
    assert.ok(controllerSrc.includes("new Set<string>()"));
    assert.ok(controllerSrc.includes("handleLoadMoreCalendars"));

    const useScheduleSrc = readSrc("src/features/schedule/useSchedule.ts");
    assert.ok(useScheduleSrc.includes("useInfiniteQuery<AcademicCalendarListResponse, Error>"));
    assert.ok(useScheduleSrc.includes("getNextPageParam"));

    const createModalSrc = readSrc("src/screens/admin-calendar/components/CreateCalendarModal.tsx");
    const editAudienceSrc = readSrc("src/screens/admin-calendar/components/EditAudienceModal.tsx");
    assert.equal(createModalSrc.includes('useState("Summer 2026")'), false);
    assert.equal(editAudienceSrc.includes('useState<string>("2026")'), false);
    assert.equal(editAudienceSrc.includes("|| 2026"), false);
  });
});
