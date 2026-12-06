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

function loadEventLogic() {
  const noticeLogic = loadTsModule("src/features/notices/notice-logic.ts");
  return loadTsModule("src/features/events/event-logic.ts", (id) => {
    if (id === "@/features/notices/notice-logic") return noticeLogic;
    throw new Error(`Unexpected import: ${id}`);
  });
}

test("event-logic idempotency keys, date parser, web input formatters, and plain-text HTML escaping behave safely", () => {
  const logic = loadEventLogic();

  const keys = new Set();
  for (let i = 0; i < 10; i++) {
    const key = logic.generateEventIdempotencyKey();
    assert.ok(key.startsWith("event_"));
    assert.equal(logic.isValidEventIdempotencyKey(key), true);
    keys.add(key);
  }
  assert.equal(keys.size, 10);
  assert.equal(logic.isValidEventIdempotencyKey("short"), false);
  assert.equal(logic.isValidEventIdempotencyKey("bad key with spaces!"), false);

  // Plain-text `<` / `>` / `&` escaping before Markdown/paragraph conversion
  const convertedPlain = logic.convertEventDescriptionToEditorHtml(
    "Entry Fee < 500 & CGPA > 3.5\n\nBring **ID Card** & *notebook*.",
  );
  assert.ok(convertedPlain.includes("Entry Fee &lt; 500 &amp; CGPA &gt; 3.5"));
  assert.ok(convertedPlain.includes("<strong>ID Card</strong>"));
  assert.ok(convertedPlain.includes("<em>notebook</em>"));

  // Existing HTML passthrough + [justify] support
  assert.equal(
    logic.convertEventDescriptionToEditorHtml(
      "<p>Agenda item</p>[justify]All batches welcome.[/justify]",
    ),
    '<p>Agenda item</p><div style="text-align: justify;">All batches welcome.</div>',
  );

  // Safe date parsing & bounds
  const fallback = new Date("2026-12-07T06:00:00.000Z");
  assert.equal(
    logic.parseSafeEventDate("2026-12-10T09:00:00.000Z", fallback).toISOString(),
    "2026-12-10T09:00:00.000Z",
  );
  assert.equal(
    logic.parseSafeEventDate("invalid-date", fallback).toISOString(),
    fallback.toISOString(),
  );
  assert.equal(
    logic.parseSafeEventDate("1995-01-01T00:00:00.000Z", fallback).toISOString(),
    fallback.toISOString(),
  );
  assert.equal(
    logic.parseSafeEventDate("2105-01-01T00:00:00.000Z", fallback).toISOString(),
    fallback.toISOString(),
  );

  // Web date/time formatting & Asia/Dhaka UTC+6 picker merge helpers
  assert.equal(logic.toWebDateInputValue(new Date("invalid")), "");
  assert.equal(logic.toWebTimeInputValue(new Date("invalid")), "");
  // 2026-12-06T18:00:00.000Z === 2026-12-07 00:00 Asia/Dhaka
  const midnightDhaka = new Date("2026-12-06T18:00:00.000Z");
  assert.equal(logic.toWebDateInputValue(midnightDhaka), "2026-12-07");
  assert.equal(logic.toWebTimeInputValue(midnightDhaka), "00:00");

  // Merge picked date while preserving Dhaka time (e.g. 09:30 BDT)
  const baseDhaka = new Date("2026-12-07T03:30:00.000Z"); // 2026-12-07 09:30 BDT
  const pickedDate = new Date("2026-12-15T18:00:00.000Z"); // 2026-12-16 00:00 BDT
  const afterDate = logic.applyDhakaDateSelection(baseDhaka, pickedDate);
  assert.equal(logic.toWebDateInputValue(afterDate), "2026-12-16");
  assert.equal(logic.toWebTimeInputValue(afterDate), "09:30");

  // Merge picked time while preserving Dhaka date
  const pickedTime = new Date("2026-01-01T08:45:00.000Z"); // 14:45 BDT
  const afterTime = logic.applyDhakaTimeSelection(afterDate, pickedTime);
  assert.equal(logic.toWebDateInputValue(afterTime), "2026-12-16");
  assert.equal(logic.toWebTimeInputValue(afterTime), "14:45");

  // Web date/time merge helpers + rollover guard
  const webDateApplied = logic.applyDhakaWebDate(afterTime, "2026-12-20");
  assert.equal(webDateApplied.toISOString(), "2026-12-20T08:45:00.000Z");
  assert.equal(
    logic.applyDhakaWebDate(webDateApplied, "2026-02-31").toISOString(),
    webDateApplied.toISOString(),
  );
  const webTimeApplied = logic.applyDhakaWebTime(webDateApplied, "10:15");
  assert.equal(webTimeApplied.toISOString(), "2026-12-20T04:15:00.000Z");
  assert.equal(
    logic.applyDhakaWebTime(webTimeApplied, "25:00").toISOString(),
    webTimeApplied.toISOString(),
  );
});

test("validateEventDraft enforces §29.2 bounds, null normalization, and organizer clearing", () => {
  const logic = loadEventLogic();
  const validDate = "2026-12-20T09:00:00.000Z";

  // Valid create payload with empty organizer & empty WYSIWYG HTML normalizes both to null
  const ok = logic.validateEventDraft({
    title: "  Annual Robotics Showcase  ",
    category: " tech ",
    description: "<p><br></p><p>&nbsp;</p>",
    location: "  Main Auditorium  ",
    organizer: "   ",
    eventDate: validDate,
  });
  assert.equal(ok.valid, true);
  assert.deepEqual(ok.sanitized, {
    title: "Annual Robotics Showcase",
    category: "TECH",
    description: null,
    location: "Main Auditorium",
    organizer: null,
    eventDate: validDate,
  });

  // Title bounds
  const shortTitle = logic.validateEventDraft({
    title: "Hi",
    category: "GENERAL",
    location: "Campus",
    eventDate: validDate,
  });
  assert.equal(shortTitle.valid, false);
  assert.equal(shortTitle.field, "title");

  const longTitle = logic.validateEventDraft({
    title: "T".repeat(201),
    category: "GENERAL",
    location: "Campus",
    eventDate: validDate,
  });
  assert.equal(longTitle.valid, false);
  assert.equal(longTitle.field, "title");

  // Category validation
  const badCategory = logic.validateEventDraft({
    title: "Valid Event",
    category: "UNKNOWN_CATEGORY",
    location: "Campus",
    eventDate: validDate,
  });
  assert.equal(badCategory.valid, false);
  assert.equal(badCategory.field, "category");

  // Location bounds
  const longLocation = logic.validateEventDraft({
    title: "Valid Event",
    category: "GENERAL",
    location: "L".repeat(201),
    eventDate: validDate,
  });
  assert.equal(longLocation.valid, false);
  assert.equal(longLocation.field, "location");

  // Organizer upper bound
  const longOrg = logic.validateEventDraft({
    title: "Valid Event",
    category: "GENERAL",
    location: "Main Hall",
    organizer: "O".repeat(151),
    eventDate: validDate,
  });
  assert.equal(longOrg.valid, false);
  assert.equal(longOrg.field, "organizer");

  // Out-of-range year
  const badYear = logic.validateEventDraft({
    title: "Valid Event",
    category: "GENERAL",
    location: "Main Hall",
    eventDate: "1999-05-01T10:00:00.000Z",
  });
  assert.equal(badYear.valid, false);
  assert.equal(badYear.field, "eventDate");

  // Description plain & HTML bounds
  const longPlainDesc = logic.validateEventDraft({
    title: "Valid Event",
    category: "GENERAL",
    location: "Main Hall",
    description: `<p>${"a".repeat(10_001)}</p>`,
    eventDate: validDate,
  });
  assert.equal(longPlainDesc.valid, false);
  assert.equal(longPlainDesc.field, "description");

  const longHtmlDesc = logic.validateEventDraft({
    title: "Valid Event",
    category: "GENERAL",
    location: "Main Hall",
    description: `<p>${"<span>a</span>".repeat(2_000)}</p>`,
    eventDate: validDate,
  });
  assert.equal(longHtmlDesc.valid, false);
  assert.equal(longHtmlDesc.field, "description");
});

test("Sub-cycle 3 authoring hook, modal, editor, delete modal, and styles enforce security, Android UX, and tokenization guards", () => {
  const composerSrc = readMobileFile(
    "src/screens/events/components/authoring/use-event-composer.ts",
  );
  assert.ok(composerSrc.includes("useNetworkStatus"));
  assert.ok(composerSrc.includes("submittingRef"));
  assert.ok(composerSrc.includes("generateEventIdempotencyKey"));
  assert.ok(composerSrc.includes("validateEventDraft"));
  assert.ok(composerSrc.includes("extractApiErrorMessage"));
  assert.ok(composerSrc.includes("applyDhakaDateSelection"));
  assert.ok(composerSrc.includes("applyDhakaWebDate"));
  assert.ok(composerSrc.includes("lastIsEditingRef"));
  assert.ok(composerSrc.includes("!modalVisible && !visible"));
  assert.ok(!composerSrc.includes("setTimeout"));
  assert.ok(!/:\s*any\b|\bas\s+any\b/.test(composerSrc));

  const createModalSrc = readMobileFile(
    "src/screens/events/components/create-event-modal.tsx",
  );
  assert.ok(createModalSrc.split("\n").length <= 450);
  assert.ok(createModalSrc.includes("ModalKeyboardAvoidingView"));
  assert.ok(!/<KeyboardAvoidingView\b/.test(createModalSrc));
  assert.ok(createModalSrc.includes("useModalStatusBar"));
  assert.ok(createModalSrc.includes("useStatusBarSyncedModalVisible"));
  assert.ok(createModalSrc.includes('edges={["top", "left", "right"]}'));
  assert.ok(createModalSrc.includes("accessibilityViewIsModal={true}"));
  assert.ok(createModalSrc.includes("navigationBarTranslucent={true}"));
  assert.ok(createModalSrc.includes('keyboardDismissMode="on-drag"'));
  assert.ok(createModalSrc.includes("EventScheduleFields"));
  assert.ok(createModalSrc.includes("EVENT_DESCRIPTION_PLAIN_MAX_LENGTH"));
  assert.ok(!createModalSrc.includes("cat.icon as any"));
  assert.ok(!/:\s*any\b|\bas\s+any\b/.test(createModalSrc));

  const scheduleFieldsSrc = readMobileFile(
    "src/screens/events/components/authoring/EventScheduleFields.tsx",
  );
  assert.ok(scheduleFieldsSrc.includes('timeZoneName="Asia/Dhaka"'));
  assert.ok(scheduleFieldsSrc.includes('Platform.OS !== "web"'));
  assert.ok(scheduleFieldsSrc.includes('Platform.OS === "web"'));
  assert.ok(!/:\s*any\b|\bas\s+any\b/.test(scheduleFieldsSrc));

  const controllerSrc = readMobileFile(
    "src/screens/events/hooks/use-events-controller.ts",
  );
  assert.ok(controllerSrc.includes("isSavingEvent"));

  const editorSrc = readMobileFile(
    "src/screens/events/components/event-wysiwyg-editor.tsx",
  );
  assert.ok(editorSrc.includes("maxLength"));
  assert.ok(editorSrc.includes("onLengthChange"));
  assert.ok(!/:\s*any\b|\bas\s+any\b/.test(editorSrc));

  const deleteModalSrc = readMobileFile(
    "src/screens/events/components/delete-event-modal.tsx",
  );
  assert.ok(deleteModalSrc.includes("useModalStatusBar"));
  assert.ok(deleteModalSrc.includes("useStatusBarSyncedModalVisible"));
  assert.ok(deleteModalSrc.includes("lastEventRef"));
  assert.ok(deleteModalSrc.includes("formatEventFullDate"));
  assert.ok(deleteModalSrc.includes("formatEventTime"));
  assert.ok(deleteModalSrc.includes("accessibilityViewIsModal={true}"));
  assert.ok(deleteModalSrc.includes("navigationBarTranslucent={true}"));
  assert.ok(!deleteModalSrc.includes("toLocaleDateString"));
  assert.ok(!deleteModalSrc.includes("elevation: 15"));
  assert.ok(!/:\s*any\b|\bas\s+any\b/.test(deleteModalSrc));

  const screenSrc = readMobileFile("src/screens/events/index.tsx");
  assert.ok(screenSrc.includes("onSuccess={handleEventSaved}"));
  assert.ok(!screenSrc.includes("isAdmin && isCreateOpen &&"));

  const tokenizedFiles = [
    "src/screens/events/components/create-event-modal.tsx",
    "src/screens/events/components/authoring/create-event-styles.ts",
    "src/screens/events/components/authoring/EventScheduleFields.tsx",
    "src/screens/events/components/delete-event-modal.tsx",
    "src/screens/events/components/event-wysiwyg-editor.tsx",
  ];
  for (const rel of tokenizedFiles) {
    const content = readMobileFile(rel);
    assert.equal(
      /#[0-9a-fA-F]{3,8}|rgba?\(/.test(content),
      false,
      `Found raw hex/rgba literal in ${rel}`,
    );
  }
});
