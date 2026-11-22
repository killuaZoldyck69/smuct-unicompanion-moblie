import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  buildClassNoticeSubmission,
  calculateClassInterval,
  getEffectiveClassTimes,
  getEffectiveSessionWindow,
  getScheduleRoomLabel,
  isClassNoticeEffective,
  isRoutineItemLiveNow,
  normalizeSafeMeetUrl,
  normalizeWeekday,
  parseWeeklySchedule,
  resolveUpcomingDateForWeekday,
  shiftSameDayMinutes,
  updateEndMinuteSameDay,
  updateStartMinuteSameDay,
} from "../src/screens/schedule/schedule-logic.ts";

const ROOT = process.cwd();

function readSrc(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

describe("Class Routine schedule-logic fixes (F3, F4, F5, F10, F14)", () => {
  it("parses en-dash, em-dash, and hyphen TIME_CHANGE ranges and orders nextClass chronologically", () => {
    const mondayAt0930 = new Date(2026, 10, 9, 9, 30, 0);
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
    const mondayAt1030 = new Date(2026, 10, 9, 10, 30, 0);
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
    const sundayMorning = new Date(2026, 10, 8, 9, 0, 0); // Sun Nov 8
    const wednesdayDate = resolveUpcomingDateForWeekday(
      "Wednesday",
      sundayMorning,
    );
    assert.equal(wednesdayDate.getFullYear(), 2026);
    assert.equal(wednesdayDate.getMonth(), 10);
    assert.equal(wednesdayDate.getDate(), 11);

    assert.equal(
      isClassNoticeEffective("2026-11-11", sundayMorning, sundayMorning),
      false,
    );
    assert.equal(
      isClassNoticeEffective("2026-11-11", wednesdayDate, sundayMorning),
      true,
    );

    const wednesdayEvening = new Date(2026, 10, 11, 20, 0, 0);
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

    const sunday = new Date(2026, 10, 8, 9, 0, 0);
    const cancelledBuild = buildClassNoticeSubmission({
      selectedType: "CANCELLED",
      day: "Wednesday",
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
    assert.match(screenSrc, /Redirect href="\/\(tabs\)"/);
    assert.match(screenSrc, /useNetworkStatus/);
    assert.match(screenSrc, /AppState\.addEventListener/);
    assert.match(screenSrc, /StatusBar style="dark"/);

    const hubServiceSrc = readSrc("src/services/hub-service.ts");
    assert.match(hubServiceSrc, /HUB_SCHEDULE_TIMEOUT_MS = 45_000/);
    assert.match(hubServiceSrc, /signal\?: AbortSignal/);

    const notifSrc = readSrc("src/screens/notifications/index.tsx");
    assert.match(notifSrc, /CLASS_REMINDER:\s*"clock"/);
  });
});
