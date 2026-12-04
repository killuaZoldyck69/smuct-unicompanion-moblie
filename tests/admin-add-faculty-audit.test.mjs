import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import * as programsModule from "../src/data/programs.ts";

const ROOT = process.cwd();

function readMobileFile(relPath) {
  return fs.readFileSync(path.resolve(ROOT, relPath), "utf8");
}

function loadAdminAddFacultyUtils() {
  const dirLogicSrc = readMobileFile("src/features/directory/directory-logic.ts");
  const dirLogicOut = ts.transpileModule(dirLogicSrc, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const dirMod = { exports: {} };
  new Function("exports", "module", "require", dirLogicOut)(
    dirMod.exports,
    dirMod,
    (id) => {
      if (id === "@/data/programs") return programsModule;
      throw new Error(`Unexpected import in directory-logic: ${id}`);
    },
  );

  const constantsSrc = readMobileFile("src/screens/admin-add-faculty/constants.ts");
  const constantsStub = {
    MAX_CONSULTATION_SLOTS: 50,
    MAX_EXPERTISE_FIELDS: 50,
    MAX_QUALIFICATIONS: 20,
    MAX_PASSWORD_LENGTH: 128,
    DAYS_OF_WEEK: [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ],
  };
  assert.equal(constantsSrc.includes("MAX_PASSWORD_LENGTH = 128"), true);

  const utilsSrc = readMobileFile("src/screens/admin-add-faculty/utils.ts");
  const utilsOut = ts.transpileModule(utilsSrc, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const utilsMod = { exports: {} };
  new Function("exports", "module", "require", utilsOut)(
    utilsMod.exports,
    utilsMod,
    (id) => {
      if (id === "@/features/directory/directory-logic") return dirMod.exports;
      if (id === "./constants") return constantsStub;
      throw new Error(`Unexpected import in utils: ${id}`);
    },
  );

  return utilsMod.exports;
}

test("admin-add-faculty utils enforce optional custom password complexity without Math.random fallback", () => {
  const utils = loadAdminAddFacultyUtils();
  const utilsSrc = readMobileFile("src/screens/admin-add-faculty/utils.ts");

  assert.equal(utilsSrc.includes("Math.random"), false);
  assert.equal(utilsSrc.includes("generateRandomPassword"), false);
  assert.equal(utilsSrc.includes("generateDefaultPassword"), false);

  assert.equal(utils.validatePasswordComplexity("Strong!Pass1").isValid, true);
  assert.equal(utils.validatePasswordComplexity(`${"Aa1!".repeat(32)}`).isValid, true);
  assert.equal(utils.validatePasswordComplexity(`${"Aa1!".repeat(32)}x`).isValid, false);
  assert.equal(utils.validatePasswordComplexity("weak").isValid, false);
});

test("admin-add-faculty utils validate optional http(s) URLs & consultation slot time order", () => {
  const utils = loadAdminAddFacultyUtils();

  assert.deepEqual(utils.normalizeOptionalHttpUrl("   "), { value: undefined });
  assert.deepEqual(utils.normalizeOptionalHttpUrl("linkedin.com/in/prof-x"), {
    value: "https://linkedin.com/in/prof-x",
  });
  for (const bad of ["javascript:alert(1)", "http://127.0.0.1:5000", "file:///etc/passwd"]) {
    const res = utils.normalizeOptionalHttpUrl(bad);
    assert.equal(Boolean(res.error), true, `Expected ${bad} to fail validation`);
  }

  const start = new Date(2026, 0, 1, 10, 0, 0);
  const later = new Date(2026, 0, 1, 11, 0, 0);
  const earlier = new Date(2026, 0, 1, 9, 30, 0);
  assert.equal(utils.isEndTimeAfterStartTime(start, later), true);
  assert.equal(utils.isEndTimeAfterStartTime(start, start), false);
  assert.equal(utils.isEndTimeAfterStartTime(start, earlier), false);
});

test("Sub-cycle 2 remediation source guards: S1 Option A, S3 notice TTL/blur, U1-U3 modals/a11y, Q1-Q3 memoization", () => {
  assert.equal(
    fs.existsSync(
      path.resolve(ROOT, "src/screens/admin-add-faculty/components/modals/edit-batch-modal.tsx"),
    ),
    false,
  );

  const indexSrc = readMobileFile("src/screens/admin-add-faculty/index.tsx");
  assert.equal(indexSrc.includes('<Redirect href="/(tabs)" />'), true);
  assert.equal(indexSrc.includes("router.replace"), false);
  assert.equal(indexSrc.includes('<ExpoStatusBar style="dark" />'), true);
  assert.equal(indexSrc.includes("<StatusBar"), false);
  assert.equal(indexSrc.includes("useFocusEffect"), true);
  assert.equal(indexSrc.includes("new Set()"), true);
  assert.equal(indexSrc.includes("handleOpenSlotModal"), true);
  assert.equal(indexSrc.includes("scrollTo({ y: 0, animated: true })"), true);

  const hookSrc = readMobileFile("src/screens/admin-add-faculty/hooks/use-add-faculty-form.ts");
  assert.equal(hookSrc.includes("registerTeacher"), true);
  assert.equal(hookSrc.includes("useNetworkStatus"), true);
  assert.equal(hookSrc.includes("submittingRef"), true);
  assert.equal(hookSrc.includes("createInitialFormData"), true);
  assert.equal(hookSrc.includes("useState<AddFacultyFormData>(\n    createInitialFormData"), true);
  assert.equal(hookSrc.includes("temporaryPasswordFallback"), true);
  assert.equal(hookSrc.includes("CREDENTIALS_NOTICE_TTL_MS"), true);
  assert.equal(hookSrc.includes('queryKey: ["teachersDirectory"]'), true);
  assert.equal(hookSrc.includes('queryKey: ["adminUsers"]'), true);
  assert.equal(hookSrc.includes('queryKey: ["admin-dashboard-stats"]'), true);
  assert.equal(hookSrc.includes("router.back()"), false);
  assert.equal(hookSrc.includes("error: any"), false);

  const serviceSrc = readMobileFile("src/services/teacher-service.ts");
  assert.equal(serviceSrc.includes("export const registerTeacher"), true);
  assert.equal(serviceSrc.includes("temporaryPasswordFallback?: string"), true);

  const constantsSrc = readMobileFile("src/screens/admin-add-faculty/constants.ts");
  assert.equal(constantsSrc.includes("COMMON_DAY_OFF_OPTIONS"), false);
  assert.equal(constantsSrc.includes('from "@/theme/colors"'), true);

  const headerSrc = readMobileFile("src/screens/admin-add-faculty/components/faculty-header.tsx");
  assert.equal(headerSrc.includes("Platform.select"), false);

  const expertiseModalSrc = readMobileFile(
    "src/screens/admin-add-faculty/components/modals/add-expertise-modal.tsx",
  );
  assert.equal(expertiseModalSrc.includes("autoFocus={true}"), false);

  for (const modalPath of [
    "src/screens/admin-add-faculty/components/selection-modal.tsx",
    "src/screens/admin-add-faculty/components/modals/add-slot-modal.tsx",
    "src/screens/admin-add-faculty/components/modals/add-qualification-modal.tsx",
    "src/screens/admin-add-faculty/components/modals/add-expertise-modal.tsx",
  ]) {
    const src = readMobileFile(modalPath);
    assert.equal(src.includes("ModalKeyboardAvoidingView"), true, `${modalPath} missing ModalKeyboardAvoidingView`);
    assert.equal(src.includes("useModalStatusBar"), true, `${modalPath} missing useModalStatusBar`);
    assert.equal(src.includes("accessibilityViewIsModal={true}"), true, `${modalPath} missing accessibilityViewIsModal`);
    assert.equal(
      src.includes('{visible && <ExpoStatusBar style="light" />}'),
      true,
      `${modalPath} must gate ExpoStatusBar behind visible`,
    );
    assert.equal(src.includes("useEffect("), true, `${modalPath} missing state reset useEffect`);
  }

  const slotModalSrc = readMobileFile(
    "src/screens/admin-add-faculty/components/modals/add-slot-modal.tsx",
  );
  assert.equal(slotModalSrc.includes("const startTime = formatTimeAmPm(startDate)"), true);
  assert.equal(slotModalSrc.includes("const endTime = formatTimeAmPm(endDate)"), true);

  const selectionSrc = readMobileFile("src/screens/admin-add-faculty/components/selection-modal.tsx");
  assert.equal(selectionSrc.includes("useWindowDimensions"), true);
  assert.equal(selectionSrc.includes('Dimensions.get("window")'), false);
});
