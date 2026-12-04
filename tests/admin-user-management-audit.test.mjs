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

function loadAdminUsersUtils() {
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

  const utilsSrc = readMobileFile("src/screens/admin-users/utils.ts");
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
      if (id === "@/data/programs") return programsModule;
      if (id === "@/features/directory/directory-logic") return dirMod.exports;
      if (id === "@/utils/academic-formatters") return {};
      throw new Error(`Unexpected import in admin-users utils: ${id}`);
    },
  );

  return utilsMod.exports;
}

function loadProfileErrorUtils() {
  const errSrc = readMobileFile("src/features/profile/profile-error-utils.ts");
  const errOut = ts.transpileModule(errSrc, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const errMod = { exports: {} };
  new Function("exports", "module", "require", errOut)(
    errMod.exports,
    errMod,
    (id) => {
      throw new Error(`Unexpected import in profile-error-utils: ${id}`);
    },
  );
  return errMod.exports;
}

function loadAdminService(apiStub) {
  const svcSrc = readMobileFile("src/services/admin-service.ts");
  const svcOut = ts.transpileModule(svcSrc, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const svcMod = { exports: {} };
  new Function("exports", "module", "require", svcOut)(
    svcMod.exports,
    svcMod,
    (id) => {
      if (id === "./api") return { __esModule: true, default: apiStub };
      throw new Error(`Unexpected import in admin-service: ${id}`);
    },
  );
  return svcMod.exports;
}

function loadTeacherProfileHelpers() {
  const qualSrc = readMobileFile("src/utils/qualification-order.ts");
  const qualOut = ts.transpileModule(qualSrc, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const qualMod = { exports: {} };
  new Function("exports", "module", qualOut)(qualMod.exports, qualMod);

  const utils = loadAdminUsersUtils();
  const helpersSrc = readMobileFile(
    "src/screens/admin-users/components/profile-modal/edit-profile/teacher-profile-helpers.ts",
  );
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
      if (id === "@/utils/qualification-order") return qualMod.exports;
      if (id === "../../../utils") return utils;
      if (id === "../../../constants") {
        return {
          BLOOD_GROUP_API_TO_UI: {
            A_POSITIVE: "A+",
            A_NEGATIVE: "A-",
            B_POSITIVE: "B+",
            B_NEGATIVE: "B-",
            AB_POSITIVE: "AB+",
            AB_NEGATIVE: "AB-",
            O_POSITIVE: "O+",
            O_NEGATIVE: "O-",
          },
          BLOOD_GROUP_UI_TO_API: {
            "A+": "A_POSITIVE",
            "A-": "A_NEGATIVE",
            "B+": "B_POSITIVE",
            "B-": "B_NEGATIVE",
            "AB+": "AB_POSITIVE",
            "AB-": "AB_NEGATIVE",
            "O+": "O_POSITIVE",
            "O-": "O_NEGATIVE",
          },
        };
      }
      throw new Error(`Unexpected import in teacher-profile-helpers: ${id}`);
    },
  );
  return helpersMod.exports;
}

test("admin-users utils sanitize URLs, normalize phones, deduplicate users, and extract API errors", () => {
  const utils = loadAdminUsersUtils();

  // deduplicateUsersById
  const deduped = utils.deduplicateUsersById([
    { id: "u1", name: "Alice" },
    { id: "u2", name: "Bob" },
    { id: "u1", name: "Alice Duplicate" },
    { id: "", name: "Empty" },
  ]);
  assert.deepEqual(
    deduped.map((u) => u.id),
    ["u1", "u2"],
  );
  assert.equal(deduped[0].name, "Alice");

  // normalizeOptionalHttpUrl
  assert.deepEqual(utils.normalizeOptionalHttpUrl("   ", "LinkedIn URL"), {
    value: null,
  });
  assert.deepEqual(
    utils.normalizeOptionalHttpUrl("https://linkedin.com/in/alice", "LinkedIn URL"),
    { value: "https://linkedin.com/in/alice" },
  );
  const badJsUrl = utils.normalizeOptionalHttpUrl("javascript:alert(1)", "website URL");
  assert.equal(badJsUrl.value, null);
  assert.equal(typeof badJsUrl.error, "string");
  const badDataUrl = utils.normalizeOptionalHttpUrl("data:text/html,hi", "website URL");
  assert.equal(badDataUrl.value, null);
  assert.equal(typeof badDataUrl.error, "string");

  // Phone helpers
  assert.equal(utils.normalizeBangladeshPhone(null), "+880");
  assert.equal(utils.normalizeBangladeshPhone("01712345678"), "+8801712345678");
  assert.equal(utils.normalizeBangladeshPhone("8801712345678"), "+8801712345678");
  assert.equal(utils.normalizeBangladeshPhone("+8801712345678"), "+8801712345678");
  assert.equal(utils.normalizeBangladeshPhone("+14155552671"), "+14155552671");
  assert.equal(utils.formatBangladeshPhoneInput("01712345678"), "+8801712345678");
  assert.equal(utils.formatBangladeshPhoneInput("+8801712-345abc"), "+8801712345");
  assert.equal(utils.formatBangladeshPhoneInput("+14155552671"), "+14155552671");

  const shortPhone = utils.isValidOptionalPhoneNumber("+88012");
  assert.equal(shortPhone.cleanPhone, null);
  assert.equal(typeof shortPhone.error, "string");
  const validBdPhone = utils.isValidOptionalPhoneNumber("+8801712345678");
  assert.equal(validBdPhone.cleanPhone, "+8801712345678");
  assert.equal(validBdPhone.error, undefined);
  const emptyBdPrefix = utils.isValidOptionalPhoneNumber("+880");
  assert.equal(emptyBdPrefix.cleanPhone, null);
  assert.equal(emptyBdPrefix.error, undefined);

  // Canonical faculties and departments (no hardcoded legacy "Faculty of Science & IT")
  const faculties = utils.getFacultyOptions();
  assert.equal(faculties.includes("Faculty of Science & IT"), false);
  assert.equal(faculties.length > 0, true);
  const cseProgram = programsModule.universityPrograms.find(
    (p) => p.departmentShortName === "CSE" || p.department === "CSE",
  );
  assert.ok(cseProgram);
  assert.equal(
    utils.resolveDefaultFacultyForDepartment("", "CSE"),
    cseProgram.faculty,
  );
  const engDepts = utils.getDepartmentsForFaculty(cseProgram.faculty);
  assert.equal(engDepts.length > 0, true);

  // Canonical extractApiErrorMessage from profile-error-utils.ts
  const { extractApiErrorMessage } = loadProfileErrorUtils();
  assert.equal(
    extractApiErrorMessage(
      { response: { data: { message: "Student ID already exists." } } },
      "Fallback",
    ),
    "Student ID already exists.",
  );
  assert.equal(
    extractApiErrorMessage(
      { response: { data: { errorSources: [{ message: "Invalid UUID" }] } } },
      "Fallback",
    ),
    "Invalid UUID",
  );
  assert.equal(
    extractApiErrorMessage(new Error("Network down"), "Fallback", true),
    "You appear to be offline. Check your internet connection and try again.",
  );
  assert.equal(extractApiErrorMessage(new Error("Network down"), "Fallback"), "Network down");
  assert.equal(extractApiErrorMessage({}, "Fallback"), "Fallback");
});

test("dead legacy features/admin files removed and app/admin/users redirects cleanly", () => {
  assert.equal(
    fs.existsSync(path.resolve(ROOT, "src/features/admin/useAdmin.ts")),
    false,
  );
  assert.equal(
    fs.existsSync(path.resolve(ROOT, "src/features/admin/types.ts")),
    false,
  );

  const legacyRoute = readMobileFile("src/app/admin/users.tsx");
  assert.equal(legacyRoute.includes('href="/(tabs)/admin_users"'), true);
});

test("admin-service.ts and use-admin-users.ts match canonical endpoints, offline guards, auth gating, and invalidations", () => {
  const serviceSrc = readMobileFile("src/services/admin-service.ts");
  assert.equal(serviceSrc.includes("export const getAdminUsers"), true);
  assert.equal(serviceSrc.includes("export const restrictAdminUser"), true);
  assert.equal(serviceSrc.includes("export const updateStudentSpecialRole"), true);
  assert.equal(serviceSrc.includes("export const updateTeacherPosition"), true);
  assert.equal(serviceSrc.includes("export const updateAdminTeacherProfile"), true);
  assert.equal(serviceSrc.includes("export const updateAdminStudentProfile"), true);
  assert.equal(serviceSrc.includes("deleteUserAdmin"), false);
  assert.equal(serviceSrc.includes("updateUserRoleAdmin"), false);

  const hookSrc = readMobileFile("src/screens/admin-users/hooks/use-admin-users.ts");
  assert.equal(hookSrc.includes("enabled: isAuthorizedAdmin"), true);
  assert.equal(hookSrc.includes("useNetworkStatus"), true);
  assert.equal(hookSrc.includes("ensureOnline"), true);
  assert.equal(hookSrc.includes('queryKey: ["adminUsers"]'), true);
  assert.equal(hookSrc.includes('queryKey: ["teachersDirectory"]'), true);
  assert.equal(hookSrc.includes('queryKey: ["admin-dashboard-stats"]'), true);
  assert.equal(hookSrc.includes("prev.id !== variables.userId"), true);
  assert.equal(hookSrc.includes('"bloodGroup" in updatedUser'), true);
  assert.equal(hookSrc.includes("signal"), true);
  assert.equal(hookSrc.includes("router.replace"), false);
  assert.equal(hookSrc.includes("handleDelete"), false);
  assert.equal(hookSrc.includes("isDeletingUser"), false);
});

test("admin-service getAdminUsers forwards AbortSignal, strips 'All' department, and strips tag on TEACHER tab", async () => {
  const calls = [];
  const adminSvc = loadAdminService({
    get: async (url, config) => {
      calls.push({ url, config });
      return { data: { data: [], pagination: { total: 0, page: 1, limit: 20, totalPages: 0 } } };
    },
  });

  const ac = new AbortController();
  await adminSvc.getAdminUsers({
    role: "TEACHER",
    department: "All",
    tag: "CR",
    search: "  alice ",
    page: 2,
    limit: 15,
    signal: ac.signal,
  });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "/users");
  assert.equal(calls[0].config.signal, ac.signal);
  assert.equal(calls[0].config.params.role, "TEACHER");
  assert.equal(calls[0].config.params.department, undefined);
  assert.equal(calls[0].config.params.tag, undefined);
  assert.equal(calls[0].config.params.search, "alice");
});

test("AdminUsersScreen, FilterModal, and profile/card media components enforce UI/UX audit contracts", () => {
  const screenSrc = readMobileFile("src/screens/admin-users/AdminUsersScreen.tsx");
  assert.equal(screenSrc.includes('<Redirect href="/" />'), true);
  assert.equal(screenSrc.includes("<ExpoStatusBar"), true);
  assert.equal(screenSrc.includes("useFocusEffect"), false);
  assert.equal(screenSrc.includes("<StatusBar"), false);
  assert.equal(screenSrc.includes('keyboardShouldPersistTaps="handled"'), true);
  assert.equal(screenSrc.includes('keyboardDismissMode="on-drag"'), true);
  assert.equal(screenSrc.includes("isOffline"), true);
  assert.equal(screenSrc.includes("isFetchNextPageError"), true);
  assert.equal(screenSrc.includes("tabBarClearance"), true);
  assert.equal(/!isFetchNextPageError\s*&&\s*!isOffline/.test(screenSrc), true);
  assert.equal(screenSrc.includes("RefreshControl"), true);
  assert.equal(screenSrc.includes("onApplyFilters={handleApplyFilters}"), true);
  assert.equal(screenSrc.includes("<DirectoryStatusBanners"), true);
  assert.equal(screenSrc.includes("<DirectoryEmptyOrErrorState"), true);
  assert.equal(screenSrc.includes("<DirectoryListFooter"), true);
  const screenLines = screenSrc.split(/\r?\n/).length;
  assert.equal(screenLines < 350, true, `AdminUsersScreen.tsx exceeds 350 lines (${screenLines})`);

  // Q2: Staged drafts in FilterModal & StatusBar synced mount
  const filterModalSrc = readMobileFile(
    "src/screens/admin-users/components/FilterModal.tsx",
  );
  assert.equal(filterModalSrc.includes("draftRoleTag"), true);
  assert.equal(filterModalSrc.includes("draftDepartment"), true);
  assert.equal(filterModalSrc.includes("onApplyFilters(draftDepartment, draftRoleTag)"), true);
  assert.equal(filterModalSrc.includes("useStatusBarSyncedModalVisible"), true);
  assert.equal(filterModalSrc.includes("accessibilityViewIsModal={true}"), true);

  // Removed trivial pass-through teacher-card wrappers & dead FACULTY_OPTIONS
  for (const deadWrapper of [
    "src/screens/admin-users/components/profile-modal/TeacherAcademicCard.tsx",
    "src/screens/admin-users/components/profile-modal/TeacherOfficeAvailabilityCard.tsx",
    "src/screens/admin-users/components/profile-modal/TeacherProfessionalProfileCard.tsx",
  ]) {
    assert.equal(fs.existsSync(path.resolve(ROOT, deadWrapper)), false, `${deadWrapper} still exists`);
  }
  const constantsSrc = readMobileFile("src/screens/admin-users/constants.ts");
  assert.equal(constantsSrc.includes("FACULTY_OPTIONS"), false);

  // Mobile-10: expo-image with memory-disk caching and fallback
  const userCardSrc = readMobileFile("src/screens/admin-users/components/UserCard.tsx");
  assert.equal(userCardSrc.includes('from "expo-image"'), true);
  assert.equal(userCardSrc.includes('cachePolicy="memory-disk"'), true);

  const heroSrc = readMobileFile(
    "src/screens/admin-users/components/profile-modal/ProfileHeroCard.tsx",
  );
  assert.equal(heroSrc.includes('from "expo-image"'), true);
  assert.equal(heroSrc.includes('cachePolicy="memory-disk"'), true);
  assert.equal(heroSrc.includes('"Faculty Member"'), true);
  assert.equal(heroSrc.includes('"Associate Professor"'), false);

  // Modal hygiene, zero legacy delete aliases, shared utils, and ModalKeyboardAvoidingView
  const facultyCardSrc = readMobileFile(
    "src/screens/admin-users/components/profile-modal/FacultyAdminActionsCard.tsx",
  );
  assert.equal(facultyCardSrc.includes("<RadioSheetModal"), true);
  assert.equal(facultyCardSrc.includes("<RestrictAccountButton"), true);
  assert.equal(facultyCardSrc.includes("onDelete"), false);
  assert.equal(facultyCardSrc.includes("isDeletingUser"), false);

  const modalPaths = [
    "src/screens/admin-users/components/profile-modal/UserProfileModal.tsx",
    "src/screens/admin-users/components/profile-modal/RestrictConfirmationModal.tsx",
    "src/screens/admin-users/components/profile-modal/RadioSheetModal.tsx",
    "src/screens/admin-users/components/profile-modal/edit-profile/EditProfileModalShell.tsx",
  ];

  for (const rel of modalPaths) {
    const src = readMobileFile(rel);
    assert.equal(src.includes("useModalStatusBar"), true, `${rel} missing useModalStatusBar`);
    assert.equal(
      src.includes("accessibilityViewIsModal={true}"),
      true,
      `${rel} missing accessibilityViewIsModal`,
    );
    assert.equal(src.includes("onDelete"), false, `${rel} still has onDelete`);
    assert.equal(src.includes("isDeletingUser"), false, `${rel} still has isDeletingUser`);
  }

  // Edit modals stay modular (<250 lines each) and compose EditProfileModalShell
  for (const editRel of [
    "src/screens/admin-users/components/profile-modal/EditStudentProfileModal.tsx",
    "src/screens/admin-users/components/profile-modal/EditTeacherProfileModal.tsx",
  ]) {
    const src = readMobileFile(editRel);
    const lineCount = src.split(/\r?\n/).length;
    assert.equal(lineCount < 250, true, `${editRel} exceeds 250 lines (${lineCount})`);
    assert.equal(src.includes("<EditProfileModalShell"), true, `${editRel} missing <EditProfileModalShell`);
    assert.equal(src.includes("onDelete"), false, `${editRel} still has onDelete`);
    assert.equal(src.includes("isDeletingUser"), false, `${editRel} still has isDeletingUser`);
  }

  const editProfileDir = path.resolve(
    ROOT,
    "src/screens/admin-users/components/profile-modal/edit-profile",
  );
  for (const entry of fs.readdirSync(editProfileDir)) {
    const fullPath = path.join(editProfileDir, entry);
    const lines = fs.readFileSync(fullPath, "utf8").split(/\r?\n/).length;
    assert.equal(lines < 400, true, `edit-profile/${entry} exceeds 400 lines (${lines})`);
  }

  const shellSrc = readMobileFile(
    "src/screens/admin-users/components/profile-modal/edit-profile/EditProfileModalShell.tsx",
  );
  assert.equal(shellSrc.includes("ModalKeyboardAvoidingView"), true);
  assert.equal(shellSrc.includes("<Toast config={toastConfig}"), true);

  const studentHookSrc = readMobileFile(
    "src/screens/admin-users/components/profile-modal/edit-profile/useEditStudentProfileForm.ts",
  );
  const studentHelpersSrc = readMobileFile(
    "src/screens/admin-users/components/profile-modal/edit-profile/student-profile-helpers.ts",
  );
  assert.equal(studentHookSrc.includes("submittingRef"), true);
  assert.equal(studentHelpersSrc.includes("normalizeOptionalHttpUrl"), true);
  assert.equal(studentHookSrc.includes("extractApiErrorMessage"), true);
  assert.equal(studentHookSrc.includes("Math.random()"), false);
  assert.equal(studentHelpersSrc.includes("Math.random()"), false);

  const teacherHookSrc = readMobileFile(
    "src/screens/admin-users/components/profile-modal/edit-profile/useEditTeacherProfileForm.ts",
  );
  const teacherHelpersSrc = readMobileFile(
    "src/screens/admin-users/components/profile-modal/edit-profile/teacher-profile-helpers.ts",
  );
  assert.equal(teacherHookSrc.includes("submittingRef"), true);
  assert.equal(teacherHelpersSrc.includes("normalizeOptionalHttpUrl"), true);
  assert.equal(teacherHookSrc.includes("extractApiErrorMessage"), true);
  assert.equal(teacherHookSrc.includes("Math.random()"), false);
  assert.equal(teacherHelpersSrc.includes("Math.random()"), false);

  for (const boundedRel of [
    "src/screens/admin-users/components/profile-modal/edit-profile/PersonalContactSection.tsx",
    "src/screens/admin-users/components/profile-modal/edit-profile/StudentAcademicSection.tsx",
    "src/screens/admin-users/components/profile-modal/edit-profile/TeacherOfficeSection.tsx",
    "src/screens/admin-users/components/profile-modal/edit-profile/TeacherQualificationsSection.tsx",
  ]) {
    const src = readMobileFile(boundedRel);
    assert.equal(src.includes("maxLength="), true, `${boundedRel} missing maxLength`);
  }
});

test("teacher-profile-helpers parses slots, expertise, qualifications, and validates payloads", () => {
  const helpers = loadTeacherProfileHelpers();

  const slots = helpers.parseConsultationSlots([
    { days: "Sunday", time: "10:00 AM – 11:30 AM" },
    { id: "s2", day: "Monday", startTime: "02:00 PM", endTime: "03:00 PM" },
  ]);
  assert.equal(slots.length, 2);
  assert.deepEqual(slots[0], {
    id: "slot_0",
    day: "Sunday",
    startTime: "10:00 AM",
    endTime: "11:30 AM",
  });
  assert.equal(slots[1].id, "s2");

  assert.deepEqual(helpers.parseExpertiseFields('["AI", "Systems"]'), ["AI", "Systems"]);
  assert.deepEqual(helpers.parseExpertiseFields("ML, Cloud"), ["ML", "Cloud"]);

  const quals = helpers.parseAcademicQualifications([
    { degree: "B.Sc.", field: "CSE", institute: "BUET" },
    { degree: "Ph.D.", field: "Computer Science", institution: "MIT" },
  ]);
  assert.equal(quals[0].degree, "Ph.D.");
  assert.equal(quals[1].degree, "B.Sc.");
  assert.equal(quals[1].institution, "BUET");

  const badPhone = helpers.validateAndBuildTeacherPayload({
    name: "Dr. Alice",
    phoneNumber: "+88012",
    bloodGroup: "O+",
    designation: "Professor",
    administrativeRole: null,
    faculty: "FACULTY OF ENGINEERING & TECHNOLOGY",
    department: "CSE",
    officeRoom: "1803",
    dayOff: "Friday",
    consultationSlots: [],
    advisoryBatch: "30",
    expertiseFields: [],
    qualifications: [],
    linkedInUrl: "",
    personalWebsiteUrl: "",
  });
  assert.equal(badPhone.payload, undefined);
  assert.equal(badPhone.errorTitle, "Invalid Phone Number");

  const badBatch = helpers.validateAndBuildTeacherPayload({
    name: "Dr. Alice",
    phoneNumber: "+880",
    bloodGroup: "O+",
    designation: "Professor",
    administrativeRole: null,
    faculty: "FACULTY OF ENGINEERING & TECHNOLOGY",
    department: "CSE",
    officeRoom: "",
    dayOff: "",
    consultationSlots: [],
    advisoryBatch: "0",
    expertiseFields: [],
    qualifications: [],
    linkedInUrl: "",
    personalWebsiteUrl: "",
  });
  assert.equal(badBatch.payload, undefined);
  assert.equal(badBatch.errorTitle, "Invalid Advisory Batch");

  const valid = helpers.validateAndBuildTeacherPayload({
    name: "dr. alice smith",
    phoneNumber: "+8801712345678",
    bloodGroup: "O+",
    designation: "Professor",
    administrativeRole: "Head of Department",
    faculty: "FACULTY OF ENGINEERING & TECHNOLOGY",
    department: "CSE",
    officeRoom: "1803",
    dayOff: "Friday",
    consultationSlots: slots,
    advisoryBatch: "30",
    expertiseFields: ["AI"],
    qualifications: quals,
    linkedInUrl: "https://linkedin.com/in/alice",
    personalWebsiteUrl: "",
  });
  assert.ok(valid.payload);
  assert.equal(valid.payload.name, "Dr. Alice Smith");
  assert.equal(valid.payload.bloodGroup, "O_POSITIVE");
  assert.equal(valid.payload.advisoryBatch, 30);
  assert.equal(valid.payload.personalWebsiteUrl, null);
  assert.equal(valid.payload.consultationSlots.length, 2);
});
