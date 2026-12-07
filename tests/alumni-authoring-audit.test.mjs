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

function loadAuthoringLogic() {
  const alumniLogic = loadTsModule("src/features/alumni/alumni-logic.ts");
  return loadTsModule("src/features/alumni/alumni-authoring-logic.ts", (id) => {
    if (id === "./alumni-logic") return alumniLogic;
    throw new Error(`Unexpected import in alumni-authoring-logic: ${id}`);
  });
}

function createDraft(overrides = {}) {
  return {
    name: "Tanvir Hasan",
    studentId: "210101050",
    department: "Computer Science & Engineering",
    degree: "B.Sc. in Computer Science & Engineering",
    batch: "16",
    graduationYear: "2021",
    currentCompany: "Brain Station 23",
    currentPosition: "Senior Software Engineer",
    skills: "TypeScript, React Native, typescript",
    email: "Tanvir@Example.COM",
    phone: "01712345678",
    linkedInUrl: "linkedin.com/in/tanvir",
    personalWebsiteUrl: "https://tanvir.dev",
    image: "https://res.cloudinary.com/demo/avatar.jpg",
    ...overrides,
  };
}

test("alumni-authoring-logic enforces field limits, phone/URL normalization, edit null-clearing, and create omission", () => {
  const authLogic = loadAuthoringLogic();

  // Valid create normalizes fields, deduplicates skills case-insensitively, normalizes BD phone & URLs
  const createRes = authLogic.validateAndBuildAlumniFormPayload(
    createDraft({ batch: "Fall 2020", skills: "TypeScript; React Native; typescript" }),
    false,
  );
  assert.deepEqual(createRes.errors, {});
  assert.equal(createRes.payload.batch, "Fall 2020");
  assert.equal(createRes.payload.email, "tanvir@example.com");
  assert.equal(createRes.payload.phone, "+8801712345678");
  assert.equal(createRes.payload.linkedInUrl, "https://linkedin.com/in/tanvir");
  assert.deepEqual(createRes.payload.skills, ["TypeScript", "React Native"]);
  for (const legacyKey of [
    "graduationBatch",
    "passingYear",
    "currentRole",
    "designation",
    "linkedinUrl",
    "imageUrl",
  ]) {
    assert.equal(legacyKey in createRes.payload, false);
  }

  // Create mode with blank optional fields emits undefined (not null), whereas Edit mode emits null
  const blankDraft = createDraft({
    studentId: "",
    degree: "",
    currentCompany: "",
    currentPosition: "",
    skills: "",
    email: "",
    phone: "",
    linkedInUrl: "",
    personalWebsiteUrl: "",
    image: "",
  });
  const createBlankRes = authLogic.validateAndBuildAlumniFormPayload(blankDraft, false);
  assert.deepEqual(createBlankRes.errors, {});
  assert.equal(createBlankRes.payload.studentId, undefined);
  assert.equal(createBlankRes.payload.email, undefined);
  assert.equal(createBlankRes.payload.phone, undefined);
  assert.equal(createBlankRes.payload.linkedInUrl, undefined);
  assert.equal(createBlankRes.payload.image, undefined);

  const editClearRes = authLogic.validateAndBuildAlumniFormPayload(blankDraft, true);
  assert.deepEqual(editClearRes.errors, {});
  assert.equal(editClearRes.payload.studentId, null);
  assert.equal(editClearRes.payload.degree, null);
  assert.equal(editClearRes.payload.currentCompany, null);
  assert.equal(editClearRes.payload.currentPosition, null);
  assert.equal(editClearRes.payload.email, null);
  assert.equal(editClearRes.payload.phone, null);
  assert.equal(editClearRes.payload.linkedInUrl, null);
  assert.equal(editClearRes.payload.personalWebsiteUrl, null);
  assert.equal(editClearRes.payload.image, null);
  assert.deepEqual(editClearRes.payload.skills, []);

  // Phone normalization coverage: 8801..., spaced BD, international E.164, >25 char error
  assert.equal(authLogic.normalizeAlumniPhone("8801712345678").normalized, "+8801712345678");
  assert.equal(authLogic.normalizeAlumniPhone("+880 1712-345678").normalized, "+8801712345678");
  assert.equal(authLogic.normalizeAlumniPhone("+1 (415) 555-2671").normalized, "+14155552671");
  assert.equal(authLogic.normalizeAlumniPhone("+880 1712 3456 7890 123456").valid, false);

  // Graduation year inclusive boundaries: 1990 & 2035 pass; "", 1989, 2036 fail
  assert.equal(authLogic.validateAndBuildAlumniFormPayload(createDraft({ graduationYear: "1990" }), false).errors.graduationYear, undefined);
  assert.equal(authLogic.validateAndBuildAlumniFormPayload(createDraft({ graduationYear: "2035" }), false).errors.graduationYear, undefined);
  assert.ok(authLogic.validateAndBuildAlumniFormPayload(createDraft({ graduationYear: "1989" }), false).errors.graduationYear);
  assert.ok(authLogic.validateAndBuildAlumniFormPayload(createDraft({ graduationYear: "2036" }), false).errors.graduationYear);
  assert.ok(authLogic.validateAndBuildAlumniFormPayload(createDraft({ graduationYear: "" }), false).errors.graduationYear);

  // Post-normalization URL length boundary checks & http profile vs https image
  const longPath = "a".repeat(280);
  const schemeLessOverLimit = `example.com/${longPath}`; // 292 chars before "https://" -> 300 chars OK; +1 becomes 301
  assert.equal(
    authLogic.normalizeAlumniProfileUrl(`http://example.com/profile`, "Website").valid,
    true,
  );
  assert.equal(
    authLogic.normalizeAlumniProfileUrl(schemeLessOverLimit, "Website").valid,
    true,
  );
  assert.equal(
    authLogic.normalizeAlumniProfileUrl(`${schemeLessOverLimit}x`, "Website").valid,
    false,
  );
  assert.equal(
    authLogic.normalizeAlumniImageUrl(`https://res.cloudinary.com/${"x".repeat(472)}`).valid,
    true,
  );
  assert.equal(
    authLogic.normalizeAlumniImageUrl(`https://res.cloudinary.com/${"x".repeat(480)}`).valid,
    false,
  );

  // Validation error enforcement (including email format/length & skill length bounds)
  const tooManySkills = Array.from({ length: 31 }, (_, idx) => `Skill${idx}`).join(", ");
  const invalidRes = authLogic.validateAndBuildAlumniFormPayload(
    createDraft({
      name: "A",
      studentId: "123",
      batch: "",
      graduationYear: "20a1",
      email: "not-an-email",
      phone: "12345",
      linkedInUrl: "http://127.0.0.1/profile",
      personalWebsiteUrl: "mailto:admin@example.com",
      image: "http://example.com/non-https.jpg",
      skills: tooManySkills,
    }),
    false,
  );
  assert.equal(invalidRes.payload, null);
  assert.ok(invalidRes.errors.name);
  assert.ok(invalidRes.errors.studentId);
  assert.ok(invalidRes.errors.batch);
  assert.ok(invalidRes.errors.graduationYear);
  assert.ok(invalidRes.errors.email);
  assert.ok(invalidRes.errors.phone);
  assert.ok(invalidRes.errors.linkedInUrl);
  assert.ok(invalidRes.errors.personalWebsiteUrl);
  assert.ok(invalidRes.errors.image);
  assert.ok(invalidRes.errors.skills);
  assert.equal(authLogic.parseAndValidateAlumniSkills("S".repeat(61)).valid, false);
  assert.equal(authLogic.parseAndValidateAlumniSkills("a,".repeat(1505)).valid, false);
});

test("parseRfc4180CsvDetailed & parseAlumniCsv handle BOM, leading-space quotes, unclosed quotes, aliases, duplicate-set non-poisoning, UTF-8 byte cap & row limits", () => {
  const authLogic = loadAuthoringLogic();

  // File extension & MIME allowlist
  assert.equal(authLogic.isAllowedCsvFile("alumni.csv", "application/octet-stream"), true);
  assert.equal(authLogic.isAllowedCsvFile("export", "text/csv"), true);
  assert.equal(authLogic.isAllowedCsvFile("photo.png", "image/png"), false);

  // Sample CSV validates 3 rows cleanly
  const sampleRes = authLogic.parseAlumniCsv(authLogic.SAMPLE_ALUMNI_CSV);
  assert.equal(sampleRes.headerError, null);
  assert.equal(sampleRes.validCount, 3);
  assert.equal(sampleRes.errorCount, 0);
  assert.equal(sampleRes.exceedsBulkLimit, false);

  // Empty & header-only CSV handling
  assert.equal(authLogic.parseAlumniCsv("   ").rows.length, 0);
  assert.match(
    authLogic.parseAlumniCsv("name,department,batch,graduationYear").headerError,
    /header row and at least one/,
  );

  // UTF-8 BOM + CRLF + leading space before quotes + escaped quotes + multi-line cell + header aliases + distinct studentIds
  const complexCsv =
    "\uFEFFid,fullName,dept,graduationBatch,passingYear,designation,mobile,linkedin,portfolio,imageUrl,skills\r\n" +
    `210101001, "Hasan, ""Tanvir""", CSE, 16, 2021, Software Engineer, 01712345678, linkedin.com/in/tanvir, https://tanvir.dev, https://cdn.example.com/a.jpg, "Node.js;\nReact Native"\r\n` +
    `210101002, "Hasan, ""Tanvir""", CSE, 16, 2021, Software Engineer, +8801812345678, , , , "Python"`;
  const complexRes = authLogic.parseAlumniCsv(complexCsv);
  assert.equal(complexRes.headerError, null);
  assert.equal(complexRes.validCount, 2);
  assert.equal(complexRes.rows[0].data.name, 'Hasan, "Tanvir"');
  assert.equal(complexRes.rows[0].data.currentPosition, "Software Engineer");
  assert.deepEqual(complexRes.rows[0].data.skills, ["Node.js", "React Native"]);
  assert.equal(complexRes.rows[1].status, "VALID");

  // Unclosed quotation mark surfaces explicit syntax error
  const unclosedRes = authLogic.parseAlumniCsv(
    `name,department,batch,graduationYear\n"Tanvir,CSE,16,2021`,
  );
  assert.match(unclosedRes.headerError, /unclosed quotation mark/);

  // Invalid row with same studentId/email must NOT poison subsequent valid row; duplicate email & missing-identifier combo caught
  const dupIsolationCsv = [
    "studentId,name,department,batch,graduationYear,email",
    "210101099,Bad Row,CSE,16,1980,bad@example.com",
    "210101099,Fixed Row,CSE,16,2021,bad@example.com",
    "210101088,Dup Email Row,CSE,16,2021,bad@example.com",
    ",NoId Person,CSE,16,2021,",
    ",NoId Person,CSE,16,2021,",
  ].join("\n");
  const dupRes = authLogic.parseAlumniCsv(dupIsolationCsv);
  assert.equal(dupRes.rows[0].status, "ERROR");
  assert.equal(dupRes.rows[1].status, "VALID");
  assert.equal(dupRes.rows[2].status, "DUPLICATE");
  assert.equal(dupRes.rows[3].status, "VALID");
  assert.equal(dupRes.rows[4].status, "DUPLICATE");

  // Missing required header triggers explicit headerError
  const missingHeaderRes = authLogic.parseAlumniCsv(
    `studentId,name,department\n210101001,Tanvir,CSE`,
  );
  assert.match(missingHeaderRes.headerError, /Missing required CSV column/);

  // >500 valid rows flags exceedsBulkLimit, while >2000 rows stops at parse cap
  const bulkHeader = "studentId,name,department,batch,graduationYear";
  const over500 = Array.from({ length: 501 }, (_, i) => `${210100000 + i},Student ${i},CSE,16,2022`);
  const bulkRes = authLogic.parseAlumniCsv([bulkHeader, ...over500].join("\n"));
  assert.equal(bulkRes.validCount, 501);
  assert.equal(bulkRes.exceedsBulkLimit, true);

  const over2000 = Array.from({ length: 2001 }, (_, i) => `${220000000 + i},S${i},CSE,16,2022`);
  const overRowsRes = authLogic.parseAlumniCsv([bulkHeader, ...over2000].join("\n"));
  assert.match(overRowsRes.headerError, /2000-row parsing limit/);

  // UTF-8 byte counter counts 3-byte Bangla characters accurately (700k * 3 bytes > 2 MB even though string.length < 2M)
  assert.equal(authLogic.getUtf8ByteLength("অ"), 3);
  const multiByteOver2Mb = authLogic.parseAlumniCsv("অ".repeat(700_000));
  assert.match(multiByteOver2Mb.headerError, /2 MB limit/);
});

test("Sub-cycle 3 modal architecture, Android edge-to-edge UX, accessibility, tokens, and controller invariants hold", () => {
  const modalFiles = [
    "src/screens/alumni/components/alumni-add-choice-modal.tsx",
    "src/screens/alumni/components/alumni-delete-modal.tsx",
    "src/screens/alumni/components/alumni-form-modal.tsx",
    "src/screens/alumni/components/alumni-form-fields.tsx",
    "src/screens/alumni/components/alumni-form-pickers.tsx",
    "src/screens/alumni/components/alumni-form-modal-styles.ts",
    "src/screens/alumni/components/alumni-csv-modal.tsx",
    "src/screens/alumni/components/alumni-csv-modal-header.tsx",
    "src/screens/alumni/components/alumni-csv-row-card.tsx",
    "src/screens/alumni/components/alumni-csv-modal-styles.ts",
  ];

  for (const relPath of modalFiles) {
    const src = readMobileFile(relPath);
    assert.equal(
      /#[0-9a-fA-F]{3,8}|rgba?\(/.test(src),
      false,
      `Found raw color literal in ${relPath}`,
    );

    const elevMatches = [...src.matchAll(/elevation:\s*(\d+)/g)].map((m) =>
      Number(m[1]),
    );
    for (const elev of elevMatches) {
      assert.ok(elev <= 6, `Elevation ${elev} exceeds cap of 6 in ${relPath}`);
    }
  }

  for (const darkScrimPath of [
    "src/screens/alumni/components/alumni-add-choice-modal.tsx",
    "src/screens/alumni/components/alumni-delete-modal.tsx",
    "src/screens/alumni/components/alumni-csv-modal.tsx",
  ]) {
    const src = readMobileFile(darkScrimPath);
    assert.match(
      src,
      /useModalStatusBar\([^)]*"light-content",\s*"dark-content"\)/,
      `${darkScrimPath} should use light-content status bar icons over dark scrim`,
    );
  }

  for (const modalShellPath of [
    "src/screens/alumni/components/alumni-add-choice-modal.tsx",
    "src/screens/alumni/components/alumni-delete-modal.tsx",
    "src/screens/alumni/components/alumni-form-modal.tsx",
    "src/screens/alumni/components/alumni-csv-modal.tsx",
  ]) {
    const src = readMobileFile(modalShellPath);
    assert.ok(src.includes("useModalStatusBar"), `${modalShellPath} missing useModalStatusBar`);
    assert.ok(
      src.includes("useStatusBarSyncedModalVisible"),
      `${modalShellPath} missing useStatusBarSyncedModalVisible`,
    );
    assert.ok(
      src.includes("accessibilityViewIsModal={true}"),
      `${modalShellPath} missing accessibilityViewIsModal`,
    );
    assert.ok(
      src.includes("navigationBarTranslucent={true}"),
      `${modalShellPath} missing navigationBarTranslucent`,
    );
    assert.match(src, /React\.memo\(/, `${modalShellPath} should be wrapped in React.memo`);
    assert.equal(
      /<StatusBar\b/.test(src) ||
        /import\s*\{[^}]*\bStatusBar\b[^}]*\}\s*from\s*"react-native"/.test(src),
      false,
      `${modalShellPath} should not import or render raw StatusBar`,
    );
  }

  for (const toastModalPath of [
    "src/screens/alumni/components/alumni-delete-modal.tsx",
    "src/screens/alumni/components/alumni-form-modal.tsx",
    "src/screens/alumni/components/alumni-csv-modal.tsx",
  ]) {
    const src = readMobileFile(toastModalPath);
    assert.match(
      src,
      /syncedVisible\s*\?\s*[\s\S]*<Toast[\s\S]*config=\{toastConfig\}[\s\S]*topOffset=/,
      `${toastModalPath} must render conditional in-modal <Toast> with safe topOffset`,
    );
  }

  const formSrc = readMobileFile("src/screens/alumni/components/alumni-form-modal.tsx");
  assert.ok(formSrc.split(/\r?\n/).length < 750, "alumni-form-modal.tsx should remain modular (< 750 lines)");
  assert.ok(formSrc.includes("ModalKeyboardAvoidingView"));
  assert.ok(formSrc.includes("useSoftKeyboardOpen"));
  assert.ok(formSrc.includes("importantForAccessibility"));
  assert.ok(formSrc.includes("accessibilityElementsHidden"));
  assert.equal((formSrc.match(/<Modal\b/g) ?? []).length, 1);

  const pickersSrc = readMobileFile("src/screens/alumni/components/alumni-form-pickers.tsx");
  assert.equal(/<Modal\b/.test(pickersSrc), false);
  assert.equal(/\/programs\.ts\b/.test(pickersSrc), false);
  assert.ok(pickersSrc.includes("ModalKeyboardAvoidingView"));
  assert.ok(pickersSrc.includes("useSoftKeyboardOpen"));

  const formStylesSrc = readMobileFile("src/screens/alumni/components/alumni-form-modal-styles.ts");
  assert.match(formStylesSrc, /pickerSheet:[\s\S]*flexShrink:\s*1/);

  const csvSrc = readMobileFile("src/screens/alumni/components/alumni-csv-modal.tsx");
  const csvHeaderSrc = readMobileFile("src/screens/alumni/components/alumni-csv-modal-header.tsx");
  const csvStylesSrc = readMobileFile("src/screens/alumni/components/alumni-csv-modal-styles.ts");
  assert.ok(csvSrc.includes("<FlatList"));
  assert.ok(csvSrc.includes("removeClippedSubviews={false}"));
  assert.ok(csvSrc.includes("ModalKeyboardAvoidingView"));
  assert.ok(csvSrc.includes("useSoftKeyboardOpen"));
  assert.ok(csvSrc.includes("isPickingRef"));
  assert.ok(csvSrc.includes("resp.ok"));
  assert.ok(csvHeaderSrc.includes("nestedScrollEnabled={true}"));
  assert.match(csvStylesSrc, /sheetContainer:[\s\S]*flexShrink:\s*1/);
  assert.equal(/catch\s*\([^)]*:\s*any\b/.test(csvSrc), false);

  const deleteSrc = readMobileFile("src/screens/alumni/components/alumni-delete-modal.tsx");
  assert.ok(deleteSrc.includes("formatAlumniBatchDisplay"));
  assert.equal(deleteSrc.includes("designation"), false);
  assert.equal(deleteSrc.includes("BENTO.slateLight"), false);

  const controllerSrc = readMobileFile("src/screens/alumni/hooks/use-alumni-controller.ts");
  assert.ok(controllerSrc.includes("selectedAlumniRef"));
  assert.ok(controllerSrc.includes("handleSelectCsvFromChoice"));
  assert.ok(controllerSrc.includes("handleSelectManualFromChoice"));
  assert.ok(controllerSrc.includes("handleCloseFormModal"));
  assert.ok(controllerSrc.includes("handleCloseDeleteModal"));
  assert.ok(controllerSrc.includes("handleCloseCsvModal"));
  assert.ok(controllerSrc.includes("postCloseToastTimerRef"));
  assert.equal(controllerSrc.includes("setFormModalState,"), false);
  assert.equal(controllerSrc.includes("setDeleteModalState,"), false);
  assert.equal(controllerSrc.includes("setIsCsvModalVisible,"), false);
});
