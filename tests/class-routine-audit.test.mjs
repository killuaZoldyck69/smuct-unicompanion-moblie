import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  buildClassNoticeSubmission,
  calculateClassInterval,
  formatDateTo12hTime,
  formatDhakaFullDate,
  formatDhakaShortDate,
  formatLocalDateYmd,
  getCurrentWeekDays,
  getDhakaDateParts,
  getEffectiveClassTimes,
  getEffectiveSessionWindow,
  getScheduleRoomLabel,
  isClassNoticeEffective,
  isRoutineItemLiveNow,
  normalizeSafeMeetUrl,
  normalizeScheduleStartTime,
  normalizeWeekday,
  parseScheduleTimeToDate,
  parseWeeklySchedule,
  resolveUpcomingDateForWeekday,
  shiftSameDayMinutes,
  updateEndMinuteSameDay,
  updateStartMinuteSameDay,
  validateScheduleTimeRanges,
} from "../src/screens/schedule/schedule-logic.ts";

const ROOT = process.cwd();

function readSrc(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

describe("Class Routine schedule-logic fixes (F3, F4, F5, F10, F14)", () => {
  it("parses en-dash, em-dash, and hyphen TIME_CHANGE ranges and orders nextClass chronologically", () => {
    const mondayAt0930 = new Date("2026-11-09T09:30:00+06:00");
    const todayIso = mondayAt0930.toISOString();

    const enDashItem = {
      id: "h1-Monday-08:30 AM",
      hubId: "h1",
      courseCode: "CSE-202",
      courseName: "Database",
      day: "Monday",
      startTime: "08:30 AM",
      endTime: "10:00 AM",
      room: "202",
      duration: "1h 30m",
      sortValue: 510,
      activeNotice: {
        id: "n1",
        hubId: "h1",
        authorId: "t1",
        type: "TIME_CHANGE",
        message: "Rescheduled",
        targetDay: "Monday",
        effectiveDate: todayIso,
        newTime: "11:30 AM – 01:00 PM",
        isActive: true,
        createdAt: todayIso,
      },
    };

    assert.deepEqual(getEffectiveClassTimes(enDashItem), {
      startTime: "11:30 AM",
      endTime: "01:00 PM",
    });
    assert.deepEqual(getEffectiveSessionWindow(enDashItem), {
      startMin: 11 * 60 + 30,
      endMin: 13 * 60,
    });

    const parsed = parseWeeklySchedule(
      [
        {
          id: "m1",
          role: "STUDENT",
          hub: {
            id: "hub-later",
            courseCode: "CSE-202",
            courseName: "Database",
            weeklyClassSchedule: [
              {
                day: "monday",
                startTime: "08:30 AM",
                endTime: "10:00 AM",
                room: "202",
              },
            ],
            classNotices: [
              {
                id: "n-move",
                hubId: "hub-later",
                authorId: "u1",
                type: "TIME_CHANGE",
                message: "Moved to 11:30",
                targetDay: "MONDAY",
                effectiveDate: todayIso,
                newTime: "11:30 AM – 01:00 PM",
                isActive: true,
                createdAt: todayIso,
              },
            ],
          },
        },
        {
          id: "m2",
          role: "STUDENT",
          hub: {
            id: "hub-next",
            courseCode: "CSE-305",
            courseName: "Networks",
            weeklyClassSchedule: [
              {
                day: "Monday",
                startTime: "10:00 AM",
                endTime: "11:30 AM",
                room: "Room 305",
              },
            ],
            classNotices: [],
          },
        },
      ],
      mondayAt0930,
    );

    assert.equal(parsed.todayStats.nextClass?.courseCode, "CSE-305");
    assert.equal(parsed.scheduleSections[0].data[0].courseCode, "CSE-305");
    assert.equal(parsed.scheduleSections[0].data[1].courseCode, "CSE-202");

    const interval = calculateClassInterval(
      parsed.scheduleSections[0].data[0],
      parsed.scheduleSections[0].data[1],
    );
    assert.equal(interval?.isBackToBack, true);
  });

  it("excludes CANCELLED sessions from live status and validates safe meet URLs and room labels", () => {
    const mondayAt1030 = new Date("2026-11-09T10:30:00+06:00");
    const cancelledItem = {
      id: "h1-Monday-10:00 AM",
      hubId: "h1",
      courseCode: "CSE-301",
      courseName: "Algorithms",
      day: "Monday",
      startTime: "10:00 AM",
      endTime: "11:30 AM",
      room: "Room 402",
      duration: "1h 30m",
      sortValue: 600,
      activeNotice: {
        id: "n-cancel",
        hubId: "h1",
        authorId: "t1",
        type: "CANCELLED",
        message: "Cancelled",
        targetDay: "Monday",
        effectiveDate: "2026-11-09",
        isActive: true,
        createdAt: mondayAt1030.toISOString(),
      },
    };

    assert.equal(isRoutineItemLiveNow(cancelledItem, mondayAt1030), false);
    assert.equal(getScheduleRoomLabel("Room 402", null), "Room 402");
    assert.equal(getScheduleRoomLabel("402", null), "Room 402");
    assert.equal(
      getScheduleRoomLabel("402", { type: "ROOM_CHANGE", newRoom: "Lab 3" }),
      "Room Lab 3",
    );

    assert.equal(
      normalizeSafeMeetUrl("meet.google.com/abc-defg-hij"),
      "https://meet.google.com/abc-defg-hij",
    );
    assert.equal(normalizeSafeMeetUrl("javascript:alert(1)"), null);
    assert.equal(normalizeSafeMeetUrl("tel:+8801700000000"), null);
  });

  it("supports advance weekday notices across the current week without leaking onto Today", () => {
    const sundayMorning = new Date("2026-11-08T09:00:00+06:00"); // Sun Nov 8 Dhaka
    const wednesdayDate = resolveUpcomingDateForWeekday(
      "Wednesday",
      sundayMorning,
    );
    const wedParts = getDhakaDateParts(wednesdayDate);
    assert.equal(wedParts.year, 2026);
    assert.equal(wedParts.month, 11);
    assert.equal(wedParts.day, 11);

    assert.equal(
      isClassNoticeEffective("2026-11-11", sundayMorning, sundayMorning),
      false,
    );
    assert.equal(
      isClassNoticeEffective("2026-11-11", wednesdayDate, sundayMorning),
      true,
    );

    const wednesdayEvening = new Date("2026-11-11T20:00:00+06:00");
    assert.equal(
      isClassNoticeEffective("2026-11-11", wednesdayEvening, wednesdayEvening),
      true,
    );

    const parsedOnSunday = parseWeeklySchedule(
      [
        {
          id: "m1",
          role: "STUDENT",
          hub: {
            id: "hub-wed",
            courseCode: "CSE-401",
            courseName: "AI",
            weeklyClassSchedule: [
              { day: "Sunday", startTime: "09:00 AM", endTime: "10:30 AM", room: "101" },
              { day: "Wednesday", startTime: "11:00 AM", endTime: "12:30 PM", room: "404" },
              { day: "Wednesday", startTime: "11:00 AM", endTime: "12:30 PM", room: "405" },
            ],
            classNotices: [
              {
                id: "n-wed",
                hubId: "hub-wed",
                authorId: "u1",
                type: "CANCELLED",
                message: "Cancelled Wednesday",
                targetDay: "Wednesday",
                effectiveDate: "2026-11-11",
                isActive: true,
                createdAt: sundayMorning.toISOString(),
              },
            ],
          },
        },
      ],
      sundayMorning,
    );

    const sundayClasses = parsedOnSunday.scheduleSections.find(
      (s) => s.title === "Sunday",
    )?.data;
    const wednesdayClasses = parsedOnSunday.scheduleSections.find(
      (s) => s.title === "Wednesday",
    )?.data;
    assert.equal(sundayClasses?.[0]?.activeNotice, undefined);
    assert.equal(wednesdayClasses?.[0]?.activeNotice?.id, "n-wed");
    assert.notEqual(wednesdayClasses?.[0]?.id, wednesdayClasses?.[1]?.id);
    assert.equal(normalizeWeekday("  wednesday "), "Wednesday");
  });

  it("clamps rescheduled times inside same day and gates payload fields by notice type", () => {
    const shifted = shiftSameDayMinutes(23 * 60 + 30, 23 * 60 + 50, 60);
    assert.ok(shifted.startMin < shifted.endMin);
    assert.ok(shifted.endMin <= 1439);

    const startUpdated = updateStartMinuteSameDay(23 * 60 + 40, 10 * 60, 80);
    assert.equal(startUpdated.startMin, 23 * 60 + 40);
    assert.equal(startUpdated.endMin, 1439);

    const endUpdated = updateEndMinuteSameDay(10 * 60, 9 * 60, 80);
    assert.equal(endUpdated.endMin, 9 * 60);
    assert.equal(endUpdated.startMin, 9 * 60 - 80);

    const sunday = new Date("2026-11-08T09:00:00+06:00");
    const cancelledBuild = buildClassNoticeSubmission({
      selectedType: "CANCELLED",
      day: "Wednesday",
      startTime: "9:00 AM",
      message: "Suspended",
      newRoom: "Lab 4",
      reschedStartMin: 600,
      reschedEndMin: 690,
      meetUrl: "https://meet.google.com/abc-defg-hij",
      now: sunday,
    });
    assert.equal(cancelledBuild.ok, true);
    if (cancelledBuild.ok) {
      assert.equal(cancelledBuild.payload.effectiveDate, "2026-11-11");
      assert.equal(cancelledBuild.payload.targetStartTime, "09:00 AM");
      assert.equal(cancelledBuild.payload.newRoom, undefined);
      assert.equal(cancelledBuild.payload.newTime, undefined);
      assert.equal(cancelledBuild.payload.meetUrl, undefined);
    }

    const badMeetBuild = buildClassNoticeSubmission({
      selectedType: "ONLINE_CLASS",
      day: "Monday",
      message: "",
      newRoom: "",
      reschedStartMin: 600,
      reschedEndMin: 690,
      meetUrl: "javascript:alert(1)",
      now: sunday,
    });
    assert.equal(badMeetBuild.ok, false);
  });

  it("serializes hub times locale-independently, parses U+202F PM times, validates ranges, and aligns 7-day strip", () => {
    const afternoon = new Date(2026, 10, 12, 14, 30, 0);
    assert.equal(formatDateTo12hTime(afternoon), "02:30 PM");
    assert.equal(formatDateTo12hTime(new Date("invalid")), "10:00 AM");

    const parsedNarrowNbsp = parseScheduleTimeToDate("02:30\u202FPM");
    assert.equal(parsedNarrowNbsp.getHours(), 14);
    assert.equal(parsedNarrowNbsp.getMinutes(), 30);

    const equalStart = new Date(2026, 10, 12, 10, 0, 0);
    const equalEnd = new Date(2026, 10, 12, 10, 0, 0);
    const validEnd = new Date(2026, 10, 12, 11, 30, 0);
    assert.equal(
      validateScheduleTimeRanges([{ startTime: equalStart, endTime: equalEnd }]).ok,
      false,
    );
    assert.equal(
      validateScheduleTimeRanges([{ startTime: validEnd, endTime: equalStart }]).ok,
      false,
    );
    assert.equal(
      validateScheduleTimeRanges([{ startTime: equalStart, endTime: validEnd }]).ok,
      true,
    );

    const thursdayNov12 = new Date("2026-11-12T09:00:00+06:00");
    const rollingDays = getCurrentWeekDays(new Map([["Monday", 2]]), thursdayNov12);
    assert.equal(rollingDays[0].dayName, "Thursday");
    assert.equal(rollingDays[0].isToday, true);
    assert.equal(rollingDays[0].dateNumber, 12);
    const mondayChip = rollingDays.find((d) => d.dayName === "Monday");
    const mondayUpcoming = resolveUpcomingDateForWeekday("Monday", thursdayNov12);
    assert.equal(mondayChip?.dateNumber, getDhakaDateParts(mondayUpcoming).day);
    assert.equal(mondayChip?.dateNumber, 16);
  });

  it("aligns campus dates/weekdays to Asia/Dhaka (UTC+6) and isolates same-day multi-slot notices", () => {
    // 2026-11-08T19:30:00Z === Monday 2026-11-09 01:30 AM in Asia/Dhaka
    const utcEveningDhakaMonday = new Date("2026-11-08T19:30:00.000Z");
    assert.equal(getDhakaDateParts(utcEveningDhakaMonday).weekday, "Monday");
    assert.equal(formatLocalDateYmd(utcEveningDhakaMonday), "2026-11-09");
    assert.equal(formatDhakaShortDate(utcEveningDhakaMonday), "Nov 9");
    assert.equal(
      formatDhakaFullDate(utcEveningDhakaMonday),
      "November 9, 2026",
    );
    assert.equal(
      getCurrentWeekDays(new Map(), utcEveningDhakaMonday)[0].dayName,
      "Monday",
    );
    assert.equal(normalizeScheduleStartTime("9:00"), "09:00 AM");

    const multiSlotSchedule = parseWeeklySchedule(
      [
        {
          id: "m-multi",
          role: "STUDENT",
          hub: {
            id: "hub-multi",
            courseCode: "CSE-310",
            courseName: "Operating Systems",
            weeklyClassSchedule: [
              { day: "Monday", startTime: "09:00 AM", endTime: "10:30 AM", room: "401" },
              { day: "Monday", startTime: "02:00 PM", endTime: "03:30 PM", room: "Lab 2" },
            ],
            classNotices: [
              {
                id: "n-morning-only",
                hubId: "hub-multi",
                authorId: "u1",
                type: "CANCELLED",
                message: "Morning slot cancelled",
                targetDay: "Monday",
                targetStartTime: "09:00 AM",
                effectiveDate: "2026-11-09",
                isActive: true,
                createdAt: utcEveningDhakaMonday.toISOString(),
              },
            ],
          },
        },
      ],
      utcEveningDhakaMonday,
    );

    assert.equal(multiSlotSchedule.todayStats.weekday, "Monday");
    assert.equal(multiSlotSchedule.todayStats.totalClassesToday, 2);
    assert.equal(multiSlotSchedule.todayStats.activeClassesCountToday, 1);
    const mondayItems = multiSlotSchedule.scheduleSections[0].data;
    assert.equal(mondayItems[0].activeNotice?.id, "n-morning-only");
    assert.equal(mondayItems[1].activeNotice, undefined);

    // Legacy notice without targetStartTime applies to unmatched slots as fallback
    const legacyFallback = parseWeeklySchedule(
      [
        {
          id: "m-legacy",
          role: "STUDENT",
          hub: {
            id: "hub-legacy",
            courseCode: "CSE-311",
            courseName: "Compilers",
            weeklyClassSchedule: [
              { day: "Monday", startTime: "11:00 AM", endTime: "12:30 PM", room: "502" },
            ],
            classNotices: [
              {
                id: "n-legacy-day",
                hubId: "hub-legacy",
                authorId: "u1",
                type: "ROOM_CHANGE",
                message: "Room changed",
                targetDay: "Monday",
                targetStartTime: null,
                newRoom: "505",
                effectiveDate: "2026-11-09",
                isActive: true,
                createdAt: utcEveningDhakaMonday.toISOString(),
              },
            ],
          },
        },
      ],
      utcEveningDhakaMonday,
    );
    assert.equal(
      legacyFallback.scheduleSections[0].data[0].activeNotice?.id,
      "n-legacy-day",
    );
  });
});

describe("Class Routine mobile regression & UI token guards", () => {
  it("removes dead schedule-hero-card.tsx and enforces zero inline color literals in schedule/", () => {
    assert.equal(
      fs.existsSync(
        path.join(
          ROOT,
          "src/screens/schedule/components/schedule-hero-card.tsx",
        ),
      ),
      false,
    );

    const scheduleDir = path.join(ROOT, "src/screens/schedule");
    const files = [];
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(ts|tsx)$/.test(entry.name)) files.push(full);
      }
    };
    walk(scheduleDir);

    const colorLiteralRegex = /#[0-9a-fA-F]{3,8}\b|rgba?\(/;
    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      assert.equal(
        colorLiteralRegex.test(content),
        false,
        `Unexpected inline color literal in ${path.relative(ROOT, file)}`,
      );
    }
  });

  it("enforces accessibility, admin guard, offline handling, timeouts, and notification routing", () => {
    const cardSrc = readSrc("src/screens/schedule/components/class-routine-card.tsx");
    assert.equal(cardSrc.includes("accessible={true}\n      accessibilityRole=\"summary\""), false);
    assert.match(cardSrc, /parseSemesterDisplay/);
    assert.match(cardSrc, /normalizeSafeMeetUrl/);

    const modalSrc = readSrc("src/screens/schedule/components/class-notice-modal.tsx");
    assert.match(modalSrc, /ModalKeyboardAvoidingView/);
    assert.match(modalSrc, /navigationBarTranslucent=\{true\}/);
    assert.equal((modalSrc.match(/<Modal\b/g) ?? []).length, 1);
    assert.equal(
      (
        readSrc(
          "src/screens/schedule/components/class-notice-time-picker.tsx",
        ).match(/<Modal\b/g) ?? []
      ).length,
      0,
    );
    assert.match(modalSrc, /useCreateClassNotice/);
    assert.match(modalSrc, /useDeleteClassNotice/);
    assert.match(modalSrc, /useNetworkStatus/);

    const screenSrc = readSrc("src/screens/schedule/index.tsx");
    const clockSrc = readSrc("src/hooks/use-minute-clock.ts");
    const timelineRowSrc = readSrc("src/screens/schedule/components/schedule-timeline-row.tsx");
    const noticePresSrc = readSrc("src/screens/schedule/notice-presentation.ts");

    assert.match(screenSrc, /Redirect href="\/\(tabs\)"/);
    assert.match(screenSrc, /useNetworkStatus/);
    assert.match(screenSrc, /useMinuteClock/);
    assert.match(clockSrc, /AppState\.addEventListener/);
    assert.match(screenSrc, /StatusBar style="dark"/);

    const hubServiceSrc = readSrc("src/services/hub-service.ts");
    assert.match(hubServiceSrc, /HUB_SCHEDULE_TIMEOUT_MS = 45_000/);
    assert.match(hubServiceSrc, /signal\?: AbortSignal/);

    const notifConstantsSrc = readSrc("src/screens/notifications/constants.ts");
    assert.match(notifConstantsSrc, /CLASS_REMINDER:\s*"clock"/);

    const staffBtnPos = cardSrc.indexOf("styles.staffNoticeBtn");
    const textRolePos = cardSrc.indexOf('accessibilityRole="text"');
    assert.ok(staffBtnPos !== -1 && textRolePos !== -1 && staffBtnPos < textRolePos);
    assert.match(noticePresSrc, /Class Cancelled \(\$\{ctx\.day\}\)/);
    assert.match(cardSrc, /colors\.semantic\.sky\.deep/);
    assert.match(cardSrc, /colors\.semantic\.red\.deep/);

    assert.match(screenSrc, /prevTodayRef/);
    assert.match(timelineRowSrc, /isToday && isRoutineItemLiveNow\(item, now\)/);

    assert.match(modalSrc, /flex:\s*1,\s*width:\s*"100%"/);
    assert.match(modalSrc, /maxHeight:\s*"100%"/);
    assert.match(modalSrc, /\[visible,\s*item\?\.day\]/);

    const createHubUseSrc = readSrc("src/screens/hubs/components/create-hub/use-create-hub.ts");
    assert.match(createHubUseSrc, /formatDateTo12hTime/);
    assert.equal(createHubUseSrc.includes(".toLocaleTimeString("), false);
    assert.match(createHubUseSrc, /validateScheduleTimeRanges/);
    assert.match(
      readSrc("src/screens/hub-detail/components/edit-hub/utils.ts"),
      /parseScheduleTimeToDate/,
    );
    assert.match(
      readSrc("src/screens/hub-detail/components/edit-hub/use-edit-hub.ts"),
      /validateScheduleTimeRanges/,
    );

    const homeSectionSrc = readSrc("src/screens/home/components/todays-classes-section.tsx");
    assert.match(homeSectionSrc, /activeClassesCountToday/);
    assert.match(homeSectionSrc, /normalizeSafeMeetUrl/);
    assert.match(homeSectionSrc, /getScheduleRoomLabel/);
    assert.match(homeSectionSrc, /isTimeChange/);
    assert.equal(homeSectionSrc.includes("handleOpenLink(notice.meetUrl)"), false);

    const observerSrc = readSrc("src/features/notifications/useNotificationObserver.ts");
    const notifLogicSrc = readSrc("src/features/notifications/notification-logic.ts");
    assert.match(observerSrc, /getHubQueryKeysToInvalidateForRoute/);
    assert.match(notifLogicSrc, /segments\.includes\("my-schedule"\)/);
    assert.match(notifLogicSrc, /\["myHubs"\]/);
    assert.match(
      readSrc("src/app/_layout.tsx"),
      /export\s*\{\s*ErrorBoundary\s*\}\s*from\s*"expo-router"/,
    );
  });

  it("enforces Android UI/UX & Bento consistency fixes across Class Routine screens", () => {
    const screenSrc = readSrc("src/screens/schedule/index.tsx");
    const timelineRowSrc = readSrc("src/screens/schedule/components/schedule-timeline-row.tsx");
    assert.match(screenSrc, /<SectionList/);
    assert.match(screenSrc, /!isInitialLoading && !showFatalError/);
    assert.match(screenSrc, /from "expo-image"/);
    assert.match(timelineRowSrc, /breakPill:\s*\{[\s\S]*?flexWrap:\s*"wrap"/);
    assert.equal(screenSrc.includes("elevation: 1.5"), false);
    assert.match(timelineRowSrc, /streamlineNodeLive:\s*\{[\s\S]*?colors\.semantic\.red\.deep/);
    assert.match(timelineRowSrc, /streamlineNodeNext:\s*\{[\s\S]*?colors\.semantic\.sky\.deep/);

    const filtersSrc = readSrc("src/screens/schedule/components/schedule-day-filters.tsx");
    assert.match(filtersSrc, /isLoading\?: boolean/);
    assert.match(filtersSrc, /accessibilityRole="tablist"/);
    assert.equal(filtersSrc.includes("opacity: 0.68"), false);
    assert.match(filtersSrc, /dateCardEmpty:\s*\{[\s\S]*?colors\.slate50/);
    assert.match(filtersSrc, /textMuted:\s*\{[\s\S]*?colors\.slate600/);

    const statesSrc = readSrc("src/screens/schedule/components/schedule-states.tsx");
    assert.match(statesSrc, /skeletonSummaryBanner/);
    assert.match(statesSrc, /skeletonRail/);

    const cardSrc = readSrc("src/screens/schedule/components/class-routine-card.tsx");
    assert.match(cardSrc, /timeTextStrikethrough:\s*\{[\s\S]*?colors\.slate500/);
    assert.match(cardSrc, /maxWidth:\s*"46%"/);
    assert.match(cardSrc, /minWidth:\s*0/);
    assert.match(cardSrc, /staffNoticeBtn:\s*\{[\s\S]*?minHeight:\s*36/);

    const modalSrc = readSrc("src/screens/schedule/components/class-notice-modal.tsx");
    assert.match(modalSrc, /messageInputRef/);
    assert.match(modalSrc, /onSubmitEditing=\{\(\) => messageInputRef\.current\?\.focus\(\)\}/);
    assert.match(modalSrc, /textInput:\s*\{[\s\S]*?minHeight:\s*48/);
    assert.equal(modalSrc.includes("placeholderTextColor={colors.slate400}"), false);

    const homeSrc = readSrc("src/screens/home/components/todays-classes-section.tsx");
    assert.match(homeSrc, /timeRow:\s*\{[\s\S]*?flexWrap:\s*"wrap"/);
    assert.match(homeSrc, /snapToInterval=\{294\}/);
    assert.match(homeSrc, /skeletonContainer:\s*\{[\s\S]*?overflow:\s*"hidden"/);
    assert.match(homeSrc, /timeStrikethrough:\s*\{[\s\S]*?colors\.slate500/);
    assert.equal(homeSrc.includes("<TouchableOpacity"), false);

    const createConstantsSrc = readSrc("src/screens/hubs/components/create-hub/constants.ts");
    assert.match(createConstantsSrc, /from "@\/theme\/colors"/);
    assert.match(createConstantsSrc, /amberSub:\s*colors\.semantic\.amber\.deep/);

    const dayPickerSrc = readSrc("src/screens/hubs/components/create-hub/components/DayPickerModal.tsx");
    assert.match(dayPickerSrc, /navigationBarTranslucent=\{true\}/);
    assert.match(dayPickerSrc, /accessibilityRole="radio"/);
    assert.match(dayPickerSrc, /styles\.modalOverlayBackdrop[\s\S]*?accessible=\{false\}/);
  });

  it("enforces code-quality & AI-slop cleanup across Class Routine modules", () => {
    assert.equal(
      fs.existsSync(
        path.join(
          ROOT,
          "src/screens/schedule/components/class-notice-logic.ts",
        ),
      ),
      false,
    );

    const logicSrc = readSrc("src/screens/schedule/schedule-logic.ts");
    assert.match(logicSrc, /parseNoticeTimeRange/);
    assert.match(logicSrc, /buildTodaySummaryCopy/);
    assert.match(logicSrc, /sortByEffectiveStart/);
    assert.equal(/parseWeeklySchedule\([\s\S]*?myHubs:\s*any/.test(logicSrc), false);
    assert.equal(
      /parseTimeToMinutes[\s\S]*?try\s*\{/.test(logicSrc.split("export const timeToMinutes")[0]),
      false,
    );

    const screenSrc = readSrc("src/screens/schedule/index.tsx");
    assert.match(screenSrc, /buildTodaySummaryCopy/);
    assert.equal(screenSrc.includes("export { BENTO_COLORS, PASTEL_THEMES }"), false);

    const todaysHookSrc = readSrc("src/hooks/use-todays-classes.ts");
    assert.match(todaysHookSrc, /useMinuteClock/);
    assert.equal(todaysHookSrc.includes("any[]"), false);
    assert.equal(/\bexport const useTodaysClasses\b/.test(todaysHookSrc), false);

    const cardSrc = readSrc("src/screens/schedule/components/class-routine-card.tsx");
    const homeSrc = readSrc("src/screens/home/components/todays-classes-section.tsx");
    assert.match(cardSrc, /getNoticePresentation/);
    assert.match(cardSrc, /openSafeMeetUrl/);
    assert.match(cardSrc, /<SemesterOrdinalText/);
    assert.match(homeSrc, /getNoticePresentation/);
    assert.match(homeSrc, /openSafeMeetUrl/);
    assert.match(homeSrc, /<SemesterOrdinalText/);

    const createUseSrc = readSrc("src/screens/hubs/components/create-hub/use-create-hub.ts");
    const editUseSrc = readSrc("src/screens/hub-detail/components/edit-hub/use-edit-hub.ts");
    assert.equal(createUseSrc.includes('"Fall 2026"'), false);
    assert.match(editUseSrc, /createDefaultScheduleBlock/);

    const hubServiceSrc = readSrc("src/services/hub-service.ts");
    assert.equal(hubServiceSrc.includes("getMyHubsScheduleAPI"), false);
    assert.equal(hubServiceSrc.includes("createClassNoticeAPI"), false);
    assert.equal(hubServiceSrc.includes("deleteClassNoticeAPI"), false);
  });

  it("fixes notification cold-start deep-link race, in-app tap schedule sync, CohortSection fallback, and modal startTime", () => {
    const observerSrc = readSrc("src/features/notifications/useNotificationObserver.ts");
    assert.match(observerSrc, /setPendingRoute/);
    assert.match(observerSrc, /flushTimerRef/);
    assert.equal(observerSrc.includes("pendingRouteRef"), false);
    assert.match(observerSrc, /isNavigationReady && isAuthenticated/);

    const notifControllerSrc = readSrc(
      "src/screens/notifications/hooks/use-notifications-controller.ts",
    );
    assert.match(notifControllerSrc, /useQueryClient/);
    assert.match(notifControllerSrc, /getHubQueryKeysToInvalidateForRoute/);

    const cohortSrc = readSrc("src/screens/hubs/components/create-hub/components/CohortSection.tsx");
    assert.equal(cohortSrc.includes('|| "Fall 2026"'), false);

    const modalSrc = readSrc("src/screens/schedule/components/class-notice-modal.tsx");
    assert.match(modalSrc, /startTime:\s*item\.startTime/);
    assert.match(modalSrc, /formatDhakaShortDate/);
  });
});
