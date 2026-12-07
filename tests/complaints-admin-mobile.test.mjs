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

test("resolveAdminRemarksPayload trims, enforces 1000-char limit, and clears prior remarks on explicit blanking (Q1)", () => {
  const logic = loadTsModule("src/features/complaints/complaint-logic.ts");

  assert.equal(
    logic.resolveAdminRemarksPayload("  Fixed AC unit  ", null),
    "Fixed AC unit",
  );
  assert.equal(
    logic.resolveAdminRemarksPayload("x".repeat(1200), null),
    "x".repeat(1000),
  );

  // Q1: Explicitly clearing pre-existing non-empty remarks sends null
  assert.equal(logic.resolveAdminRemarksPayload("", "Initial note"), null);
  assert.equal(logic.resolveAdminRemarksPayload("   ", "Initial note"), null);

  // Q1: Leaving originally empty/null remarks blank sends undefined
  assert.equal(logic.resolveAdminRemarksPayload("", null), undefined);
  assert.equal(logic.resolveAdminRemarksPayload("   ", undefined), undefined);
  assert.equal(logic.resolveAdminRemarksPayload("", "   "), undefined);
});

test("buildAdminCategoryCounts maps server stats.byCategory safely and omits slice fallback when stats absent", () => {
  const logic = loadTsModule("src/features/complaints/complaint-logic.ts");

  assert.deepEqual(logic.buildAdminCategoryCounts(null), {});
  assert.deepEqual(logic.buildAdminCategoryCounts(undefined), {});

  assert.deepEqual(
    logic.buildAdminCategoryCounts({
      all: 14,
      byCategory: {
        Facilities: 6,
        "IT Support": 5,
        LegacyDept: 3,
        InvalidNegative: -2,
        InvalidNaN: Number.NaN,
      },
    }),
    {
      ALL: 14,
      Facilities: 6,
      Academic: 0,
      Hostel: 0,
      "IT Support": 5,
      Administrative: 0,
      Other: 0,
      LegacyDept: 3,
    },
  );
});

test("legacy non-paginated admin wrappers are retired and (tabs)/admin_complaints enforces ADMIN role guard (Mobile-4, Mobile-17)", () => {
  const serviceSrc = readMobileFile("src/services/complaint-service.ts");
  assert.equal(/\bexport\s+const\s+getAllComplaintsAdmin\b/.test(serviceSrc), false);

  const hooksSrc = readMobileFile("src/features/complaints/useComplaints.ts");
  assert.equal(/\bexport\s+const\s+useAllComplaintsAdmin\b/.test(hooksSrc), false);
  assert.equal(/\bgetAllComplaintsAdmin\b/.test(hooksSrc), false);

  const tabGuardSrc = readMobileFile("src/app/(tabs)/admin_complaints.tsx");
  assert.match(tabGuardSrc, /useCurrentUser/);
  assert.match(tabGuardSrc, /if\s*\(isPending\)/);
  assert.match(tabGuardSrc, /!isAuthenticated/);
  assert.match(tabGuardSrc, /href="\/\(auth\)\/login"/);
  assert.match(tabGuardSrc, /user\?\.role !== "ADMIN"/);
  assert.match(tabGuardSrc, /href="\/\(tabs\)"/);

  const adminRedirectSrc = readMobileFile("src/app/admin/complaints.tsx");
  assert.match(adminRedirectSrc, /href="\/\(tabs\)\/admin_complaints"/);
});

test("Sub-cycle 3 admin controller, screen, filter modal, action modal & token hygiene guards hold (Mobile-14, Mobile-17, Mobile-21, Mobile-24, Mobile-27)", () => {
  const controllerSrc = readMobileFile(
    "src/screens/complaints/hooks/use-admin-complaints-controller.ts",
  );
  assert.match(controllerSrc, /user\?\.role === "ADMIN"/);
  assert.match(controllerSrc, /useAllComplaintsAdminInfinite/);
  assert.match(controllerSrc, /\{ enabled: isAdmin \}/);
  assert.match(controllerSrc, /useAdminComplaintStats\(\{ enabled: isAdmin \}\)/);
  assert.match(controllerSrc, /SEARCH_DEBOUNCE_MS/);
  assert.match(controllerSrc, /buildAdminCategoryCounts/);
  assert.match(controllerSrc, /Promise\.allSettled/);
  assert.match(controllerSrc, /finally\s*\{/);
  assert.match(controllerSrc, /postCloseToastTimerRef/);

  const screenSrc = readMobileFile("src/screens/complaints/admin-complaints.tsx");
  assert.match(screenSrc, /from "expo-status-bar"/);
  assert.match(screenSrc, /<StatusBar style="dark" \/>/);
  assert.match(screenSrc, /ComplaintStatusBanners/);
  assert.match(screenSrc, /ComplaintListFooter/);
  assert.match(screenSrc, /onEndReached=\{handleLoadMore\}/);
  assert.match(screenSrc, /initialNumToRender=\{8\}/);
  assert.match(screenSrc, /maxToRenderPerBatch=\{8\}/);
  assert.match(screenSrc, /windowSize=\{5\}/);
  assert.match(screenSrc, /maxLength=\{COMPLAINT_LIMITS\.searchMax\}/);
  assert.match(screenSrc, /isStatsInitialLoading/);
  assert.match(screenSrc, /AdminComplaintActionModal/);
  assert.equal(screenSrc.includes("tabBarStyle"), false);
  assert.equal(screenSrc.includes("useAllComplaintsAdmin"), false);

  const actionModalSrc = readMobileFile(
    "src/screens/complaints/components/admin-complaint-action-modal.tsx",
  );
  assert.match(actionModalSrc, /ModalKeyboardAvoidingView/);
  assert.match(actionModalSrc, /useSoftKeyboardOpen/);
  assert.match(
    actionModalSrc,
    /useModalStatusBar\(isModalVisible,\s*"light-content",\s*"dark-content"\)/,
  );
  assert.match(actionModalSrc, /useStatusBarSyncedModalVisible/);
  assert.match(actionModalSrc, /accessibilityViewIsModal=\{true\}/);
  assert.match(actionModalSrc, /navigationBarTranslucent=\{true\}/);
  assert.match(actionModalSrc, /disabled=\{isActionLoading\}/);
  assert.match(actionModalSrc, /mutatingRef/);
  assert.match(actionModalSrc, /isMountedRef/);
  assert.match(actionModalSrc, /useNetworkStatus/);
  assert.match(actionModalSrc, /resolveAdminRemarksPayload/);
  assert.match(actionModalSrc, /\{syncedVisible \? \(\s*<Toast/);
  assert.equal(actionModalSrc.includes("to the student"), false);

  const filterModalSrc = readMobileFile(
    "src/screens/complaints/components/complaint-filter-modal.tsx",
  );
  assert.equal(/\buseMemo\b/.test(filterModalSrc), false);
  assert.match(filterModalSrc, /COMPLAINT_CATEGORIES/);
  assert.match(
    filterModalSrc,
    /useModalStatusBar\(visible,\s*"light-content",\s*"dark-content"\)/,
  );
  assert.match(filterModalSrc, /useStatusBarSyncedModalVisible/);
  assert.match(filterModalSrc, /accessibilityViewIsModal=\{true\}/);
  assert.match(filterModalSrc, /navigationBarTranslucent=\{true\}/);
  assert.match(filterModalSrc, /flexShrink:\s*1/);
  assert.match(filterModalSrc, /accessibilityRole="radiogroup"/);
  assert.match(filterModalSrc, /accessibilityState=\{\{\s*checked:\s*isSelected\s*\}\}/);
  assert.match(
    filterModalSrc,
    /const handleReset = \(\) => \{\s*setTempCategory\("ALL"\);\s*\};/,
  );
  assert.equal(filterModalSrc.includes("student grievances"), false);

  const tokenizedFiles = [
    "src/screens/complaints/constants.ts",
    "src/screens/complaints/admin-complaints.tsx",
    "src/screens/complaints/components/admin-complaint-action-modal.tsx",
    "src/screens/complaints/components/complaint-filter-modal.tsx",
    "src/screens/complaints/components/complaint-card.tsx",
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

test("Sub-cycle 3 multi-lens remediation guards hold (S1-S3, U1-U3, Q1-Q2)", () => {
  const controllerSrc = readMobileFile(
    "src/screens/complaints/hooks/use-admin-complaints-controller.ts",
  );
  // S1: Decoupled modal visibility preserves closing visual context during fade-out
  assert.match(
    controllerSrc,
    /const \[isConfirmModalVisible, setIsConfirmModalVisible\] = useState\(false\)/,
  );
  assert.match(
    controllerSrc,
    /const handleCloseActionModal = useCallback\(\(\) => \{\s*setIsConfirmModalVisible\(false\);\s*\}, \[\]\);/,
  );
  // S2: Immediate submit handler + pending debounce flag prevent premature empty flashes
  assert.match(controllerSrc, /searchDebounceTimerRef/);
  assert.match(controllerSrc, /handleSubmitSearch/);
  assert.match(controllerSrc, /isSearchPending/);
  // S3: Refresh concurrency lock + unfiltered total fallback
  assert.match(controllerSrc, /refreshingRef/);
  assert.match(controllerSrc, /infiniteData\?\.pages\?\.\[0\]\?\.pagination\?\.total/);

  const actionModalSrc = readMobileFile(
    "src/screens/complaints/components/admin-complaint-action-modal.tsx",
  );
  // Q1: Destructured stable mutateAsync callbacks
  assert.match(actionModalSrc, /mutateAsync:\s*updateStatusAsync/);
  assert.match(actionModalSrc, /mutateAsync:\s*deleteComplaintAsync/);
  // U1: Tablet centering, keyboard-open shrink, and remarks height cap
  assert.match(actionModalSrc, /alignSelf:\s*"center"/);
  assert.match(actionModalSrc, /flexShrink:\s*1/);
  assert.match(actionModalSrc, /maxHeight:\s*160/);
  // U3: Accessible busy/disabled states on Cancel/Confirm buttons
  assert.match(
    actionModalSrc,
    /accessibilityState=\{\{\s*disabled:\s*isActionLoading\s*\}\}/,
  );
  assert.match(
    actionModalSrc,
    /accessibilityState=\{\{\s*disabled:\s*isActionLoading,\s*busy:\s*isActionLoading,\s*\}\}/,
  );

  const screenSrc = readMobileFile("src/screens/complaints/admin-complaints.tsx");
  // S2 & U2: Search submit wiring, keyboard dismiss/tap behavior & >=44dp hitSlops
  assert.match(screenSrc, /onSubmitEditing=\{handleSubmitSearch\}/);
  assert.match(screenSrc, /keyboardDismissMode="on-drag"/);
  assert.match(screenSrc, /keyboardShouldPersistTaps="handled"/);
  assert.match(screenSrc, /hitSlop=\{\{\s*top:\s*14,\s*bottom:\s*14,\s*left:\s*14,\s*right:\s*14\s*\}\}/);

  const filterModalSrc = readMobileFile(
    "src/screens/complaints/components/complaint-filter-modal.tsx",
  );
  // U2 & U3: Top safe-area padding on backdrop, minimum sheet height floor & Reset hitSlop
  assert.match(filterModalSrc, /paddingTop:\s*Math\.max\(insets\.top,\s*16\)/);
  assert.match(filterModalSrc, /Math\.max\(\s*240,/);
  assert.match(filterModalSrc, /hitSlop=\{\{\s*top:\s*10,\s*bottom:\s*10,\s*left:\s*10,\s*right:\s*10\s*\}\}/);

  // Q2: Dead inline-loading props & style removed from ComplaintCard
  const cardSrc = readMobileFile(
    "src/screens/complaints/components/complaint-card.tsx",
  );
  assert.equal(/\bisActionLoading\b/.test(cardSrc), false);
  assert.equal(/\bactiveActionId\b/.test(cardSrc), false);
  assert.equal(/\bisCurrentItemLoading\b/.test(cardSrc), false);
  assert.equal(/\binlineLoading\b/.test(cardSrc), false);
});

test("notification tap invalidates ['complaints'] and useDeleteComplaint invalidates ['admin-dashboard-stats']", () => {
  const notifLogic = loadTsModule("src/features/notifications/notification-logic.ts");
  assert.deepEqual(
    notifLogic.getHubQueryKeysToInvalidateForRoute("/(tabs)/complaints"),
    [["complaints"]],
  );
  assert.deepEqual(
    notifLogic.getHubQueryKeysToInvalidateForRoute("/(tabs)/admin_complaints"),
    [["complaints"]],
  );

  const hooksSrc = readMobileFile("src/features/complaints/useComplaints.ts");
  assert.match(
    hooksSrc,
    /useDeleteComplaint[\s\S]*queryClient\.invalidateQueries\(\{\s*queryKey:\s*\["admin-dashboard-stats"\]\s*\}\)/,
  );
});
