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

test("notice-logic normalizes categories, validates UUIDs, formats copy/share text safely, decodes entities, and builds bounded query params", () => {
  const logic = loadTsModule("src/features/notices/notice-logic.ts");

  assert.equal(logic.normalizeNoticeCategoryParam(" academic "), "ACADEMIC");
  assert.equal(logic.normalizeNoticeCategoryParam("admin"), "GENERAL");
  assert.equal(logic.normalizeNoticeCategoryParam("EXAM"), "ALL");
  assert.equal(logic.normalizeNoticeCategoryParam("EMERGENCY"), "ALL");
  assert.equal(logic.normalizeNoticeCategoryParam(""), "ALL");
  assert.equal(logic.normalizeNoticeCategoryParam(undefined), "ALL");

  assert.equal(logic.normalizeNoticeCategory("transport"), "TRANSPORT");
  assert.equal(logic.normalizeNoticeCategory("ADMIN"), "GENERAL");
  assert.equal(logic.normalizeNoticeCategory("EXAM"), "GENERAL");
  assert.equal(logic.normalizeNoticeCategory(null), "GENERAL");

  assert.equal(
    logic.isValidNoticeUuid("11111111-1111-4111-8111-111111111111"),
    true,
  );
  assert.equal(logic.isValidNoticeUuid("not-a-uuid"), false);
  assert.equal(logic.isValidNoticeUuid(""), false);

  const formatted = logic.extractPlainTextForCopyShare(
    '<!--category:ACADEMIC--><p>First &amp; &quot;quoted&quot; paragraph.</p><p>Second &ndash; line<br/>with break.</p><ul><li>Item &#39;one&#39;</li><li>Item two</li></ul>',
  );
  assert.equal(formatted.includes("<!--category"), false);
  assert.equal(formatted.includes("&amp;"), false);
  assert.equal(formatted.includes('First & "quoted" paragraph.'), true);
  assert.equal(formatted.includes("Second – line\nwith break."), true);
  assert.equal(formatted.includes("• Item 'one'"), true);
  assert.equal(formatted.includes("\n\n"), true);

  // S1 regression: literal `<` comparisons in titles/bodies must not truncate trailing text
  assert.equal(
    logic.extractPlainTextForCopyShare(
      "Students with CGPA < 2.50 must meet advisor",
    ),
    "Students with CGPA < 2.50 must meet advisor",
  );
  assert.equal(
    logic.extractPlainTextForCopyShare(
      "<p><b>Notice:</b> Attendance < 75% will be debarred</p>",
    ),
    "Notice: Attendance < 75% will be debarred",
  );

  // S1 regression: safe astral Unicode decoding + control/surrogate guards
  assert.equal(logic.decodeHtmlEntities("&#128226; Update"), "📢 Update");
  assert.equal(logic.decodeHtmlEntities("&#x1F4E2; Alert"), "📢 Alert");
  assert.equal(logic.decodeHtmlEntities("Caf&eacute; &amp; &Eacute;cole"), "Café & École");
  assert.equal(logic.decodeHtmlEntities("A&#0;B&#x7;C&#9;D"), "ABC\tD");
  assert.equal(logic.decodeHtmlEntities("&#xD800; &#99999999;"), "&#xD800; &#99999999;");

  const nowMs = Date.parse("2026-12-06T12:00:00.000Z");
  assert.equal(logic.isNoticeNew("2026-12-06T08:00:00.000Z", nowMs), true);
  assert.equal(logic.isNoticeNew("2026-12-04T00:00:00.000Z", nowMs), true);
  assert.equal(logic.isNoticeNew("2026-12-01T00:00:00.000Z", nowMs), false);
  assert.equal(logic.isNoticeNew("2026-12-08T00:00:00.000Z", nowMs), false);
  assert.equal(logic.isNoticeNew("invalid-date", nowMs), false);

  assert.equal(
    logic.isNoticeImportant("Urgent Exam Update", "<p>Body</p>"),
    true,
  );
  assert.equal(
    logic.isNoticeImportant("Regular Notice", "<p>Classes on Sunday</p>"),
    false,
  );

  assert.deepEqual(
    logic.buildNoticesQueryParams({
      page: 0,
      limit: 200,
      category: "ALL",
      search: "  ",
    }),
    { page: 1, limit: 50 },
  );
  assert.deepEqual(
    logic.buildNoticesQueryParams({
      page: 2,
      limit: 20,
      category: "ACADEMIC",
      search: `  ${"x".repeat(140)}  `,
    }),
    {
      page: 2,
      limit: 20,
      category: "ACADEMIC",
      search: "x".repeat(100),
    },
  );
});

test("notice-service sanitizes query params and rejects invalid IDs or malformed payloads", async () => {
  const logic = loadTsModule("src/features/notices/notice-logic.ts");
  const calls = [];
  let nextResponse = { data: { data: { items: [] } } };
  const fakeApi = {
    get: async (url, config) => {
      calls.push({ url, config });
      return nextResponse;
    },
    post: async () => ({ data: { data: null } }),
    patch: async () => ({ data: { data: null } }),
    delete: async () => ({}),
  };

  const service = loadTsModule("src/services/notice-service.ts", (id) => {
    if (id === "./api") return { default: fakeApi, __esModule: true };
    if (id === "@/features/notices/notice-logic") return logic;
    throw new Error(`Unexpected import: ${id}`);
  });

  await service.getNoticesPaginated({
    page: -3,
    limit: 500,
    category: "EXAM",
    search: "  midterm  ",
    sortBy: "createdAt",
    sortOrder: "desc",
  });
  assert.deepEqual(calls[0].config.params, {
    page: 1,
    limit: 50,
    search: "midterm",
    sortBy: "createdAt",
    sortOrder: "desc",
  });

  nextResponse = { data: "<html>502 Bad Gateway</html>" };
  await assert.rejects(() => service.getNoticesPaginated(), /Malformed notices response/);
  await assert.rejects(() => service.getNotices(), /Malformed notices response/);

  await assert.rejects(() => service.getNoticeById("not-a-uuid"), /Invalid notice ID/);

  nextResponse = { data: { data: null } };
  await assert.rejects(
    () => service.getNoticeById("11111111-1111-4111-8111-111111111111"),
    /Malformed notice detail response/,
  );
});

test("notification-logic invalidates ['notices'] when navigating to /(tabs)/notices notifications", () => {
  const notifLogic = loadTsModule("src/features/notifications/notification-logic.ts");
  const keys = notifLogic.getHubQueryKeysToInvalidateForRoute(
    "/(tabs)/notices?noticeId=11111111-1111-4111-8111-111111111111",
  );
  assert.equal(
    keys.some((k) => Array.isArray(k) && k[0] === "notices"),
    true,
  );
});

test("Sub-cycle 2 dead files removed and refactored controller, service, UI, and WCAG/modal guards hold", () => {
  for (const deadRel of [
    "src/screens/notices/components/notice-detail-modal.tsx",
    "src/screens/notices/components/notice-hero-card.tsx",
    "src/screens/notices/components/notice-summary-card.tsx",
    "src/screens/notices/components/notice-category-filters.tsx",
    "src/screens/notices/components/illustrations/megaphone-hero-svg.tsx",
  ]) {
    assert.equal(
      fs.existsSync(path.resolve(ROOT, deadRel)),
      false,
      `${deadRel} should be deleted`,
    );
  }

  const serviceSrc = readMobileFile("src/services/notice-service.ts");
  assert.match(serviceSrc, /NOTICE_REQUEST_TIMEOUT_MS/);
  assert.match(serviceSrc, /buildNoticesQueryParams/);
  assert.match(serviceSrc, /signal\?:\s*AbortSignal/);
  assert.equal(serviceSrc.includes("fileUrl"), false);
  assert.equal(serviceSrc.includes("priority"), false);
  assert.equal(serviceSrc.includes("getNoticesAPI"), false);
  assert.equal(serviceSrc.includes("getNoticeByIdAPI"), false);

  const hooksSrc = readMobileFile("src/features/notices/useNotices.ts");
  assert.match(hooksSrc, /isValidNoticeUuid\(id\)/);
  assert.match(hooksSrc, /queryKey:\s*\["admin-dashboard-stats"\]/);
  assert.match(hooksSrc, /getNoticesPaginated\(\{\s*\.\.\.params,\s*page:\s*pageParam as number\s*\},\s*signal\)/);

  const adminRouteSrc = readMobileFile("src/app/admin/notices.tsx");
  assert.match(adminRouteSrc, /useLocalSearchParams/);
  assert.match(adminRouteSrc, /pathname:\s*"\/\(tabs\)\/notices",\s*params/);

  const screenSrc = readMobileFile("src/screens/notices/index.tsx");
  const screenLineCount = screenSrc.split(/\r?\n/).length;
  assert.ok(
    screenLineCount < 380,
    `NoticeboardScreen should remain lean after extraction (got ${screenLineCount} lines)`,
  );
  assert.equal(screenSrc.includes("forceAdmin"), false);
  assert.equal(screenSrc.includes('"#000"'), false);
  assert.match(screenSrc, /useNoticeboardController\(/);
  assert.match(screenSrc, /<NoticeStatusBanners/);
  assert.match(screenSrc, /<ExpoStatusBar style="dark" \/>/);
  assert.match(screenSrc, /keyboardShouldPersistTaps="handled"/);
  assert.match(screenSrc, /keyboardDismissMode="on-drag"/);

  const controllerSrc = readMobileFile(
    "src/screens/notices/hooks/use-noticeboard-controller.ts",
  );
  assert.match(controllerSrc, /useInfiniteNotices\(/);
  assert.match(controllerSrc, /useNetworkStatus\(/);
  assert.match(controllerSrc, /isValidNoticeUuid\(targetNoticeId\)/);
  assert.match(controllerSrc, /new AbortController\(\)/);
  assert.match(controllerSrc, /offlineWarnedNoticeIdRef/);
  assert.match(controllerSrc, /deletingRef/);
  assert.match(controllerSrc, /if \(selectedNotice\)\s*\{\s*handleCloseDetail\(\)/);

  const constantsSrc = readMobileFile("src/screens/notices/constants.ts");
  assert.equal(constantsSrc.includes('"#22c55e"'), false);
  assert.equal(constantsSrc.includes('"#0284c7"'), false);
  assert.match(constantsSrc, /colors\.semantic\.emerald\.darkText/);
  assert.match(constantsSrc, /colors\.semantic\.sky\.deep/);

  const typesSrc = readMobileFile("src/screens/notices/types.ts");
  assert.equal(typesSrc.includes("rawDate"), false);

  const detailSrc = readMobileFile("src/screens/notices/components/notice-detail-view.tsx");
  assert.match(detailSrc, /useModalStatusBar\(/);
  assert.match(detailSrc, /useStatusBarSyncedModalVisible\(/);
  assert.match(detailSrc, /edges=\{\["top", "left", "right"\]\}/);
  assert.match(detailSrc, /accessibilityViewIsModal=\{true\}/);
  assert.match(detailSrc, /<Toast config=\{toastConfig\} topOffset=\{insets\.top \+ 12\} \/>/);
  assert.match(detailSrc, /numberOfLines=\{1\}/);

  const filterSrc = readMobileFile("src/screens/notices/components/notice-filter-modal.tsx");
  assert.match(filterSrc, /useModalStatusBar\(/);
  assert.match(filterSrc, /useStatusBarSyncedModalVisible\(/);
  assert.match(filterSrc, /accessibilityViewIsModal=\{true\}/);
  assert.equal(filterSrc.includes("categoryCounts"), false);

  const richTextSrc = readMobileFile("src/screens/notices/components/rich-notice-text.tsx");
  assert.match(richTextSrc, /import \{ decodeHtmlEntities \} from "@\/features\/notices\/notice-logic"/);
  assert.match(richTextSrc, /export \{ decodeHtmlEntities \}/);
  assert.match(richTextSrc, /export const RichNoticeText/);
  assert.match(richTextSrc, /MAX_INLINE_DEPTH/);
  assert.equal(/\bas\s+any\b/.test(richTextSrc), false);
});
