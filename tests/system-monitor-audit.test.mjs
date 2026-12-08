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

const VALID_DIAGNOSTICS_FIXTURE = {
  timestamp: "2026-12-09T01:00:00.000Z",
  isOverallHealthy: true,
  overallLatencyMs: 42,
  environment: "production",
  hostNode: "Linux x64",
  database: {
    status: "healthy",
    usedBytes: 1024,
    usedFormatted: "1 KB",
    limitBytes: 524288000,
    limitFormatted: "500 MB",
    remainingBytes: 524286976,
    remainingFormatted: "500 MB",
    percentUsed: 0,
    activeConnections: 2,
    totalTables: 28,
    latencyMs: 12,
  },
  cloudinary: {
    status: "healthy",
    plan: "Free",
    storageUsedBytes: 2048,
    storageUsedFormatted: "2 KB",
    creditsUsed: 1,
    creditsLimit: 25,
    creditsRemaining: 24,
    creditsPercentUsed: 4,
    objectsCount: 10,
    bandwidthUsedBytes: 4096,
    bandwidthUsedFormatted: "4 KB",
  },
  brevo: {
    status: "healthy",
    planType: "Free",
    dailyCreditLimit: 300,
    creditsRemaining: 290,
    creditsUsed: 10,
    creditsPercentUsed: 3.3,
    accountEmail: "ad***@smuct.ac.bd",
    relayStatus: "Standard",
  },
  runtime: {
    status: "healthy",
    uptimeSeconds: 120,
    uptimeFormatted: "2m",
    nodeVersion: "v22.0.0",
    platform: "linux",
    arch: "x64",
    memory: {
      rssBytes: 1000,
      rssFormatted: "1 KB",
      containerLimitBytes: 536870912,
      containerLimitFormatted: "512 MB",
      percentContainerRam: 10,
      headroomFormatted: "512 MB",
      heapUsedBytes: 500,
      heapUsedFormatted: "500 B",
      heapTotalBytes: 800,
      heapTotalFormatted: "800 B",
      heapLimitBytes: 536870912,
      heapLimitFormatted: "512 MB",
      percentHeapUsed: 1,
    },
  },
  servicesMatrix: [],
  systemLogs: [
    {
      id: "log-1",
      level: "SUCCESS",
      service: "DATABASE",
      message: "Pool verified",
      timestamp: "2026-12-09T01:00:00.000Z",
    },
    {
      id: "log-2",
      level: "INFO",
      service: "EMAIL",
      message: "Brevo REST API v3 active",
      timestamp: "2026-12-09T01:00:00.000Z",
    },
  ],
};

test("system-monitor-logic computes percentages, cluster health, readiness, payload validation, and safe error extraction", () => {
  const logic = loadTsModule("src/features/system-monitor/system-monitor-logic.ts");

  assert.equal(logic.clampPercent(-10), 0);
  assert.equal(logic.clampPercent(Number.NaN), 0);
  assert.equal(logic.clampPercent(42.36), 42.4);
  assert.equal(logic.clampPercent(150), 100);
  assert.equal(logic.computeFreePercent(112), "0.0");
  assert.equal(logic.computeFreePercent(25.5), "74.5");
  assert.equal(logic.computeProgressBarWidth(0), 0);
  assert.equal(logic.computeProgressBarWidth(1), 4);
  assert.equal(logic.computeProgressBarWidth(120), 100);

  assert.equal(
    logic.deriveClusterHealthState({ isLoading: false, isOffline: true }).state,
    "unreachable",
  );
  assert.equal(
    logic.deriveClusterHealthState({ isLoading: true, isOffline: false }).state,
    "checking",
  );
  assert.equal(
    logic.deriveClusterHealthState({
      readiness: {
        isOnline: false,
        isDegraded: false,
        dbStatus: "unknown",
        latencyMs: 0,
        status: "offline",
      },
      isLoading: false,
      isOffline: false,
    }).state,
    "unreachable",
  );
  assert.equal(
    logic.deriveClusterHealthState({
      readiness: {
        isOnline: true,
        isDegraded: true,
        dbStatus: "unavailable",
        latencyMs: 50,
        status: "degraded",
      },
      diagnostics: VALID_DIAGNOSTICS_FIXTURE,
      isLoading: false,
      isOffline: false,
    }).label,
    "DATABASE UNAVAILABLE",
  );
  assert.equal(
    logic.deriveClusterHealthState({
      readiness: {
        isOnline: true,
        isDegraded: false,
        dbStatus: "connected",
        latencyMs: 12,
        status: "ok",
      },
      diagnostics: { ...VALID_DIAGNOSTICS_FIXTURE, isOverallHealthy: false },
      isLoading: false,
      isOffline: false,
    }).state,
    "degraded",
  );
  assert.equal(
    logic.deriveClusterHealthState({
      readiness: {
        isOnline: true,
        isDegraded: false,
        dbStatus: "connected",
        latencyMs: 12,
        status: "ok",
      },
      diagnostics: VALID_DIAGNOSTICS_FIXTURE,
      isLoading: false,
      isOffline: false,
    }).state,
    "operational",
  );

  assert.equal(
    logic.filterSystemLogs(VALID_DIAGNOSTICS_FIXTURE.systemLogs, "ALL").length,
    2,
  );
  assert.equal(
    logic.filterSystemLogs(VALID_DIAGNOSTICS_FIXTURE.systemLogs, "EMAIL")
      .length,
    1,
  );
  assert.equal(logic.formatMonitorTime(undefined), "--");
  assert.equal(logic.formatMonitorTime("not-a-date"), "--");
  assert.notEqual(logic.formatMonitorTime("2026-12-09T01:00:00.000Z"), "--");

  const okReady = logic.parseReadinessResponse(
    200,
    { status: "ok", db: "connected", timestamp: "2026-12-09T01:00:00.000Z" },
    18.6,
  );
  assert.deepEqual(okReady, {
    isOnline: true,
    isDegraded: false,
    dbStatus: "connected",
    latencyMs: 19,
    status: "ok",
    timestamp: "2026-12-09T01:00:00.000Z",
  });

  const degradedReady = logic.parseReadinessResponse(
    503,
    { status: "degraded", db: "unavailable" },
    45,
  );
  assert.equal(degradedReady.isOnline, true);
  assert.equal(degradedReady.isDegraded, true);
  assert.equal(degradedReady.dbStatus, "unavailable");

  assert.equal(
    logic.assertValidDiagnosticsResponse(VALID_DIAGNOSTICS_FIXTURE).hostNode,
    "Linux x64",
  );
  assert.throws(() => logic.assertValidDiagnosticsResponse({}));
  assert.throws(() =>
    logic.assertValidDiagnosticsResponse({
      ...VALID_DIAGNOSTICS_FIXTURE,
      database: { ...VALID_DIAGNOSTICS_FIXTURE.database, status: undefined },
    }),
  );
  assert.equal(
    logic.assertValidCleanupResponse({
      unverifiedUsersDeleted: 2,
      expiredVerificationsDeleted: 5,
      expiredSessionsDeleted: 3,
      cutoffTime: "2026-12-08T01:00:00.000Z",
    }).expiredSessionsDeleted,
    3,
  );
  assert.throws(() => logic.assertValidCleanupResponse({}));
  assert.throws(() =>
    logic.assertValidCleanupResponse({
      unverifiedUsersDeleted: Number.NaN,
      expiredVerificationsDeleted: 0,
      expiredSessionsDeleted: 0,
      cutoffTime: "2026-12-08T01:00:00.000Z",
    }),
  );
  assert.throws(() =>
    logic.assertValidCleanupResponse({
      unverifiedUsersDeleted: -1,
      expiredVerificationsDeleted: 0,
      expiredSessionsDeleted: 0,
      cutoffTime: "2026-12-08T01:00:00.000Z",
    }),
  );
  assert.throws(() =>
    logic.assertValidCleanupResponse({
      unverifiedUsersDeleted: 1,
      expiredVerificationsDeleted: 0,
      expiredSessionsDeleted: 0,
      cutoffTime: "not-a-date",
    }),
  );

  assert.equal(logic.normalizeCleanupHours(undefined), 24);
  assert.equal(logic.normalizeCleanupHours(0), 1);
  assert.equal(logic.normalizeCleanupHours(9999), 720);
  assert.equal(logic.normalizeCleanupHours(48.9), 48);

  assert.equal(logic.isSystemMonitorCanceledError({ code: "ERR_CANCELED" }), true);
  assert.equal(logic.isSystemMonitorCanceledError({ name: "AbortError" }), true);
  assert.equal(logic.isSystemMonitorCanceledError(new Error("boom")), false);

  assert.equal(
    logic.extractSystemMonitorErrorMessage({ code: "ERR_CANCELED" }, "fallback"),
    "",
  );
  assert.match(
    logic.extractSystemMonitorErrorMessage(new Error("x"), "fallback", true),
    /offline/i,
  );
  assert.match(
    logic.extractSystemMonitorErrorMessage({ response: { status: 409 } }, "fallback"),
    /already running/i,
  );
  assert.match(
    logic.extractSystemMonitorErrorMessage({ response: { status: 429 } }, "fallback"),
    /Too many requests/i,
  );
  assert.match(
    logic.extractSystemMonitorErrorMessage({ code: "ECONNABORTED" }, "fallback"),
    /timed out/i,
  );
  assert.match(
    logic.extractSystemMonitorErrorMessage(
      new Error("timeout of 20000ms exceeded"),
      "fallback",
    ),
    /timed out/i,
  );
  assert.equal(
    logic.extractSystemMonitorErrorMessage(
      { response: { status: 500, data: { message: "raw sql error" } } },
      "Safe fallback",
    ),
    "Safe fallback",
  );
  assert.equal(
    logic.extractSystemMonitorErrorMessage(
      new Error("Cannot read properties of undefined"),
      "Safe fallback",
    ),
    "Safe fallback",
  );
  assert.equal(
    logic.extractSystemMonitorErrorMessage(
      { response: { status: 500, data: { message: "<html>502 Bad Gateway</html>" } } },
      "Safe fallback",
    ),
    "Safe fallback",
  );
});

test("system-monitor-service targets /health/ready, omits refresh on default polls, forwards AbortSignal, and validates responses", async () => {
  const logic = loadTsModule("src/features/system-monitor/system-monitor-logic.ts");
  const calls = [];
  let readinessBehavior = "ok";

  const service = loadTsModule("src/services/system-monitor-service.ts", (id) => {
    if (id === "axios") {
      return {
        get: async (url, cfg) => {
          calls.push({ kind: "axios.get", url, cfg });
          if (readinessBehavior === "canceled") {
            throw Object.assign(new Error("canceled"), { code: "ERR_CANCELED" });
          }
          if (readinessBehavior === "network") {
            throw new Error("Network Error");
          }
          if (readinessBehavior === "503") {
            return {
              status: 503,
              data: { status: "degraded", db: "unavailable" },
            };
          }
          return {
            status: 200,
            data: { status: "ok", db: "connected", timestamp: "2026-12-09T01:00:00.000Z" },
          };
        },
      };
    }
    if (id === "./api") {
      return {
        api: {
          get: async (url, cfg) => {
            calls.push({ kind: "api.get", url, cfg });
            return { data: { data: VALID_DIAGNOSTICS_FIXTURE } };
          },
          post: async (url, body, cfg) => {
            calls.push({ kind: "api.post", url, body, cfg });
            return {
              data: {
                data: {
                  unverifiedUsersDeleted: 1,
                  expiredVerificationsDeleted: 2,
                  expiredSessionsDeleted: 3,
                  cutoffTime: "2026-12-08T01:00:00.000Z",
                },
              },
            };
          },
        },
      };
    }
    if (id === "./api-config") {
      return { API_BASE_URL: "https://api.example.com" };
    }
    if (id === "@/features/system-monitor/system-monitor-logic") {
      return logic;
    }
    throw new Error(`Unexpected import: ${id}`);
  });

  const controller = new AbortController();
  const readyOk = await service.getSystemReadiness(controller.signal);
  assert.equal(readyOk.isOnline, true);
  assert.equal(readyOk.isDegraded, false);
  assert.equal(calls[0].url, "https://api.example.com/health/ready");
  assert.equal(calls[0].cfg.validateStatus(503), true);
  assert.equal(calls[0].cfg.validateStatus(500), false);
  assert.equal(calls[0].cfg.signal, controller.signal);

  readinessBehavior = "503";
  const ready503 = await service.getSystemReadiness();
  assert.equal(ready503.isOnline, true);
  assert.equal(ready503.isDegraded, true);
  assert.equal(ready503.dbStatus, "unavailable");

  readinessBehavior = "network";
  const readyOffline = await service.getSystemReadiness();
  assert.equal(readyOffline.isOnline, false);
  assert.equal(readyOffline.status, "offline");

  readinessBehavior = "canceled";
  await assert.rejects(() => service.getSystemReadiness(), {
    code: "ERR_CANCELED",
  });

  await service.getSystemDiagnostics({ signal: controller.signal });
  const autoDiagCall = calls.find(
    (c) => c.kind === "api.get" && c.url === "/admin/system-diagnostics",
  );
  assert.equal(autoDiagCall.cfg.params, undefined);
  assert.equal(autoDiagCall.cfg.signal, controller.signal);

  await service.getSystemDiagnostics({ refresh: true });
  const manualDiagCall = calls.filter((c) => c.kind === "api.get")[1];
  assert.deepEqual(manualDiagCall.cfg.params, { refresh: "true" });

  const cleanup = await service.runMaintenanceCleanup(999);
  assert.equal(cleanup.expiredSessionsDeleted, 3);
  const cleanupCall = calls.find((c) => c.kind === "api.post");
  assert.equal(cleanupCall.url, "/users/maintenance/cleanup");
  assert.deepEqual(cleanupCall.cfg.params, { hours: 720 });
});

test("Mobile-4, Mobile-14, Mobile-21, Mobile-27: route guards, hook policy, theme tokenization, and modal accessibility hold", () => {
  const tabRoute = readMobileFile("src/app/(tabs)/admin_system_monitor.tsx");
  const redirectRoute = readMobileFile("src/app/admin/system-monitor.tsx");
  for (const src of [tabRoute, redirectRoute]) {
    assert.equal(src.includes("useCurrentUser()"), true);
    assert.equal(src.includes('href="/(auth)/login"'), true);
    assert.equal(src.includes('user?.role !== "ADMIN"'), true);
    assert.equal(src.includes('href="/(tabs)"'), true);
  }

  const hooksSrc = readMobileFile("src/features/system-monitor/useSystemMonitor.ts");
  assert.equal(hooksSrc.includes("isAuthorizedAdmin"), true);
  assert.equal(hooksSrc.includes("refetchIntervalInBackground: false"), true);
  assert.equal(hooksSrc.includes("shouldRetrySystemMonitorQuery"), true);
  assert.equal(hooksSrc.includes('["admin-dashboard-stats"]'), true);
  assert.equal(hooksSrc.includes('["adminUsers"]'), true);

  const screenFiles = [
    "src/app/(tabs)/admin_system_monitor.tsx",
    "src/app/admin/system-monitor.tsx",
    "src/screens/admin-system-monitor/AdminSystemMonitorScreen.tsx",
    "src/screens/admin-system-monitor/constants.ts",
    "src/screens/admin-system-monitor/hooks/use-system-monitor-controller.ts",
    "src/screens/admin-system-monitor/components/monitor-header.tsx",
    "src/screens/admin-system-monitor/components/monitor-status-banners.tsx",
    "src/screens/admin-system-monitor/components/cluster-hero-card.tsx",
    "src/screens/admin-system-monitor/components/observability-console-card.tsx",
    "src/screens/admin-system-monitor/components/infrastructure-quotas-section.tsx",
    "src/screens/admin-system-monitor/components/runtime-memory-card.tsx",
    "src/screens/admin-system-monitor/components/maintenance-cleanup-card.tsx",
    "src/screens/admin-system-monitor/components/cleanup-confirm-modal.tsx",
  ];

  for (const relPath of screenFiles) {
    const content = readMobileFile(relPath);
    assert.equal(
      /#[0-9a-fA-F]{3,8}\b/.test(content),
      false,
      `Raw hex literal found in ${relPath}`,
    );
    assert.equal(
      /rgba?\(/i.test(content),
      false,
      `Raw rgb/rgba literal found in ${relPath}`,
    );
    assert.equal(
      /\bany\b/.test(content),
      false,
      `any type found in ${relPath}`,
    );
  }

  const mainScreenSrc = readMobileFile(
    "src/screens/admin-system-monitor/AdminSystemMonitorScreen.tsx",
  );
  assert.equal(mainScreenSrc.includes("{isFocused && <ExpoStatusBar style=\"dark\" />}"), true);
  assert.equal(mainScreenSrc.includes("refreshing={isManualRefreshing}"), true);
  assert.equal(mainScreenSrc.includes("StatusBar.setBarStyle"), false);

  const controllerSrc = readMobileFile(
    "src/screens/admin-system-monitor/hooks/use-system-monitor-controller.ts",
  );
  assert.equal(controllerSrc.includes("mutateAsync: runCleanupAsync"), true);
  assert.equal(controllerSrc.includes("cleanupMutation"), false);
  assert.equal(controllerSrc.includes("toastTimerRef"), true);
  assert.equal(controllerSrc.includes("clearTimeout(toastTimerRef.current)"), true);

  const serviceSrc = readMobileFile("src/services/system-monitor-service.ts");
  assert.equal(serviceSrc.includes("isSystemMonitorCanceledError"), true);
  assert.equal(serviceSrc.includes("function isCanceledError"), false);

  const logic = loadTsModule("src/features/system-monitor/system-monitor-logic.ts");
  const hooksModule = loadTsModule(
    "src/features/system-monitor/useSystemMonitor.ts",
    (id) => {
      if (id === "@tanstack/react-query") {
        return { useMutation: () => {}, useQuery: () => {}, useQueryClient: () => {} };
      }
      if (id === "@/hooks/use-current-user") return { useCurrentUser: () => {} };
      if (id === "@/services/system-monitor-service") return {};
      if (id === "./system-monitor-logic") return logic;
      throw new Error(`Unexpected import: ${id}`);
    },
  );
  assert.equal(hooksModule.shouldRetrySystemMonitorQuery(0, { code: "ERR_CANCELED" }), false);
  assert.equal(hooksModule.shouldRetrySystemMonitorQuery(0, { response: { status: 403 } }), false);
  assert.equal(hooksModule.shouldRetrySystemMonitorQuery(0, { response: { status: 503 } }), true);
  assert.equal(hooksModule.shouldRetrySystemMonitorQuery(1, { response: { status: 503 } }), false);

  const heroSrc = readMobileFile(
    "src/screens/admin-system-monitor/components/cluster-hero-card.tsx",
  );
  assert.equal(heroSrc.includes('"High RAM"'), true);

  const headerSrc = readMobileFile(
    "src/screens/admin-system-monitor/components/monitor-header.tsx",
  );
  assert.equal(headerSrc.includes("animation.stop()"), true);

  const modalSrc = readMobileFile(
    "src/screens/admin-system-monitor/components/cleanup-confirm-modal.tsx",
  );
  assert.equal(modalSrc.includes("useModalStatusBar"), true);
  assert.equal(modalSrc.includes("useStatusBarSyncedModalVisible"), true);
  assert.equal(modalSrc.includes("accessibilityViewIsModal={true}"), true);
  assert.equal(modalSrc.includes("navigationBarTranslucent={true}"), true);
  assert.equal(modalSrc.includes("{syncedVisible && (\n          <Toast config={toastConfig}"), true);
});
