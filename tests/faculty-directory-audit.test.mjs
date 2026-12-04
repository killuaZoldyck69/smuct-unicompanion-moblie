import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import * as programsModule from "../src/data/programs.ts";

const ROOT = process.cwd();

function readMobileFile(relPath) {
  return fs.readFileSync(path.resolve(ROOT, relPath), "utf8");
}

function loadDirectoryLogic() {
  const src = readMobileFile("src/features/directory/directory-logic.ts");
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  });
  const mod = { exports: {} };
  const customRequire = (id) => {
    if (id === "@/data/programs") return programsModule;
    throw new Error(`Unexpected import in directory-logic: ${id}`);
  };
  new Function("exports", "module", "require", outputText)(
    mod.exports,
    mod,
    customRequire,
  );
  return mod.exports;
}

test("directory-logic normalizes, caps, toggles multi-department selection, resolves faculty fallback, and blocks private/loopback URLs (S3, S4, Q2)", () => {
  const logic = loadDirectoryLogic();

  assert.deepEqual(
    logic.normalizeSelectedDepartments(["cse", "BBA", "CSE", "all", ""]),
    ["Business Administration", "Computer Science and Engineering"],
  );

  // S4: Cap normalized departments at MAX_DIRECTORY_DEPARTMENTS
  const overCapped = Array.from(
    { length: logic.MAX_DIRECTORY_DEPARTMENTS + 5 },
    (_, i) => `Custom Dept ${String(i).padStart(2, "0")}`,
  );
  assert.equal(
    logic.normalizeSelectedDepartments(overCapped).length,
    logic.MAX_DIRECTORY_DEPARTMENTS,
  );

  // Q2: Canonical selection matching
  assert.equal(
    logic.isDepartmentSelected(["Computer Science and Engineering"], "CSE"),
    true,
  );
  assert.equal(
    logic.isDepartmentSelected(["Computer Science and Engineering"], "BBA"),
    false,
  );

  const afterAdd = logic.toggleDepartmentSelection(["CSE"], "BBA");
  assert.deepEqual(afterAdd, [
    "Business Administration",
    "Computer Science and Engineering",
  ]);

  const afterRemove = logic.toggleDepartmentSelection(
    afterAdd,
    "Computer Science and Engineering",
  );
  assert.deepEqual(afterRemove, ["Business Administration"]);

  assert.equal(
    logic.resolveDirectoryFacultyLabel(null, "CSE"),
    "Engineering & Technology",
  );
  assert.equal(
    logic.resolveDirectoryFacultyLabel(undefined, "Unknown Dept"),
    "Not specified",
  );
  assert.equal(
    logic.resolveDirectoryFacultyLabel("  Design & Technology  ", "CSE"),
    "Design & Technology",
  );

  // S3: Reject unsafe schemes, credentials, loopback/private IPv4, and IPv6 literals
  for (const unsafeUrl of [
    "javascript:alert(1)",
    "file:///etc/passwd",
    "data:text/html,<script>",
    "https://user:pass@example.com",
    "http://localhost:3000",
    "http://127.0.0.1:8080/admin",
    "http://10.0.0.5/internal",
    "http://172.16.0.10",
    "http://192.168.1.1",
    "http://169.254.169.254/latest/meta-data",
    "http://100.64.0.1",
    "http://0.0.0.0",
    "http://[::1]:3000",
  ]) {
    assert.equal(
      logic.isSafeExternalHttpUrl(unsafeUrl),
      null,
      `Expected ${unsafeUrl} to be rejected`,
    );
  }

  assert.equal(
    logic.isSafeExternalHttpUrl("linkedin.com/in/faculty"),
    "https://linkedin.com/in/faculty",
  );
  assert.equal(
    logic.isSafeExternalHttpUrl("https://smuct.ac.bd/profile"),
    "https://smuct.ac.bd/profile",
  );
});

test("Dead directory components and legacy schedule/directory hooks are removed (F9, Q3)", () => {
  for (const deletedRelPath of [
    "src/screens/directory/FacultyDirectoryModal.tsx",
    "src/screens/directory/components/DepartmentFilterChips.tsx",
    "src/screens/directory/components/TeacherDirectoryHeader.tsx",
    "src/screens/directory/components/TeacherSearchBar.tsx",
  ]) {
    assert.equal(
      fs.existsSync(path.resolve(ROOT, deletedRelPath)),
      false,
      `Expected dead file ${deletedRelPath} to be deleted`,
    );
  }

  const scheduleHookSrc = readMobileFile("src/features/schedule/useSchedule.ts");
  assert.equal(scheduleHookSrc.includes("useTeachersDirectory"), false);
  assert.equal(scheduleHookSrc.includes("getTeachersDirectoryAPI"), false);

  const scheduleServiceSrc = readMobileFile("src/services/schedule-service.ts");
  assert.equal(scheduleServiceSrc.includes("directory-service"), false);

  const dirServiceSrc = readMobileFile("src/services/directory-service.ts");
  assert.equal(dirServiceSrc.includes("getDirectoryTeachersAPI"), false);
  assert.equal(dirServiceSrc.includes("getTeachersDirectoryAPI"), false);
});

test("Directory UI enforces bloodGroup badge, staged Reset/Apply Filters, expo-image fallbacks, offline/error/keyboard resilience, modal a11y, and zero raw hex / any casts (S4, U1-U3, Q2-Q3)", () => {
  const viewSrc = readMobileFile("src/screens/directory/FacultyDirectoryView.tsx");
  assert.equal(viewSrc.includes("useNetworkStatus"), true);
  assert.equal(viewSrc.includes("isFetchNextPageError"), true);
  assert.equal(viewSrc.includes("seenIds"), true);
  assert.equal(viewSrc.includes("closeTimerRef"), true);
  assert.equal(viewSrc.includes('keyboardShouldPersistTaps="handled"'), true);
  assert.equal(viewSrc.includes('keyboardDismissMode="on-drag"'), true);
  assert.equal(viewSrc.includes("handleClearDepartments"), true);

  const filterModalSrc = readMobileFile(
    "src/screens/directory/components/DirectoryFilterModal.tsx",
  );
  assert.equal(filterModalSrc.includes("draftDepartments"), true);
  assert.equal(filterModalSrc.includes("isDepartmentSelected"), true);
  assert.equal(filterModalSrc.includes("handleResetDraft"), true);
  assert.equal(filterModalSrc.includes("Apply Filters"), true);
  assert.equal(filterModalSrc.includes("useModalStatusBar"), true);
  assert.equal(filterModalSrc.includes("accessibilityViewIsModal={true}"), true);
  assert.equal(filterModalSrc.includes('<ExpoStatusBar style="light" />'), true);

  const headerSrc = readMobileFile(
    "src/screens/directory/components/DirectoryHeader.tsx",
  );
  assert.equal(headerSrc.includes("maxFontSizeMultiplier={1.1}"), true);

  const detailModalSrc = readMobileFile(
    "src/screens/directory/components/TeacherDetailModal.tsx",
  );
  assert.equal(detailModalSrc.includes("if (!teacher) return null;"), true);
  assert.equal(detailModalSrc.includes("if (!visible || !teacher) return null;"), false);
  assert.equal(detailModalSrc.includes("bloodGroup={teacher.bloodGroup}"), true);
  assert.equal(detailModalSrc.includes("useModalStatusBar"), true);
  assert.equal(detailModalSrc.includes("accessibilityViewIsModal={true}"), true);
  assert.equal(
    detailModalSrc.includes("<Toast config={toastConfig} topOffset={insets.top + 12} />"),
    true,
  );
  assert.equal(detailModalSrc.includes("<ExpoStatusBar"), true);

  const heroCardSrc = readMobileFile(
    "src/components/teacher-profile/TeacherProfileHeroCard.tsx",
  );
  assert.equal(heroCardSrc.includes('from "expo-image"'), true);
  assert.equal(heroCardSrc.includes('cachePolicy="memory-disk"'), true);
  assert.equal(heroCardSrc.includes("setHasImageError(true)"), true);
  assert.equal(heroCardSrc.includes("formatBloodGroup"), true);
  assert.equal(heroCardSrc.includes("image!"), false);

  const teacherCardSrc = readMobileFile(
    "src/screens/directory/components/TeacherCard.tsx",
  );
  assert.equal(teacherCardSrc.includes('from "expo-image"'), true);
  assert.equal(teacherCardSrc.includes('cachePolicy="memory-disk"'), true);
  assert.equal(teacherCardSrc.includes("setHasImageError(true)"), true);
  assert.equal(teacherCardSrc.includes("teacher.image!"), false);

  const academicCardSrc = readMobileFile(
    "src/components/teacher-profile/TeacherAcademicCard.tsx",
  );
  assert.equal(
    academicCardSrc.includes("Science & Information Technology"),
    false,
  );
  assert.equal(academicCardSrc.includes("resolveDirectoryFacultyLabel"), true);

  const officeCardSrc = readMobileFile(
    "src/components/teacher-profile/TeacherOfficeAvailabilityCard.tsx",
  );
  assert.equal(officeCardSrc.includes("if (!cleanNumber)"), true);
  assert.equal(officeCardSrc.includes("try {"), true);

  const scopedFiles = [
    "src/features/directory/directory-logic.ts",
    "src/features/directory/useDirectory.ts",
    "src/services/directory-service.ts",
    "src/screens/directory/constants.ts",
    "src/screens/directory/index.ts",
    "src/screens/directory/FacultyDirectoryView.tsx",
    "src/screens/directory/components/ActiveFiltersBar.tsx",
    "src/screens/directory/components/AmbientBackground.tsx",
    "src/screens/directory/components/DirectoryFilterModal.tsx",
    "src/screens/directory/components/DirectoryHeader.tsx",
    "src/screens/directory/components/TeacherCard.tsx",
    "src/screens/directory/components/TeacherDetailModal.tsx",
    "src/screens/directory/components/TeacherDirectoryEmptyState.tsx",
    "src/screens/directory/components/TeacherDirectorySkeleton.tsx",
    "src/components/teacher-profile/TeacherAcademicCard.tsx",
    "src/components/teacher-profile/TeacherOfficeAvailabilityCard.tsx",
    "src/components/teacher-profile/TeacherProfessionalProfileCard.tsx",
    "src/components/teacher-profile/TeacherProfileHeroCard.tsx",
  ];

  for (const relPath of scopedFiles) {
    const src = readMobileFile(relPath);
    assert.equal(src.includes(": any"), false, `${relPath} must not use : any`);
    assert.equal(src.includes("as any"), false, `${relPath} must not use as any`);
    assert.equal(
      /#[0-9A-Fa-f]{3,8}\b/.test(src),
      false,
      `${relPath} must use @/theme/colors tokens instead of raw hex literals`,
    );
  }
});

test("SHARED_CONTRACT.md §25 and CURRENT_TASK.md remain byte-identical across API and mobile repos", () => {
  const apiContract = path.resolve(
    ROOT,
    "..",
    "sumct-unicompanion-api",
    ".agent",
    "SHARED_CONTRACT.md",
  );
  const mobileContract = path.resolve(ROOT, ".agent", "SHARED_CONTRACT.md");
  const apiTask = path.resolve(
    ROOT,
    "..",
    "sumct-unicompanion-api",
    ".agent",
    "CURRENT_TASK.md",
  );
  const mobileTask = path.resolve(ROOT, ".agent", "CURRENT_TASK.md");

  const sha = (filePath) =>
    crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");

  assert.equal(sha(apiContract), sha(mobileContract));
  assert.equal(sha(apiTask), sha(mobileTask));
  assert.equal(
    fs.readFileSync(mobileContract, "utf8").includes("## §25. Faculty Directory Contract"),
    true,
  );
});
