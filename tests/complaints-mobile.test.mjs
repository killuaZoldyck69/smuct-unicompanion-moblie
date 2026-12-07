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

test("complaint-logic validates UUIDs, normalizes titles/categories, clamps queries, and detects draft diffs (S4)", () => {
  const logic = loadTsModule("src/features/complaints/complaint-logic.ts");

  assert.equal(logic.isValidComplaintUuid(VALID_UUID), true);
  assert.equal(logic.isValidComplaintUuid("not-a-uuid"), false);
  assert.equal(logic.isValidComplaintUuid(null), false);

  assert.equal(
    logic.normalizeComplaintTitle("  Lab AC\n  Broken\tNow "),
    "Lab AC Broken Now",
  );
  assert.equal(logic.normalizeComplaintCategory("  it   support "), "IT Support");
  assert.equal(logic.normalizeComplaintCategory("Cafeteria"), null);

  assert.deepEqual(
    logic.buildMyComplaintsQueryParams({
      status: "  ALL ",
      page: 999,
      limit: 100,
    }),
    { page: 200, limit: 50 },
  );
  assert.deepEqual(
    logic.buildMyComplaintsQueryParams({
      status: "pending",
      page: 0,
      limit: 15,
    }),
    { page: 1, limit: 15, status: "PENDING" },
  );

  assert.deepEqual(
    logic.buildAdminComplaintsQueryParams({
      status: "ALL",
      category: "  it   support ",
      search: "  " + "a".repeat(130),
      page: 2,
      limit: 20,
    }),
    {
      page: 2,
      limit: 20,
      category: "IT Support",
      search: "a".repeat(100),
    },
  );

  // Draft validation
  assert.equal(
    logic.validateComplaintDraft({
      title: "Hi",
      description: "Valid long complaint description.",
      category: "Facilities",
      isAnonymous: false,
    }).ok,
    false,
  );
  assert.equal(
    logic.validateComplaintDraft({
      title: "Valid Title",
      description: "Too short",
      category: "Facilities",
      isAnonymous: false,
    }).ok,
    false,
  );
  assert.equal(
    logic.validateComplaintDraft({
      title: "Valid Title",
      description: "x".repeat(1001),
      category: "Facilities",
      isAnonymous: false,
    }).ok,
    false,
  );
  assert.equal(
    logic.validateComplaintDraft({
      title: "Valid Title",
      description: "Valid long complaint description.",
      category: "Unknown",
      isAnonymous: false,
    }).ok,
    false,
  );

  const validDraft = logic.validateComplaintDraft({
    title: "  Hostel\nWater  ",
    description: "  Line 1\nLine 2 detailed description.  ",
    category: "hostel",
    isAnonymous: true,
  });
  assert.deepEqual(validDraft, {
    ok: true,
    payload: {
      title: "Hostel Water",
      description: "Line 1\nLine 2 detailed description.",
      category: "Hostel",
      isAnonymous: true,
    },
  });

  // S4: hasComplaintDraftChanged ignores equivalent whitespace/casing and detects real changes
  assert.equal(
    logic.hasComplaintDraftChanged(
      {
        title: "Hostel   Water",
        description: "Line 1\nLine 2 detailed description.",
        category: "HOSTEL",
        isAnonymous: true,
      },
      validDraft.payload,
    ),
    false,
  );
  assert.equal(
    logic.hasComplaintDraftChanged(
      {
        title: "Hostel Water",
        description: "Line 1\nLine 2 detailed description.",
        category: "Hostel",
        isAnonymous: false,
      },
      validDraft.payload,
    ),
    true,
  );
  assert.equal(
    logic.hasComplaintDraftChanged(
      {
        title: "Hostel Water",
        description: "Line 1\nLine 2 detailed description.",
        category: "Facilities",
        isAnonymous: true,
      },
      validDraft.payload,
    ),
    true,
  );

  const deduped = logic.deduplicateComplaintsById([
    { id: VALID_UUID, title: "First" },
    { id: VALID_UUID, title: "Duplicate" },
    { id: VALID_UUID_2, title: "Second" },
  ]);
  assert.equal(deduped.length, 2);
  assert.equal(deduped[0].title, "First");
});

test("complaint-logic validates public HTTPS image URLs and extracts API errors cleanly", () => {
  const logic = loadTsModule("src/features/complaints/complaint-logic.ts");

  assert.equal(
    logic.isSafeComplaintImageUrl(
      "https://res.cloudinary.com/demo/image/upload/v1/avatar.jpg",
    ),
    true,
  );
  for (const unsafeUrl of [
    "http://res.cloudinary.com/demo/avatar.jpg",
    "javascript:alert(1)",
    "data:image/png;base64,AAA",
    "https://localhost/avatar.jpg",
    "https://127.0.0.1/avatar.jpg",
    "https://192.168.1.10/avatar.jpg",
    "https://10.0.0.5/avatar.jpg",
    "https://user:pass@example.com/avatar.jpg",
    "https://example.com./avatar.jpg",
    null,
    "",
  ]) {
    assert.equal(logic.isSafeComplaintImageUrl(unsafeUrl), false);
  }

  assert.equal(
    logic.extractComplaintErrorMessage({
      response: { data: { message: ["Err 1", "Err 2"] } },
    }),
    "Err 1, Err 2",
  );
  assert.equal(
    logic.extractComplaintErrorMessage({ message: "Network Error" }),
    "Network Error",
  );
  assert.equal(
    logic.extractComplaintErrorMessage(null, "Fallback msg"),
    "Fallback msg",
  );
});

test("complaint-service enforces read/write payload validation, non-finite stats sanitization, UUID guards & removes dead getMyComplaints (S3, Q2, Q3)", async () => {
  const logic = loadTsModule("src/features/complaints/complaint-logic.ts");
  const calls = [];
  let nextResponse = { data: { success: true, data: [], pagination: {} } };

  const mockApi = {
    get: async (url, config) => {
      calls.push({ method: "GET", url, config });
      return nextResponse;
    },
    post: async (url, data, config) => {
      calls.push({ method: "POST", url, data, config });
      return nextResponse;
    },
    patch: async (url, data, config) => {
      calls.push({ method: "PATCH", url, data, config });
      return nextResponse;
    },
    delete: async (url, config) => {
      calls.push({ method: "DELETE", url, config });
      return nextResponse;
    },
  };

  const service = loadTsModule("src/services/complaint-service.ts", (id) => {
    if (id === "./api") return { __esModule: true, default: mockApi };
    if (id === "@/features/complaints/complaint-logic") return logic;
    throw new Error(`Unexpected import: ${id}`);
  });

  // Q2: unused getMyComplaints wrapper removed
  assert.equal("getMyComplaints" in service, false);

  const controller = new AbortController();
  nextResponse = {
    data: {
      success: true,
      data: [{ id: VALID_UUID, title: "Lab AC" }],
      pagination: { total: 1, page: 1, limit: 20, totalPages: 1, hasMore: false },
    },
  };
  const myPage = await service.getMyComplaintsPaginated(
    { status: "ALL", page: 1, limit: 20 },
    controller.signal,
  );
  assert.equal(myPage.data.length, 1);
  assert.equal(myPage.pagination.hasMore, false);
  assert.equal(calls[0].url, "/complaints/my");
  assert.equal(calls[0].config.signal, controller.signal);
  assert.equal(calls[0].config.timeout, 45_000);
  assert.deepEqual(calls[0].config.params, { page: 1, limit: 20 });

  // S3: Malformed list & empty-string IDs rejected
  nextResponse = { data: { success: true, data: "not-an-array" } };
  await assert.rejects(() => service.getMyComplaintsPaginated());

  nextResponse = { data: { success: true, data: [{ title: "Missing ID" }] } };
  await assert.rejects(() => service.getAllComplaintsAdminPaginated());

  nextResponse = { data: { success: true, data: [{ id: "   ", title: "Blank" }] } };
  await assert.rejects(() => service.getMyComplaintsPaginated());

  // Invalid UUID rejects before calling API
  const callCountBeforeInvalid = calls.length;
  await assert.rejects(() => service.getComplaintById("bad-id"));
  await assert.rejects(() => service.updateComplaint("bad-id", { title: "Hi" }));
  await assert.rejects(() =>
    service.updateComplaintStatus("bad-id", { status: "ACCEPTED" }),
  );
  await assert.rejects(() => service.deleteComplaint("bad-id"));
  assert.equal(calls.length, callCountBeforeInvalid);

  // Q3: Write paths (createComplaint, updateComplaint, updateComplaintStatus) & malformed write responses
  nextResponse = { data: { success: true, data: { id: VALID_UUID, title: "New" } } };
  const created = await service.createComplaint({
    title: "New",
    description: "Valid description here",
    category: "Facilities",
    isAnonymous: false,
  });
  assert.equal(created.id, VALID_UUID);
  assert.equal(calls[calls.length - 1].method, "POST");
  assert.equal(calls[calls.length - 1].config.timeout, 45_000);

  const patched = await service.updateComplaint(VALID_UUID, { title: "Edited" });
  assert.equal(patched.id, VALID_UUID);
  assert.equal(calls[calls.length - 1].method, "PATCH");
  assert.equal(calls[calls.length - 1].url, `/complaints/${VALID_UUID}`);

  const statusUpdated = await service.updateComplaintStatus(VALID_UUID, {
    status: "ACCEPTED",
    adminRemarks: "Noted",
  });
  assert.equal(statusUpdated.id, VALID_UUID);
  assert.equal(calls[calls.length - 1].url, `/complaints/${VALID_UUID}/status`);

  nextResponse = { data: { success: true, data: { id: "   " } } };
  await assert.rejects(() =>
    service.createComplaint({
      title: "Bad",
      description: "Valid description here",
      category: "Facilities",
    }),
  );
  nextResponse = { data: { success: true, data: null } };
  await assert.rejects(() =>
    service.updateComplaint(VALID_UUID, { title: "Bad" }),
  );

  // S3: Stats sanitization (NaN/Infinity/negative -> 0, non-object -> throw)
  nextResponse = {
    data: {
      success: true,
      data: {
        all: 5,
        pending: NaN,
        accepted: Infinity,
        resolved: -2,
        rejected: 1,
      },
    },
  };
  const myStats = await service.getMyComplaintStats(controller.signal);
  assert.deepEqual(myStats, {
    all: 5,
    pending: 0,
    accepted: 0,
    resolved: 0,
    rejected: 1,
  });

  nextResponse = { data: { success: true, data: "invalid" } };
  await assert.rejects(() => service.getMyComplaintStats());

  // Admin stats preserves valid non-negative byCategory
  nextResponse = {
    data: {
      success: true,
      data: {
        all: 3,
        pending: 1,
        accepted: 1,
        resolved: 1,
        rejected: 0,
        byCategory: { Facilities: 2, Hostel: 1, InvalidNeg: -3 },
      },
    },
  };
  const adminStats = await service.getAdminComplaintStats(controller.signal);
  assert.deepEqual(adminStats.byCategory, { Facilities: 2, Hostel: 1 });

  // Valid delete
  nextResponse = { data: { success: true } };
  await service.deleteComplaint(VALID_UUID);
  assert.equal(calls[calls.length - 1].method, "DELETE");
  assert.equal(calls[calls.length - 1].url, `/complaints/${VALID_UUID}`);
});

test("Sub-cycle 2 source, routing, expo-image, modal UX, offline & token hygiene guards hold (S1–S4, U1–U3, Q1)", () => {
  // 1. Dead proxy deleted
  assert.equal(
    fs.existsSync(path.resolve(ROOT, "src/screens/campus-hub/complaints/index.tsx")),
    false,
  );

  // 2. Service omits email from ComplaintUser
  const serviceSrc = readMobileFile("src/services/complaint-service.ts");
  assert.equal(/email\?:/.test(serviceSrc), false);

  // 3. Query keys include limit (S2) & controller avoids filtered stats skew (S1)
  const hooksSrc = readMobileFile("src/features/complaints/useComplaints.ts");
  assert.match(hooksSrc, /myList:\s*\(status\?: string,\s*limit:\s*number = COMPLAINT_LIMITS\.pageSize\)/);
  assert.match(hooksSrc, /filters\?: \{[^}]*limit\?: number/);

  const controllerSrc = readMobileFile(
    "src/screens/complaints/hooks/use-complaints-controller.ts",
  );
  assert.match(controllerSrc, /if \(activeFilter !== "ALL"\)/);

  // 4. Route guard in (tabs)/complaints.tsx
  const tabRouteSrc = readMobileFile("src/app/(tabs)/complaints.tsx");
  assert.match(tabRouteSrc, /isPending/);
  assert.match(tabRouteSrc, /!isAuthenticated/);
  assert.match(tabRouteSrc, /href="\/\(auth\)\/login"/);
  assert.match(tabRouteSrc, /user\?\.role === "ADMIN"/);
  assert.match(tabRouteSrc, /href="\/\(tabs\)\/admin_complaints"/);

  // 5. ComplaintsScreen pagination, windowing, banners & error state
  const screenSrc = readMobileFile("src/screens/complaints/index.tsx");
  assert.match(screenSrc, /initialNumToRender=\{8\}/);
  assert.match(screenSrc, /maxToRenderPerBatch=\{8\}/);
  assert.match(screenSrc, /windowSize=\{5\}/);
  assert.match(screenSrc, /removeClippedSubviews=\{Platform\.OS === "android"\}/);
  assert.match(screenSrc, /onEndReached=\{handleLoadMore\}/);
  assert.match(screenSrc, /ComplaintStatusBanners/);
  assert.match(screenSrc, /ComplaintListFooter/);
  assert.match(screenSrc, /Failed to Load Complaints/);
  assert.equal(screenSrc.includes("tabBarStyle"), false);

  // 6. ComplaintCard uses expo-image + safe URL guard + URL-keyed fallback + expanded state (U2)
  const cardSrc = readMobileFile("src/screens/complaints/components/complaint-card.tsx");
  assert.match(cardSrc, /from "expo-image"/);
  assert.match(cardSrc, /cachePolicy="memory-disk"/);
  assert.match(cardSrc, /isSafeComplaintImageUrl/);
  assert.match(cardSrc, /failedImageUrl/);
  assert.match(cardSrc, /accessibilityState=\{\{\s*expanded:\s*isExpanded\s*\}\}/);

  // 7. Compose & Delete modals enforce Android/iOS ergonomics, mount guards, diff skip & radiogroup (S1, S4, U1, U3, Q1)
  const composeSrc = readMobileFile(
    "src/screens/complaints/components/complaint-compose-modal.tsx",
  );
  assert.match(composeSrc, /ModalKeyboardAvoidingView/);
  assert.match(composeSrc, /useSoftKeyboardOpen/);
  assert.match(composeSrc, /useModalStatusBar/);
  assert.match(composeSrc, /useStatusBarSyncedModalVisible/);
  assert.match(composeSrc, /accessibilityViewIsModal=\{true\}/);
  assert.match(composeSrc, /navigationBarTranslucent=\{true\}/);
  assert.match(composeSrc, /useNetworkStatus/);
  assert.match(composeSrc, /submittingRef/);
  assert.match(composeSrc, /isMountedRef/);
  assert.match(composeSrc, /hasComplaintDraftChanged/);
  assert.match(composeSrc, /edges=\{\["top",\s*"left",\s*"right"\]\}/);
  assert.match(composeSrc, /accessibilityRole="radiogroup"/);
  assert.match(composeSrc, /You are offline\. Reconnect before submitting\./);
  assert.equal(composeSrc.includes("scrollViewRef"), false);

  const deleteSrc = readMobileFile(
    "src/screens/complaints/components/complaint-delete-modal.tsx",
  );
  assert.match(deleteSrc, /useModalStatusBar\(isModalVisible,\s*"light-content",\s*"dark-content"\)/);
  assert.match(deleteSrc, /useStatusBarSyncedModalVisible/);
  assert.match(deleteSrc, /accessibilityViewIsModal=\{true\}/);
  assert.match(deleteSrc, /navigationBarTranslucent=\{true\}/);
  assert.match(deleteSrc, /disabled=\{isDeleting\}/);
  assert.match(deleteSrc, /deletingRef/);
  assert.match(deleteSrc, /isMountedRef/);
  assert.match(deleteSrc, /paddingLeft:\s*Math\.max\(insets\.left,\s*24\)/);
  assert.match(deleteSrc, /You are offline\. Reconnect to delete\./);

  // 8. Zero raw hex/rgba color literals across Sub-cycle 2 UI/token files
  const tokenizedFiles = [
    "src/screens/complaints/constants.ts",
    "src/screens/complaints/index.tsx",
    "src/screens/complaints/components/complaint-status-banners.tsx",
    "src/screens/complaints/components/complaint-card.tsx",
    "src/screens/complaints/components/complaint-compose-modal.tsx",
    "src/screens/complaints/components/complaint-delete-modal.tsx",
    "src/screens/complaints/components/complaint-hero-stats.tsx",
    "src/screens/complaints/components/complaint-loading-skeleton.tsx",
  ];
  for (const rel of tokenizedFiles) {
    const src = readMobileFile(rel);
    assert.equal(
      /#[0-9a-fA-F]{3,8}\b/.test(src),
      false,
      `Raw hex literal found in ${rel}`,
    );
    assert.equal(
      /rgba?\(/i.test(src),
      false,
      `Raw rgb/rgba literal found in ${rel}`,
    );
  }
});
