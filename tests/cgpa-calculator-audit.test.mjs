import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  calculateCGPA,
  CGPA_DRAFT_VERSION,
  createInitialCourses,
  extractCoursesFromHubMemberships,
  formatCreditValue,
  hasUserEnteredCourseData,
  parseCgpaDraft,
  parsePreviousAcademicInput,
  parseValidCredit,
  sanitizeDecimalInput,
  serializeCgpaDraft,
  stepCourseCredit,
} from "../src/screens/cgpa-calculator/utils.ts";

function collectFilesRecursively(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFilesRecursively(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

test("CGPA math follows UGC 4.00 scale, includes F grades in denominator, and excludes ungraded courses", () => {
  const result = calculateCGPA([
    { id: "1", code: "CSE101", title: "Intro", credit: "3", grade: "A+" },
    { id: "2", code: "CSE102", title: "Lab", credit: "0.75", grade: "A" },
    { id: "3", code: "CSE103", title: "Failed", credit: "3", grade: "F" },
    { id: "4", code: "CSE104", title: "Pending", credit: "3", grade: "" },
  ]);

  // (3*4.0 + 0.75*3.75 + 3*0.0) / 6.75 = 14.8125 / 6.75 = 2.1944...
  assert.equal(result.totalCredits, 9.75);
  assert.equal(result.gradedCredits, 6.75);
  assert.equal(result.semesterGPA, "2.19");
  assert.equal(result.calculatedCGPA, "2.19");
  assert.equal(result.isCumulative, false);
  assert.equal(result.failedCoursesCount, 1);
  assert.equal(result.standingInfo.text, "Satisfactory");
  assert.equal(result.standingInfo.tone, "amber");
});

test("CGPA standing aligns probation threshold to < 2.00 and handles invalid/Infinity credits safely", () => {
  const probation = calculateCGPA([
    { id: "1", code: "CSE101", title: "C1", credit: "3", grade: "F" },
    { id: "2", code: "CSE102", title: "C2", credit: "3", grade: "D" },
  ]);
  assert.equal(probation.calculatedCGPA, "1.00");
  assert.equal(probation.standingInfo.text, "Academic Probation Risk");
  assert.equal(probation.standingInfo.tone, "red");
  assert.equal(probation.failedCoursesCount, 1);

  const safeInvalid = calculateCGPA([
    { id: "1", code: "BAD", title: "Inf", credit: "Infinity", grade: "A+" },
    { id: "2", code: "NEG", title: "Neg", credit: "-3", grade: "A+" },
  ]);
  assert.equal(safeInvalid.totalCredits, 0);
  assert.equal(safeInvalid.gradedCredits, 0);
  assert.equal(safeInvalid.calculatedCGPA, "0.00");
  assert.equal(safeInvalid.standingInfo.tone, "neutral");
});

test("Lab credit formatting and 0.25 stepper preserve 0.75 / 1.5 precision and respect [0.5, 8] bounds", () => {
  assert.equal(parseValidCredit("0.75"), 0.75);
  assert.equal(parseValidCredit("20"), 20);
  assert.equal(parseValidCredit("21"), null);
  assert.equal(parseValidCredit("3abc"), null);
  assert.equal(parseValidCredit("1e9"), null);
  assert.equal(parseValidCredit("Infinity"), null);
  assert.equal(parseValidCredit(0), null);
  assert.equal(formatCreditValue("0.75"), "0.75");
  assert.equal(formatCreditValue("1.50"), "1.5");
  assert.equal(formatCreditValue("3.00"), "3");

  assert.equal(stepCourseCredit("0.75", "decrement"), "0.5");
  assert.equal(stepCourseCredit("0.5", "decrement"), "0.5");
  assert.equal(stepCourseCredit("0.75", "increment"), "1");
  assert.equal(stepCourseCredit("7.75", "increment"), "8");
  assert.equal(stepCourseCredit("8", "increment"), "8");
  assert.equal(stepCourseCredit("10", "decrement"), "9.75");
  assert.equal(stepCourseCredit("10", "increment"), "10");
  assert.equal(stepCourseCredit("0.25", "increment"), "0.5");
  assert.equal(sanitizeDecimalInput("3..759", 2), "3.75");
});

test("Cumulative CGPA mode computes combined CGPA + SGPA and validates prior academic inputs", () => {
  const invalidPartial = parsePreviousAcademicInput({
    previousCgpa: "3.50",
    previousCredits: "",
  });
  assert.ok(invalidPartial && "error" in invalidPartial);

  const invalidRange = parsePreviousAcademicInput({
    previousCgpa: "4.50",
    previousCredits: "60",
  });
  assert.ok(invalidRange && "error" in invalidRange);

  const cumulative = calculateCGPA(
    [{ id: "1", code: "CSE301", title: "Algo", credit: "3", grade: "A+" }],
    { previousCgpa: "3.50", previousCredits: "60" },
  );
  // (60 * 3.5 + 3 * 4.0) / 63 = 222 / 63 = 3.5238 -> 3.52
  assert.equal(cumulative.isCumulative, true);
  assert.equal(cumulative.semesterGPA, "4.00");
  assert.equal(cumulative.calculatedCGPA, "3.52");
  assert.equal(cumulative.cumulativeCredits, 63);
  assert.equal(cumulative.previousInputError, null);
  assert.equal(cumulative.standingInfo.text, "Very Good Standing");
});

test("extractCoursesFromHubMemberships filters archived hubs, deduplicates, preserves grades, and avoids fake courses", () => {
  const existing = [
    { id: "c1", code: " cse-301 ", title: "Old", credit: "3", grade: "A" },
  ];
  const memberships = [
    {
      hub: {
        id: "h1",
        courseCode: "CSE-301",
        courseName: "Algorithms",
        credit: 3,
        isArchived: false,
      },
    },
    {
      hub: {
        id: "h1",
        courseCode: "CSE-301",
        courseName: "Algorithms Duplicate",
        credit: 3,
        isArchived: false,
      },
    },
    {
      hub: {
        id: "h2",
        courseCode: "CSE-302",
        courseName: "Algorithms Lab",
        credit: 0.75,
        isArchived: false,
      },
    },
    {
      hub: {
        id: "h3",
        courseCode: "OLD-101",
        courseName: "Archived",
        credit: 3,
        isArchived: true,
      },
    },
  ];

  const extracted = extractCoursesFromHubMemberships(
    memberships,
    existing,
    (hubId) => `id-${hubId}`,
  );
  assert.equal(extracted.length, 2);
  assert.deepEqual(extracted[0], {
    id: "id-h1",
    code: "CSE-301",
    title: "Algorithms",
    credit: "3",
    grade: "A",
  });
  assert.deepEqual(extracted[1], {
    id: "id-h2",
    code: "CSE-302",
    title: "Algorithms Lab",
    credit: "0.75",
    grade: "",
  });

  assert.deepEqual(extractCoursesFromHubMemberships([], existing), []);
  assert.equal(hasUserEnteredCourseData([]), false);
  assert.equal(hasUserEnteredCourseData(createInitialCourses()), false);
  assert.equal(hasUserEnteredCourseData(extracted), true);
});

test("CGPA draft serialization round-trips valid state and rejects corrupt payloads", () => {
  const payload = {
    version: CGPA_DRAFT_VERSION,
    courses: [
      { id: "c1", code: "CSE401", title: "AI", credit: "3", grade: "A+" },
    ],
    includePrevious: true,
    previousInput: { previousCgpa: "3.60", previousCredits: "90" },
  };
  const roundTripped = parseCgpaDraft(serializeCgpaDraft(payload));
  assert.deepEqual(roundTripped, payload);
  assert.equal(parseCgpaDraft("{bad-json"), null);
  assert.equal(parseCgpaDraft(JSON.stringify({ version: 999 })), null);
});

test("CGPA Calculator mobile source guards enforce zero raw color literals, role guard, offline awareness, and no CSE demo fallback", () => {
  const cgpaDir = path.resolve(process.cwd(), "src/screens/cgpa-calculator");
  const files = collectFilesRecursively(cgpaDir);
  assert.ok(files.length >= 8);

  const hexOrRgbaRegex = /#[0-9a-fA-F]{3,8}\b|rgba?\(/;
  for (const filePath of files) {
    const content = fs.readFileSync(filePath, "utf8");
    assert.equal(
      hexOrRgbaRegex.test(content),
      false,
      `Found raw hex/rgba literal in ${path.relative(process.cwd(), filePath)}`,
    );
    assert.equal(
      content.includes("@expo/vector-icons") && content.includes("Ionicons"),
      false,
      `Found mixed Ionicons usage in ${path.relative(process.cwd(), filePath)}`,
    );
  }

  const indexSrc = fs.readFileSync(path.join(cgpaDir, "index.tsx"), "utf8");
  const hookSrc = fs.readFileSync(
    path.join(cgpaDir, "hooks/use-cgpa-calculator.ts"),
    "utf8",
  );
  assert.equal(indexSrc.includes("CSE2011"), false);
  assert.equal(indexSrc.includes("JavaFX"), false);
  assert.equal(indexSrc.includes("BackHandler"), false);
  assert.match(indexSrc, /<Redirect href="\/\(tabs\)" \/>/);
  assert.match(hookSrc, /useMyHubsCgpa\(false\)/);
  assert.match(hookSrc, /resetLocalStateToDefault/);
  assert.match(hookSrc, /autoFillInFlightRef/);
  assert.match(hookSrc, /coursesRef/);
  assert.match(hookSrc, /isMountedRef/);
  assert.match(hookSrc, /!hasUserEnteredCourseData\(courses,\s*previousInput\)/);
  assert.match(indexSrc, /<FlatList/);
  assert.match(indexSrc, /isHydratingDraft/);
  assert.match(indexSrc, /header:\s*\{[\s\S]*maxWidth:\s*680/);
  assert.match(indexSrc, /headerIconButton:\s*\{[\s\S]*borderRadius:\s*22/);
  assert.equal(/headerIconButton:\s*\{[\s\S]*?CGPA_THEME\.shadow[\s\S]*?\}/.test(indexSrc), false);
  assert.match(indexSrc, /accessibilityState=\{\{\s*disabled:\s*isAtCourseLimit\s*\}\}/);
  assert.match(hookSrc, /useNetworkStatus\(\)/);
  assert.match(indexSrc, /from "expo-image"/);
  assert.match(indexSrc, /from "expo-status-bar"/);
  assert.match(indexSrc, /ModalKeyboardAvoidingView/);
  assert.match(hookSrc, /result\.isError/);

  const heroSrc = fs.readFileSync(
    path.join(cgpaDir, "components/cgpa-hero-card.tsx"),
    "utf8",
  );
  assert.match(heroSrc, /useWindowDimensions/);
  assert.match(heroSrc, /standingRow/);

  const pickerSrc = fs.readFileSync(
    path.join(cgpaDir, "components/grade-picker-modal.tsx"),
    "utf8",
  );
  assert.match(pickerSrc, /selectedGrade/);
  assert.match(pickerSrc, /Clear Grade/);
  assert.match(pickerSrc, /navigationBarTranslucent=\{true\}/);

  const scaleSrc = fs.readFileSync(
    path.join(cgpaDir, "components/grade-scale-modal.tsx"),
    "utf8",
  );
  assert.match(scaleSrc, /navigationBarTranslucent=\{true\}/);
  assert.match(scaleSrc, /accessibilityLabel=\{`Grade \$\{g\.grade\}/);

  const storageSrc = fs.readFileSync(
    path.join(cgpaDir, "draft-storage.ts"),
    "utf8",
  );
  assert.match(storageSrc, /Paths\.document/);
  assert.match(storageSrc, /normalizeUserKey/);
  assert.match(storageSrc, /clearAllWebCgpaDrafts/);

  const useHubsSrc = fs.readFileSync(
    path.resolve(process.cwd(), "src/features/hubs/useHubs.ts"),
    "utf8",
  );
  assert.match(useHubsSrc, /useMyHubsCgpa[\s\S]*staleTime:\s*5 \* 60 \* 1000[\s\S]*retry:\s*false/);

  const sessionStorageSrc = fs.readFileSync(
    path.resolve(process.cwd(), "src/services/session-storage.ts"),
    "utf8",
  );
  assert.match(sessionStorageSrc, /clearAllWebCgpaDrafts\(\)/);
});
