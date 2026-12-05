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

test("notice-logic authoring helpers enforce §28.2 bounds, escape plain-text <, validate idempotency keys, and dedupe CC case-insensitively", () => {
  const logic = loadTsModule("src/features/notices/notice-logic.ts");

  const valid = logic.validateNoticeDraft({
    title: "  Midterm Schedule Spring 2026  ",
    referenceNo: "  SMUCT/REG/ACAD/2026/019  ",
    category: "ACADEMIC",
    body: "<!--category:ACADEMIC-->\n<p>All students must attend.</p>",
    issuerName: "  Dr. Registrar  ",
    issuerDesignation: "  Registrar  ",
    copyTo: [
      "  Deans of all Faculties ",
      "deans of all faculties",
      "Controller of Examinations",
      "   ",
    ],
  });

  assert.equal(valid.valid, true);
  assert.equal(valid.sanitized.title, "Midterm Schedule Spring 2026");
  assert.equal(valid.sanitized.referenceNo, "SMUCT/REG/ACAD/2026/019");
  assert.equal(valid.sanitized.category, "ACADEMIC");
  assert.equal(valid.sanitized.body, "<p>All students must attend.</p>");
  assert.equal(valid.sanitized.body.includes("<!--category"), false);
  assert.deepEqual(valid.sanitized.copyTo, [
    "Deans of all Faculties",
    "Controller of Examinations",
  ]);

  const baseValid = {
    title: "Valid Notice Title",
    referenceNo: "SMUCT/REG/GEN/2026/01",
    category: "GENERAL",
    body: "<p>Valid body text</p>",
    issuerName: "Dr. Registrar",
    issuerDesignation: "Registrar",
    copyTo: [],
  };

  assert.equal(
    logic.validateNoticeDraft({ ...baseValid, body: "<p>&nbsp;</p>" }).valid,
    false,
  );
  assert.equal(
    logic.validateNoticeDraft({
      ...baseValid,
      title: "T".repeat(logic.NOTICE_TITLE_MAX_LENGTH + 1),
    }).valid,
    false,
  );
  assert.equal(
    logic.validateNoticeDraft({
      ...baseValid,
      referenceNo: "R".repeat(logic.NOTICE_REF_MAX_LENGTH + 1),
    }).valid,
    false,
  );
  assert.equal(
    logic.validateNoticeDraft({
      ...baseValid,
      body: `<p>${"B".repeat(logic.NOTICE_BODY_PLAIN_MAX_LENGTH + 1)}</p>`,
    }).valid,
    false,
  );
  assert.equal(
    logic.validateNoticeDraft({
      ...baseValid,
      body: `${"<span></span>".repeat(2000)}<p>ok</p>`,
    }).valid,
    false,
  );
  assert.equal(
    logic.validateNoticeDraft({
      ...baseValid,
      issuerName: "N".repeat(logic.NOTICE_ISSUER_NAME_MAX_LENGTH + 1),
    }).valid,
    false,
  );
  assert.equal(
    logic.validateNoticeDraft({
      ...baseValid,
      issuerDesignation: "D".repeat(
        logic.NOTICE_ISSUER_DESIGNATION_MAX_LENGTH + 1,
      ),
    }).valid,
    false,
  );
  assert.equal(
    logic.validateNoticeDraft({ ...baseValid, category: "ADMIN" }).valid,
    false,
  );
  assert.equal(
    logic.validateNoticeDraft({
      ...baseValid,
      copyTo: Array.from({ length: 21 }, (_, i) => `Recipient ${i + 1}`),
    }).valid,
    false,
  );
  assert.equal(
    logic.validateNoticeDraft({
      ...baseValid,
      copyTo: ["C".repeat(logic.NOTICE_COPY_TO_ITEM_MAX_LENGTH + 1)],
    }).valid,
    false,
  );

  const key1 = logic.generateNoticeIdempotencyKey();
  const key2 = logic.generateNoticeIdempotencyKey();
  assert.match(key1, /^[A-Za-z0-9:_-]{8,128}$/);
  assert.match(key2, /^[A-Za-z0-9:_-]{8,128}$/);
  assert.notEqual(key1, key2);
  assert.equal(logic.isValidNoticeIdempotencyKey(key1), true);
  assert.equal(logic.isValidNoticeIdempotencyKey("short"), false);
  assert.equal(logic.isValidNoticeIdempotencyKey("bad key!"), false);

  assert.equal(
    logic.convertNoticeBodyToEditorHtml(
      "<!--category:HOLIDAY-->[justify]**Important** *Notice*[/justify]",
    ),
    '<div style="text-align: justify;"><strong>Important</strong> <em>Notice</em></div>',
  );
  assert.equal(
    logic.convertNoticeBodyToEditorHtml(
      "Students with CGPA < 2.50 & attendance > 75%",
    ),
    "<p>Students with CGPA &lt; 2.50 &amp; attendance &gt; 75%</p>",
  );
  assert.equal(
    logic.convertNoticeBodyToEditorHtml("Line 1\nLine 2\n\nParagraph 2"),
    "<p>Line 1<br>Line 2</p><p>Paragraph 2</p>",
  );
  assert.equal(
    logic.convertNoticeBodyToEditorHtml("<p>Already HTML</p>"),
    "<p>Already HTML</p>",
  );
});

test("notice-draft-storage parseNoticeDraft preserves valid idempotencyKey, maps ADMIN -> GENERAL, and rejects empty/malformed drafts", () => {
  const logic = loadTsModule("src/features/notices/notice-logic.ts");
  const storage = loadTsModule(
    "src/screens/notices/components/authoring/notice-draft-storage.ts",
    (id) => {
      if (id === "react-native") return { Platform: { OS: "ios" } };
      if (id === "expo-file-system") return { File: class {}, Paths: { document: "" } };
      if (id === "expo-secure-store") return {};
      if (id === "@/features/notices/notice-logic") return logic;
      throw new Error(`Unexpected import: ${id}`);
    },
  );

  const parsed = storage.parseNoticeDraft(
    JSON.stringify({
      title: "Draft Title",
      referenceNo: "SMUCT/1",
      category: "ADMIN",
      body: "<p>Hello</p>",
      issuerName: "Registrar",
      issuerDesignation: "Registrar",
      copyTo: ["Dean", "dean"],
      idempotencyKey: "notice_abc123_xyz",
      savedAt: "2026-12-06T00:00:00.000Z",
    }),
  );
  assert.ok(parsed);
  assert.equal(parsed.category, "GENERAL");
  assert.equal(parsed.idempotencyKey, "notice_abc123_xyz");
  assert.deepEqual(parsed.copyTo, ["Dean"]);

  const strippedBadKey = storage.parseNoticeDraft(
    JSON.stringify({
      title: "Draft",
      idempotencyKey: "invalid key!",
    }),
  );
  assert.ok(strippedBadKey);
  assert.equal(strippedBadKey.idempotencyKey, undefined);

  assert.equal(storage.parseNoticeDraft("{not-json"), null);
  assert.equal(storage.parseNoticeDraft(JSON.stringify({ title: "" })), null);
});

test("Sub-cycle 3 authoring components, draft storage, controller toast, delete modal, and styles satisfy security, Android UX, and code-quality contracts", () => {
  const modalSrc = readMobileFile(
    "src/screens/notices/components/create-notice-modal.tsx",
  );
  const modalLines = modalSrc.split(/\r?\n/).length;
  assert.ok(
    modalLines < 220,
    `create-notice-modal.tsx should remain a slim modal shell (got ${modalLines} lines)`,
  );
  assert.match(modalSrc, /useModalStatusBar\(/);
  assert.match(modalSrc, /useStatusBarSyncedModalVisible\(/);
  assert.match(modalSrc, /accessibilityViewIsModal=\{true\}/);
  assert.match(modalSrc, /edges=\{\["top", "left", "right"\]\}/);
  assert.match(modalSrc, /onSuccess/);
  assert.equal(modalSrc.includes("SecureStore"), false);
  assert.equal(modalSrc.includes("KeyboardAvoidingView"), false);

  const composerSrc = readMobileFile(
    "src/screens/notices/components/authoring/use-notice-composer.ts",
  );
  assert.match(composerSrc, /idempotencyKey:\s*idempotencyKeyRef\.current/);
  assert.match(composerSrc, /submittingRef\.current/);
  assert.match(composerSrc, /hasLoadedDraftRef\.current/);
  assert.match(composerSrc, /useNetworkStatus\(/);
  assert.match(composerSrc, /validateNoticeDraft\(/);
  assert.match(composerSrc, /extractApiErrorMessage\(/);
  assert.equal(composerSrc.includes("closeToastTimerRef"), false);
  assert.equal(composerSrc.includes("<!--category:"), false);

  const controllerSrc = readMobileFile(
    "src/screens/notices/hooks/use-noticeboard-controller.ts",
  );
  assert.match(controllerSrc, /handleNoticeSaved/);

  const screenSrc = readMobileFile("src/screens/notices/index.tsx");
  assert.match(screenSrc, /onSuccess=\{handleNoticeSaved\}/);

  const draftStorageSrc = readMobileFile(
    "src/screens/notices/components/authoring/notice-draft-storage.ts",
  );
  assert.match(draftStorageSrc, /Paths\.document/);
  assert.match(draftStorageSrc, /from\s+"expo-file-system"/);
  assert.match(draftStorageSrc, /normalizeUserKey\(/);
  assert.equal(draftStorageSrc.includes('return "admin"'), false);

  const composeStepSrc = readMobileFile(
    "src/screens/notices/components/authoring/NoticeComposeStep.tsx",
  );
  assert.match(composeStepSrc, /ModalKeyboardAvoidingView/);
  assert.match(composeStepSrc, /maxLength=\{NOTICE_TITLE_MAX_LENGTH\}/);
  assert.match(composeStepSrc, /maxLength=\{NOTICE_BODY_PLAIN_MAX_LENGTH\}/);
  assert.match(composeStepSrc, /<OfficialWysiwygEditor/);
  assert.match(composeStepSrc, /isEditing \?/);
  assert.equal(composeStepSrc.includes("onLengthChange"), false);

  const previewStepSrc = readMobileFile(
    "src/screens/notices/components/authoring/NoticePreviewStep.tsx",
  );
  assert.match(previewStepSrc, /previewDateLabel/);
  assert.match(previewStepSrc, /trimmedTitle/);

  const deleteSrc = readMobileFile(
    "src/screens/notices/components/delete-notice-modal.tsx",
  );
  assert.match(deleteSrc, /useModalStatusBar\(/);
  assert.match(deleteSrc, /useStatusBarSyncedModalVisible\(/);
  assert.match(deleteSrc, /accessibilityViewIsModal=\{true\}/);
  assert.equal(/#[0-9a-fA-F]{3,8}/.test(deleteSrc), false);
  assert.equal(/elevation:\s*(?:9|1\d)/.test(deleteSrc), false);

  const identitySrc = readMobileFile(
    "src/screens/notices/components/official-identity-block.tsx",
  );
  assert.equal(/#[0-9a-fA-F]{3,8}/.test(identitySrc), false);
  assert.equal(identitySrc.includes("rgba("), false);

  const authoringStylesSrc = readMobileFile(
    "src/screens/notices/components/authoring/authoring-styles.ts",
  );
  assert.equal(/#[0-9a-fA-F]{3,8}/.test(authoringStylesSrc), false);
  assert.equal(authoringStylesSrc.includes("rgba("), false);
});
