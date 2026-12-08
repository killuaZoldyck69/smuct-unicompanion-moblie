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

const VALID_UUID = "11111111-1111-4111-8111-111111111111";
const VALID_UUID_2 = "22222222-2222-4222-8222-222222222222";

test("alumni-logic validates UUIDs, clamps query params, and deduplicates by id", () => {
  const logic = loadTsModule("src/features/alumni/alumni-logic.ts");

  assert.equal(logic.isValidAlumniUuid(VALID_UUID), true);
  assert.equal(logic.isValidAlumniUuid("bad-id"), false);
  assert.equal(logic.isValidAlumniUuid(null), false);

  const query = logic.buildAlumniQueryParams({
    page: 999,
    limit: 100,
    department: "  all ",
    search: "  " + "a".repeat(140),
  });
  assert.equal(query.page, 200);
  assert.equal(query.limit, 50);
  assert.equal("department" in query, false);
  assert.equal(query.search.length, 100);
  assert.equal("all" in query, false);

  const cseQuery = logic.buildAlumniQueryParams({
    page: 0,
    limit: 20,
    department: " CSE ",
    search: "Tanvir",
  });
  assert.deepEqual(cseQuery, {
    page: 1,
    limit: 20,
    department: "CSE",
    search: "Tanvir",
  });

  const deduped = logic.deduplicateAlumniById([
    { id: VALID_UUID, name: "First" },
    { id: VALID_UUID, name: "Duplicate" },
    { id: VALID_UUID_2, name: "Second" },
  ]);
  assert.equal(deduped.length, 2);
  assert.equal(deduped[0].name, "First");
  assert.equal("stripLegacyAlumniPayload" in logic, false);
});

test("alumni-logic enforces safe external URLs, formats batch/share text, and extracts API errors", () => {
  const logic = loadTsModule("src/features/alumni/alumni-logic.ts");

  assert.deepEqual(logic.isSafeAlumniExternalUrl("linkedin.com/in/tanvir"), {
    safe: true,
    normalizedUrl: "https://linkedin.com/in/tanvir",
  });
  assert.deepEqual(logic.isSafeAlumniExternalUrl("mailto:tanvir@smuct.edu.bd"), {
    safe: true,
    normalizedUrl: "mailto:tanvir@smuct.edu.bd",
  });
  assert.deepEqual(logic.isSafeAlumniExternalUrl("tel:+8801712345678"), {
    safe: true,
    normalizedUrl: "tel:+8801712345678",
  });

  for (const unsafeUrl of [
    "javascript:alert(1)",
    "http://localhost:3000",
    "http://127.0.0.1/admin",
    "https://user:pass@example.com",
    "https://169.254.169.254/latest",
    "mailto:bad\r\n@example.com",
    "tel:not-a-phone-abc",
    "file:///etc/passwd",
  ]) {
    assert.equal(
      logic.isSafeAlumniExternalUrl(unsafeUrl).safe,
      false,
      `Expected unsafe URL rejection for ${unsafeUrl}`,
    );
  }

  assert.equal(logic.formatAlumniBatchDisplay("16", 2021), "16 Batch");
  assert.equal(logic.formatAlumniBatchDisplay("16th Batch", 2021), "16th Batch");
  assert.equal(logic.formatAlumniBatchDisplay(null, 2021), "Class of 2021");

  const shareText = logic.formatAlumniShareText({
    name: "Tanvir Hasan",
    department: "CSE",
    currentPosition: "Software Engineer",
    currentCompany: "Brain Station 23",
    linkedInUrl: "https://linkedin.com/in/tanvir",
  });
  assert.match(shareText, /Tanvir Hasan \(CSE\) - Software Engineer at Brain Station 23/);
  assert.match(shareText, /LinkedIn: https:\/\/linkedin\.com\/in\/tanvir/);

  assert.equal(
    logic.extractAlumniApiErrorMessage(
      { response: { data: { message: "Duplicate Student ID" } } },
      "Fallback",
    ),
    "Duplicate Student ID",
  );
  assert.equal(
    logic.extractAlumniApiErrorMessage(null, "Fallback"),
    "Fallback",
  );

  // Public HTTPS-only image URL guard (rejects http://, file://, data:, loopback, credentials)
  assert.equal(
    logic.isSafeAlumniImageUrl("https://res.cloudinary.com/demo/image/upload/v1/a.jpg"),
    true,
  );
  for (const badImg of [
    "http://res.cloudinary.com/demo/a.jpg",
    "file:///storage/emulated/0/a.jpg",
    "data:image/png;base64,iVBOR",
    "https://127.0.0.1/a.jpg",
    "https://user:pass@res.cloudinary.com/a.jpg",
    "res.cloudinary.com/demo/a.jpg",
    null,
  ]) {
    assert.equal(
      logic.isSafeAlumniImageUrl(badImg),
      false,
      `Expected image URL rejection for ${String(badImg)}`,
    );
  }
});

test("alumni-service rejects malformed read/write responses, forwards AbortSignal/timeout, validates UUIDs, and passes canonical payloads", async () => {
  const logic = loadTsModule("src/features/alumni/alumni-logic.ts");
  const calls = [];
  let nextResponse = { data: { data: [], meta: { page: 1, limit: 20, total: 0, totalPages: 0, hasMore: false } } };
  let nextWriteResponse = null;

  const mockApi = {
    get: async (url, config) => {
      calls.push({ method: "GET", url, config });
      return nextResponse;
    },
    post: async (url, body, config) => {
      calls.push({ method: "POST", url, body, config });
      if (nextWriteResponse !== null) return nextWriteResponse;
      if (url === "/alumni/bulk") {
        return {
          data: {
            data: {
              totalReceived: body.length,
              insertedCount: body.length,
              skippedCount: 0,
              skippedRecords: [],
            },
          },
        };
      }
      return { data: { data: { id: VALID_UUID, ...body } } };
    },
    patch: async (url, body, config) => {
      calls.push({ method: "PATCH", url, body, config });
      if (nextWriteResponse !== null) return nextWriteResponse;
      return { data: { data: { id: VALID_UUID, ...body } } };
    },
    delete: async (url, config) => {
      calls.push({ method: "DELETE", url, config });
      return { data: { success: true } };
    },
  };

  const service = loadTsModule("src/services/alumni-service.ts", (id) => {
    if (id === "./api") return { __esModule: true, default: mockApi };
    if (id === "@/features/alumni/alumni-logic") return logic;
    throw new Error(`Unexpected import: ${id}`);
  });

  // Malformed non-array response throws instead of masking error as empty list
  nextResponse = { data: "<html>502 Bad Gateway</html>" };
  await assert.rejects(
    () => service.getAlumniPaginated({ page: 1, department: "CSE" }),
    /Invalid alumni directory response/,
  );

  // Valid paginated request forwards signal, timeout, and clamps params
  const controller = new AbortController();
  nextResponse = {
    data: {
      data: [{ id: VALID_UUID, name: "Tanvir" }],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1, hasMore: false },
    },
  };
  const pageRes = await service.getAlumniPaginated(
    { page: 1, limit: 999, department: "all", search: "  Tanvir  " },
    controller.signal,
  );
  assert.equal(pageRes.data.length, 1);
  assert.equal(calls[1].config.signal, controller.signal);
  assert.equal(calls[1].config.timeout, 45_000);
  assert.deepEqual(calls[1].config.params, {
    page: 1,
    limit: 50,
    search: "Tanvir",
  });

  // getAlumniById rejects invalid UUID and malformed payload
  await assert.rejects(() => service.getAlumniById("not-a-uuid"), /Invalid alumni ID/);
  nextResponse = { data: { data: { name: "Missing ID" } } };
  await assert.rejects(
    () => service.getAlumniById(VALID_UUID),
    /Invalid alumni profile response/,
  );

  // Write methods forward canonical payloads cleanly
  await service.createAlumni({
    name: "Tanvir",
    batch: "16th",
    graduationYear: 2021,
    department: "CSE",
    linkedInUrl: "https://linkedin.com/in/x",
    image: "https://res.cloudinary.com/demo/a.jpg",
  });
  const postCall = calls.find((c) => c.method === "POST" && c.url === "/alumni");
  assert.equal(postCall.body.name, "Tanvir");
  assert.equal(postCall.body.batch, "16th");

  const bulkRes = await service.bulkCreateAlumni([
    {
      name: "Bulk",
      batch: "17th",
      graduationYear: 2022,
      department: "CSE",
    },
  ]);
  const bulkCall = calls.find((c) => c.url === "/alumni/bulk");
  assert.equal(bulkCall.body[0].name, "Bulk");
  assert.equal(bulkRes.insertedCount, 1);

  // Write methods reject malformed 200 HTML/proxy payloads
  nextWriteResponse = { data: "<html>502 Bad Gateway</html>" };
  await assert.rejects(
    () =>
      service.createAlumni({
        name: "Tanvir",
        batch: "16th",
        graduationYear: 2021,
        department: "CSE",
      }),
    /Invalid alumni save response/,
  );
  await assert.rejects(
    () => service.updateAlumni(VALID_UUID, { name: "Updated" }),
    /Invalid alumni save response/,
  );
  await assert.rejects(
    () =>
      service.bulkCreateAlumni([
        {
          name: "Bulk",
          batch: "17th",
          graduationYear: 2022,
          department: "CSE",
        },
      ]),
    /Invalid bulk import response/,
  );
  nextWriteResponse = null;
});

test("Sub-cycle 2 role guard, data layer, expo-image, modal UX, offline & hygiene guards hold", () => {
  const adminTab = readMobileFile("src/app/(tabs)/admin_alumni.tsx");
  assert.ok(adminTab.includes("<Redirect href=\"/(tabs)\" />"));
  assert.ok(adminTab.includes("user?.role !== \"ADMIN\""));
  assert.equal(adminTab.includes("forceAdmin"), false);

  const serviceSrc = readMobileFile("src/services/alumni-service.ts");
  assert.equal(serviceSrc.includes("getAlumniList"), false);
  assert.equal(serviceSrc.includes("API ="), false);
  assert.ok(serviceSrc.includes("signal"));
  assert.ok(serviceSrc.includes("ALUMNI_REQUEST_TIMEOUT_MS"));
  assert.equal(serviceSrc.includes("stripLegacyAlumniPayload"), false);
  assert.equal(serviceSrc.includes("@deprecated"), false);

  const hookSrc = readMobileFile("src/features/alumni/useAlumni.ts");
  assert.equal(hookSrc.includes("staleTime: Infinity"), false);
  assert.equal(hookSrc.includes("all: true"), false);
  assert.equal(hookSrc.includes("useAlumniList"), false);
  assert.ok(hookSrc.includes("refetchOnReconnect: true"));
  assert.ok(hookSrc.includes("isValidAlumniUuid(id)"));
  assert.ok(hookSrc.includes("ALUMNI_MAX_PAGE"));

  const screenSrc = readMobileFile("src/screens/alumni/index.tsx");
  assert.equal(screenSrc.includes("forceAdmin"), false);
  assert.equal(screenSrc.includes("defaultTabBarStyle"), false);
  assert.ok(screenSrc.includes("ExpoStatusBar"));
  assert.ok(screenSrc.includes("AlumniStatusBanners"));
  assert.ok(screenSrc.includes("AlumniListFooter"));
  assert.ok(screenSrc.includes("removeClippedSubviews={Platform.OS === \"android\"}"));

  const controllerSrc = readMobileFile(
    "src/screens/alumni/hooks/use-alumni-controller.ts",
  );
  assert.ok(controllerSrc.includes("useNetworkStatus"));
  assert.ok(controllerSrc.includes("deduplicateAlumniById"));
  assert.ok(controllerSrc.includes("modalHandoffTimerRef"));
  assert.equal((controllerSrc.match(/refetchAlumni\(\)/g) ?? []).length, 1);

  const cardSrc = readMobileFile("src/screens/alumni/components/alumni-card.tsx");
  assert.ok(cardSrc.includes("from \"expo-image\""));
  assert.ok(cardSrc.includes("cachePolicy=\"memory-disk\""));
  assert.ok(cardSrc.includes("failedImageUrl"));
  assert.ok(cardSrc.includes("isSafeAlumniImageUrl"));
  assert.ok(cardSrc.includes("hitSlop"));
  assert.ok(cardSrc.includes("<View style={styles.card}>"));
  assert.ok(cardSrc.includes("style={styles.cardPressable}"));
  assert.equal(cardSrc.includes("stopPropagation"), false);

  const profileModalSrc = readMobileFile(
    "src/screens/alumni/components/alumni-profile-modal.tsx",
  );
  assert.ok(profileModalSrc.includes("from \"expo-image\""));
  assert.match(
    profileModalSrc,
    /syncedVisible\s*\?\s*[\s\S]*<Toast[\s\S]*config=\{toastConfig\}[\s\S]*topOffset=/,
  );
  assert.match(
    profileModalSrc,
    /useModalStatusBar\([^)]*"light-content",\s*"dark-content"\)/,
  );
  assert.ok(profileModalSrc.includes("accessibilityViewIsModal={true}"));
  assert.ok(profileModalSrc.includes("failedImageUrl"));
  assert.ok(profileModalSrc.includes("isSafeAlumniImageUrl"));
  assert.ok(profileModalSrc.split(/\r?\n/).length < 400);

  const filterModalSrc = readMobileFile(
    "src/screens/alumni/components/alumni-filter-modal.tsx",
  );
  assert.match(
    filterModalSrc,
    /useModalStatusBar\([^)]*"light-content",\s*"dark-content"\)/,
  );
  assert.ok(filterModalSrc.includes("accessibilityViewIsModal={true}"));
  assert.ok(filterModalSrc.includes("ModalKeyboardAvoidingView"));
  assert.ok(filterModalSrc.includes("useSoftKeyboardOpen"));
  assert.match(filterModalSrc, /sheetContainer:[\s\S]*flexShrink:\s*1/);
  assert.equal(
    /const handleReset = \(\) => \{\s*setTempDepartment\(null\);\s*\};/.test(
      filterModalSrc,
    ),
    true,
  );

  const constantsSrc = readMobileFile("src/screens/alumni/constants.ts");
  assert.equal(/#[0-9a-fA-F]{3,8}/.test(constantsSrc), false);
});
