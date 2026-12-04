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

function loadAddFacultyFormHelpers() {
  const errSrc = readMobileFile("src/features/profile/profile-error-utils.ts");
  const errOut = ts.transpileModule(errSrc, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const errMod = { exports: {} };
  new Function("exports", "module", errOut)(errMod.exports, errMod);

  const utils = loadAdminAddFacultyUtils();
  const helpersSrc = readMobileFile("src/screens/admin-add-faculty/form-helpers.ts");
  const helpersOut = ts.transpileModule(helpersSrc, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const helpersMod = { exports: {} };
  new Function("exports", "module", "require", helpersOut)(
    helpersMod.exports,
    helpersMod,
    (id) => {
      if (id === "@/data/programs") return programsModule;
      if (id === "@/features/profile/profile-error-utils") return errMod.exports;
      if (id === "./utils") return utils;
      throw new Error(`Unexpected import in form-helpers: ${id}`);
    },
  );
  return helpersMod.exports;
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

  const hookLines = hookSrc.split(/\r?\n/).length;
  assert.equal(hookLines < 480, true, `use-add-faculty-form.ts exceeds 480 lines (${hookLines})`);
});

test("admin-add-faculty form-helpers validates payloads and extracts registration errors", () => {
  const helpers = loadAddFacultyFormHelpers();
  const base = {
    ...helpers.createInitialFormData(),
    teacherId: "10042",
    name: "Dr. Rahman",
    email: "rahman@smuct.ac.bd",
    faculty: helpers.UNIQUE_FACULTIES[0] || "FACULTY OF ENGINEERING & TECHNOLOGY",
    department: "CSE",
    designation: "Professor",
  };

  // Missing required field
  const missing = helpers.validateAndBuildRegisterTeacherPayload({ ...base, department: "" });
  assert.equal(missing.payload, undefined);
  assert.equal(missing.errorTitle, "Missing Required Fields");

  // Invalid teacherId
  const badId = helpers.validateAndBuildRegisterTeacherPayload({ ...base, teacherId: "abc" });
  assert.equal(badId.payload, undefined);
  assert.equal(badId.errorTitle, "Invalid Teacher ID");

  // Invalid email
  const badEmail = helpers.validateAndBuildRegisterTeacherPayload({ ...base, email: "invalid-email" });
  assert.equal(badEmail.payload, undefined);
  assert.equal(badEmail.errorTitle, "Invalid Email");

  // Weak custom password
  const weakPwd = helpers.validateAndBuildRegisterTeacherPayload({ ...base, password: "weak" });
  assert.equal(weakPwd.payload, undefined);
  assert.equal(weakPwd.errorTitle, "Password Requirement");

  // Blank password leaves payload.password undefined (server CSPRNG fallback)
  const autoPwd = helpers.validateAndBuildRegisterTeacherPayload({ ...base, password: "" });
  assert.ok(autoPwd.payload);
  assert.equal(autoPwd.payload.password, undefined);

  // Invalid advisoryBatch
  const badBatch = helpers.validateAndBuildRegisterTeacherPayload({ ...base, advisoryBatch: "0" });
  assert.equal(badBatch.payload, undefined);
  assert.equal(badBatch.errorTitle, "Invalid Advisory Batch");

  // Unsafe LinkedIn URL
  const badUrl = helpers.validateAndBuildRegisterTeacherPayload({ ...base, linkedInUrl: "javascript:alert(1)" });
  assert.equal(badUrl.payload, undefined);
  assert.equal(badUrl.errorTitle, "Invalid LinkedIn URL");

  // Valid full payload
  const valid = helpers.validateAndBuildRegisterTeacherPayload({
    ...base,
    password: "Strong!Password1",
    officeRoom: "1803",
    dayOff: "Friday",
    advisoryBatch: "30",
    consultationSlots: [{ id: "s1", day: "Sunday", startTime: "10:00 AM", endTime: "11:00 AM" }],
    expertiseFields: ["AI"],
    qualifications: [{ id: "q1", degree: "Ph.D.", field: "CSE", institution: "MIT" }],
    linkedInUrl: "linkedin.com/in/rahman",
  });
  assert.ok(valid.payload);
  assert.equal(valid.payload.advisoryBatch, 30);
  assert.equal(valid.payload.linkedInUrl, "https://linkedin.com/in/rahman");
  assert.equal(valid.payload.consultationSlots.length, 1);

  assert.deepEqual(
    helpers.extractRegistrationApiError({
      response: { status: 409, data: { errorSources: [{ message: "Teacher ID duplicate" }] } },
    }),
    { status: 409, message: "Teacher ID duplicate" },
  );
});
