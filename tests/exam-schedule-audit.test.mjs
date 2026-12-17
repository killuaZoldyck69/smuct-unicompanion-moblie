import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  EXAM_ROOM_MAX_LENGTH,
  getCountdown,
  getExamTimingStatus,
  getHeroStatus,
  getNextUpcomingExam,
  normalizeHubExams,
  parseExamDateToYmd,
  parseExamDateYmd,
  parseExamState,
  parseStartTime,
  parseYmdToLocalDate,
  validateExamDrafts,
} from "../src/utils/exam-schedule.ts";

const ROOT = process.cwd();

function readSrc(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

describe("Exam Schedule routine normalization, Dhaka alignment, and TBA handling", () => {
  it("normalizes Dhaka dates and rejects impossible calendar strings", () => {
    assert.deepEqual(parseExamDateYmd("2026-06-22"), {
      year: 2026,
      month: 6,
      day: 22,
      canonicalYmd: "2026-06-22",
    });
    // 2026-06-21T20:00:00Z is 2026-06-22 02:00 AM in Asia/Dhaka
    assert.equal(
      parseExamDateYmd("2026-06-21T20:00:00.000Z")?.canonicalYmd,
      "2026-06-22",
    );
    assert.equal(
      parseExamDateYmd("2026-06-22T20:00:00+06:00")?.canonicalYmd,
      "2026-06-22",
    );
    assert.equal(parseExamDateYmd("2026-06-22T20:00:00"), null);
    assert.equal(parseExamDateToYmd("2026-06-22T20:00:00"), null);
    assert.equal(
      parseExamDateToYmd("2026-06-21T20:00:00.000Z"),
      "2026-06-22",
    );
    assert.equal(parseExamDateYmd("2026-02-31"), null);
    assert.equal(parseExamDateYmd("2026-02-31T00:00:00.000Z"), null);
  });

  it("treats missing or TBA time explicitly instead of fabricating 09:00 AM", () => {
    assert.equal(parseStartTime(undefined).hasTime, false);
    assert.equal(parseStartTime("TBA").startTime, "Time TBA");
    assert.equal(parseStartTime("9:30\u202FAM").startTime, "09:30 AM");
    assert.equal(parseStartTime("14:45 – 16:15").startTime, "02:45 PM");

    const exams = normalizeHubExams([
      {
        hub: {
          id: "hub-tba",
          courseCode: "CSE-401",
          courseName: "Software Engineering",
          isArchived: false,
          termExams: [
            { type: "Midterm", date: "2026-11-23", time: "TBA", room: "" },
          ],
        },
      },
    ]);

    assert.equal(exams.length, 1);
    assert.equal(exams[0].hasTime, false);
    assert.equal(exams[0].startTime, "Time TBA");
    assert.equal(exams[0].endTime, "");
    assert.equal(exams[0].room, "Room not assigned");

    // 10:00 AM Dhaka on exam day -> still today (not falsely inProgress/completed)
    const dhaka10am = new Date("2026-11-23T04:00:00.000Z");
    assert.equal(getExamTimingStatus(exams[0], dhaka10am), "today");
    assert.equal(getHeroStatus(exams[0], dhaka10am), "TODAY'S EXAM");
    assert.equal(getCountdown(exams[0], dhaka10am).formattedText, "Time TBA");
  });

  it("keeps startingSoon consistent within the final 60 seconds before start", () => {
    const exams = normalizeHubExams([
      {
        hub: {
          id: "hub-timed",
          courseCode: "CSE-205",
          courseName: "Algorithms",
          isArchived: false,
          termExams: [
            {
              type: "Final",
              date: "2026-11-23",
              time: "10:00 AM",
              room: "Hall A",
            },
          ],
        },
      },
    ]);

    assert.equal(exams.length, 1);
    assert.equal(exams[0].durationMinutes, 120);
    assert.equal(exams[0].endTime, "12:00 PM");

    // 09:59:30 Dhaka -> diffMinutes = 0, still startingSoon (not "today")
    const thirtySecondsBefore = new Date("2026-11-23T03:59:30.000Z");
    assert.equal(
      getExamTimingStatus(exams[0], thirtySecondsBefore),
      "startingSoon",
    );
    assert.equal(getHeroStatus(exams[0], thirtySecondsBefore), "STARTING SOON");
    assert.equal(
      getCountdown(exams[0], thirtySecondsBefore).formattedText,
      "Starting now",
    );

    // 12:05 PM Dhaka -> finished -> completed and excluded from next exam
    const afterEnd = new Date("2026-11-23T06:05:00.000Z");
    assert.equal(getExamTimingStatus(exams[0], afterEnd), "completed");
    assert.equal(getNextUpcomingExam(exams, afterEnd), null);
  });

  it("prioritizes same-day timed exams over same-day Time TBA entries in Hero and list ordering", () => {
    const exams = normalizeHubExams([
      {
        hub: {
          id: "hub-tba-today",
          courseCode: "CSE-101",
          courseName: "Discrete Math",
          isArchived: false,
          termExams: [{ type: "Midterm", date: "2026-11-23", time: "TBA", room: "TBA" }],
        },
      },
      {
        hub: {
          id: "hub-timed-today",
          courseCode: "CSE-102",
          courseName: "Structured Programming",
          isArchived: false,
          termExams: [{ type: "Midterm", date: "2026-11-23", time: "10:00 AM", room: "Hall A" }],
        },
      },
      {
        hub: {
          id: "hub-timed-tomorrow",
          courseCode: "CSE-103",
          courseName: "Algorithms",
          isArchived: false,
          termExams: [{ type: "Midterm", date: "2026-11-24", time: "09:00 AM", room: "Hall B" }],
        },
      },
    ]);

    assert.deepEqual(
      exams.map((ex) => ex.hubId),
      ["hub-timed-today", "hub-tba-today", "hub-timed-tomorrow"],
    );

    const dhaka915am = new Date("2026-11-23T03:15:00.000Z");
    assert.equal(getNextUpcomingExam(exams, dhaka915am)?.hubId, "hub-timed-today");

    // Once today's timed exam finishes, today's TBA exam still precedes tomorrow's exam
    const dhaka1205pm = new Date("2026-11-23T06:05:00.000Z");
    assert.equal(getNextUpcomingExam(exams, dhaka1205pm)?.hubId, "hub-tba-today");
  });
});

describe("EditHub exam authoring state, clearing, and validation", () => {
  it("parses YYYY-MM-DD without UTC day drift and preserves legacy or stringified termExams", () => {
    assert.equal(parseExamDateToYmd("2026-06-22"), "2026-06-22");
    const localDate = parseYmdToLocalDate("2026-06-22");
    assert.equal(localDate.getFullYear(), 2026);
    assert.equal(localDate.getMonth(), 5);
    assert.equal(localDate.getDate(), 22);

    const parsed = parseExamState(
      {
        termExams: [
          {
            type: "mid-term",
            date: "2026-06-22",
            time: "14:15",
            room: "  Room 402 ",
          },
        ],
      },
      "Midterm",
    );
    assert.deepEqual(parsed, {
      date: "2026-06-22",
      time: "02:15 PM",
      room: "Room 402",
    });

    const parsedLegacyStringified = parseExamState(
      {
        termExams: JSON.stringify([
          null,
          { type: "Mid Term", date: "2026-07-01", time: "09:30 AM", room: "401" },
          { type: "Final Exam", date: "2026-08-20", time: "14:00", room: "Hall B" },
        ]),
      },
      "Final",
    );
    assert.deepEqual(parsedLegacyStringified, {
      date: "2026-08-20",
      time: "02:00 PM",
      room: "Hall B",
    });

    assert.deepEqual(
      parseExamState(
        { termExams: "{not-valid-json" },
        "Midterm",
      ),
      { date: null, time: null, room: "" },
    );

    const cleared = validateExamDrafts(
      { date: null, time: null, room: "" },
      { date: null, time: null, room: "" },
    );
    assert.deepEqual(cleared, { ok: true, entries: [] });

    const missingDate = validateExamDrafts(
      { date: null, time: "10:00 AM", room: "Hall A" },
      { date: null, time: null, room: "" },
    );
    assert.equal(missingDate.ok, false);

    const longRoom = validateExamDrafts(
      {
        date: "2026-06-22",
        time: "10:00 AM",
        room: "R".repeat(EXAM_ROOM_MAX_LENGTH + 1),
      },
      { date: null, time: null, room: "" },
    );
    assert.equal(longRoom.ok, false);
  });
});

describe("Exam Schedule mobile integration, role guard, theme & dead-code checks", () => {
  it("enforces student-only ExamRoutineScreen, light Bento theme, FlatList, and offline handling", () => {
    const screenSrc = readSrc("src/screens/exams/exam-routine-screen.tsx");
    assert.match(screenSrc, /role !== "STUDENT"/);
    assert.match(screenSrc, /<Redirect href="\/\(tabs\)" \/>/);
    assert.match(screenSrc, /useMyHubsExams\(isStudent\)/);
    assert.match(screenSrc, /useMinuteClock\(\)/);
    assert.match(screenSrc, /useNetworkStatus\(\)/);
    assert.match(screenSrc, /<FlatList/);
    assert.equal(screenSrc.includes("useColorScheme"), false);

    const themeSrc = readSrc("src/screens/exams/theme.ts");
    assert.match(themeSrc, /from "@\/theme\/colors"/);
    assert.equal(/#[0-9a-fA-F]{3,6}/.test(themeSrc), false);

    assert.equal(
      fs.existsSync(
        path.join(ROOT, "src/screens/exams/components/countdown-display.tsx"),
      ),
      false,
    );
    assert.equal(
      fs.existsSync(
        path.join(ROOT, "src/screens/exams/components/exam-date-header.tsx"),
      ),
      false,
    );
    assert.equal(
      fs.existsSync(
        path.join(ROOT, "src/screens/exams/components/exam-schedule.tsx"),
      ),
      false,
    );
  });

  it("syncs EXAM_REMINDER & EXAM_SCHEDULE_UPDATE notifications and sends termExams: [] on clear", () => {
    const observerSrc = readSrc(
      "src/features/notifications/useNotificationObserver.ts",
    );
    const notifLogicSrc = readSrc(
      "src/features/notifications/notification-logic.ts",
    );
    assert.match(observerSrc, /getHubQueryKeysToInvalidateForRoute/);
    assert.match(notifLogicSrc, /segments\.includes\("exams"\)/);

    const notifConstantsSrc = readSrc("src/screens/notifications/constants.ts");
    assert.match(notifConstantsSrc, /EXAM_REMINDER:\s*"award"/);
    assert.match(notifConstantsSrc, /EXAM_SCHEDULE_UPDATE:\s*"calendar"/);
    const notifControllerSrc = readSrc(
      "src/screens/notifications/hooks/use-notifications-controller.ts",
    );
    assert.match(notifControllerSrc, /getHubQueryKeysToInvalidateForRoute/);

    const editHookSrc = readSrc(
      "src/screens/hub-detail/components/edit-hub/use-edit-hub.ts",
    );
    assert.match(editHookSrc, /useNetworkStatus\(\)/);
    assert.match(editHookSrc, /termExams:\s*examCheck\.entries/);

    const hubServiceSrc = readSrc("src/services/hub-service.ts");
    assert.match(hubServiceSrc, /view:\s*"exams"/);
    assert.match(hubServiceSrc, /updateHub[\s\S]*HUB_SCHEDULE_TIMEOUT_MS/);
  });

  it("enforces modal resilience, WCAG AA contrast/overflow fixes, iOS Done bar, and Finals auto-tab", () => {
    const modalSrc = readSrc(
      "src/screens/hub-detail/components/edit-hub/EditHubModal.tsx",
    );
    assert.match(modalSrc, /ModalKeyboardAvoidingView/);
    assert.match(modalSrc, /accessibilityRole="alert"/);
    assert.match(modalSrc, /Platform\.OS === "ios" && activePicker/);
    assert.match(modalSrc, /Done selecting date or time/);

    assert.match(readSrc("src/screens/hub-detail/components/edit-hub/use-edit-hub.ts"), /wasVisibleRef/);
    assert.match(readSrc("src/screens/hub-detail/components/edit-hub/use-edit-hub.ts"), /Platform\.OS !== "ios"/);
    assert.match(readSrc("src/screens/hub-detail/useHubDetailController.ts"), /updateHubInFlightRef/);
    assert.match(readSrc("src/screens/hub-detail/index.tsx"), /submitError=\{editHubError\}/);

    const themeSrc = readSrc("src/screens/exams/theme.ts");
    assert.match(themeSrc, /completedText:\s*colors\.slate600/);

    const heroSrc = readSrc("src/screens/exams/components/next-exam-hero.tsx");
    assert.match(heroSrc, /color:\s*theme\.mintText/);
    assert.doesNotMatch(heroSrc, /color:\s*theme\.mintHero/);

    const cardSrc = readSrc("src/screens/exams/components/exam-card.tsx");
    assert.match(cardSrc, /numberOfLines=\{1\}/);
    assert.match(cardSrc, /theme\.completedText/);

    const screenSrc = readSrc("src/screens/exams/exam-routine-screen.tsx");
    assert.match(screenSrc, /hasUserSelectedTabRef/);

    const sectionsSrc = readSrc(
      "src/screens/hub-detail/components/edit-hub/components/ExamsSection.tsx",
    );
    assert.match(sectionsSrc, /colors\.semantic\.rose\.darkText/);
    assert.match(sectionsSrc, /s\.clearExamBtn/);
  });

  it("enforces Android-first Bento ergonomics, 48dp Pressable ripples, token purity, and TalkBack a11y", () => {
    const heroSrc = readSrc("src/screens/exams/components/next-exam-hero.tsx");
    assert.match(heroSrc, /useWindowDimensions/);
    assert.match(heroSrc, /borderRadius:\s*theme\.cardRadius/);
    assert.match(heroSrc, /tabular-nums/);
    assert.match(heroSrc, /includeFontPadding:\s*false/);
    assert.match(heroSrc, /maxFontSizeMultiplier/);
    assert.match(heroSrc, /countdownBarStacked/);

    const cardSrc = readSrc("src/screens/exams/components/exam-card.tsx");
    assert.match(cardSrc, /borderRadius:\s*theme\.cardRadius/);
    assert.match(cardSrc, /timeGroup:\s*\{[^}]*flexShrink:\s*1/s);
    assert.match(cardSrc, /timeText:\s*\{[^}]*flexShrink:\s*1/s);
    assert.match(cardSrc, /tabular-nums/);
    assert.match(cardSrc, /accessibilityLabel=\{cardLabel\}/);

    for (const relPath of [
      "src/screens/exams/components/exam-type-tabs.tsx",
      "src/screens/exams/components/exam-error-state.tsx",
      "src/screens/exams/components/exam-empty-state.tsx",
      "src/screens/exams/exam-routine-screen.tsx",
      "src/screens/hub-detail/components/edit-hub/components/ExamsSection.tsx",
      "src/screens/hub-detail/components/edit-hub/EditHubModal.tsx",
      "src/screens/hub-detail/components/edit-hub/components/FooterActions.tsx",
    ]) {
      const src = readSrc(relPath);
      assert.match(src, /Pressable/, `${relPath} should use Pressable`);
      assert.match(src, /android_ripple/, `${relPath} should configure android_ripple`);
      assert.match(src, /borderless:\s*false/, `${relPath} should bound android_ripple`);
    }

    const headerSrc = readSrc("src/screens/exams/components/exam-routine-header.tsx");
    assert.match(headerSrc, /from "expo-image"/);
    assert.match(headerSrc, /accessibilityRole="header"/);

    const modalSrc = readSrc("src/screens/hub-detail/components/edit-hub/EditHubModal.tsx");
    assert.equal(modalSrc.includes("StatusBar.setBackgroundColor"), false);
    assert.match(modalSrc, /s\.scrollContentInner/);

    const editStylesSrc = readSrc("src/screens/hub-detail/components/edit-hub/styles.ts");
    assert.equal(/#[0-9a-fA-F]{3,6}/.test(editStylesSrc), false);
    assert.match(editStylesSrc, /minHeight:\s*48/);
    assert.match(editStylesSrc, /maxWidth:\s*680/);
    assert.match(editStylesSrc, /roseBentoCard:[\s\S]*elevation:\s*0/);

    const footerSrc = readSrc(
      "src/screens/hub-detail/components/edit-hub/components/FooterActions.tsx",
    );
    assert.equal(/#[0-9a-fA-F]{3,6}/.test(footerSrc), false);
    assert.equal(
      footerSrc,
      footerSrc.replace(/#[0-9a-fA-F]{3,6}/g, ""),
    );
    assert.match(
      footerSrc,
      /accessibilityState=\{\{\s*disabled:\s*saveDisabled,\s*busy:\s*isPending\s*\}\}/,
    );
  });

  it("removes duplicated exam utility modules, dead shims/exports, and as-any router casts", () => {
    for (const deadFile of [
      "src/screens/exams/utils.ts",
      "src/screens/hub-detail/components/edit-hub/exam-utils.ts",
      "src/screens/hub-detail/components/edit-hub-modal.tsx",
    ]) {
      assert.equal(
        fs.existsSync(path.join(ROOT, deadFile)),
        false,
        `${deadFile} should be removed`,
      );
    }

    const themeSrc = readSrc("src/screens/exams/theme.ts");
    assert.equal(themeSrc.includes("getExamTheme"), false);
    assert.equal(themeSrc.includes("mintHeroBg"), false);
    assert.equal(themeSrc.includes("heroRadius"), false);

    const editHookSrc = readSrc(
      "src/screens/hub-detail/components/edit-hub/use-edit-hub.ts",
    );
    assert.match(editHookSrc, /formatLocalDateYmd/);
    assert.match(editHookSrc, /formatDateTo12hTime/);
    assert.match(editHookSrc, /from "@\/utils\/exam-schedule"/);

    const observerSrc = readSrc(
      "src/features/notifications/useNotificationObserver.ts",
    );
    assert.match(observerSrc, /type Href/);
    assert.equal(observerSrc.includes("as any"), false);

    const notifControllerSrc = readSrc(
      "src/screens/notifications/hooks/use-notifications-controller.ts",
    );
    assert.match(notifControllerSrc, /type Href/);
    assert.equal(/router\.push\([^)]*as any/.test(notifControllerSrc), false);
  });
});
