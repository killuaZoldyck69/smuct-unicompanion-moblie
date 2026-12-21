import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

function readMobileFile(relPath) {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), "utf8");
}

function collectFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFiles(full));
    } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
      out.push(full);
    }
  }
  return out;
}

test("HubHeader enforces 360dp responsive stacking, hitSlop touch targets, WCAG disabled button, and bounded title", () => {
  const src = readMobileFile("src/screens/hub-detail/components/hub-header.tsx");

  assert.match(src, /useWindowDimensions/);
  assert.match(src, /width < 380/);
  assert.match(src, /bentoRowStacked/);
  assert.match(src, /bentoCardRow/);
  assert.match(src, /bentoCardStacked/);
  assert.match(src, /numberOfLines=\{2\}/);
  assert.match(src, /accessibilityRole="header"/);
  assert.match(src, /hitSlop=\{8\}/);
  assert.match(src, /android_ripple=/);
  assert.match(src, /joinMeetingBtnDisabled/);
  assert.match(src, /colors\.slate200/);
  assert.match(src, /colors\.slate600/);
  assert.match(src, /includeFontPadding:\s*false/);
  assert.match(src, /tabular-nums/);
  assert.match(src, /maxFontSizeMultiplier/);
  assert.equal(/elevation:\s*6/.test(src), false);
});

test("Pastel contrast and compact width safety hold across CourseCard, SubmissionsAnalyticsCard, ClassworkCard, and ReviewMetricsCard", () => {
  const courseCard = readMobileFile("src/screens/hubs/components/course-card.tsx");
  assert.match(courseCard, /colors\.semantic\.emerald\.darkText/);
  assert.match(courseCard, /colors\.semantic\.sky\.deep/);
  assert.match(courseCard, /android_ripple=/);

  const analytics = readMobileFile(
    "src/screens/hub-detail/components/assessment-details/SubmissionsAnalyticsCard.tsx",
  );
  assert.match(analytics, /flexShrink:\s*1/);
  assert.match(analytics, /colors\.semantic\.rose\.darkText/);
  assert.match(analytics, /colors\.semantic\.emerald\.darkText/);
  assert.match(analytics, /tabular-nums/);
  assert.match(analytics, /android_ripple=/);

  const classworkCard =
    readMobileFile("src/screens/hub-detail/components/classwork/ClassworkCard.tsx") +
    readMobileFile("src/screens/hub-detail/components/classwork/classwork-card.styles.ts");
  assert.match(classworkCard, /borderRadius:\s*18/);
  assert.match(classworkCard, /colors\.semantic\.emerald\.darkText/);
  assert.match(classworkCard, /colors\.semantic\.sky\.deep/);

  const reviewMetrics = readMobileFile(
    "src/screens/hub-detail/components/reviews/ReviewMetricsCard.tsx",
  );
  assert.match(reviewMetrics, /borderRadius:\s*18/);
  assert.match(reviewMetrics, /accessibilityLabel="Configure course evaluation settings"/);
  assert.match(reviewMetrics, /tabular-nums/);
});

test("Course Hub lists enforce Android RefreshControl colors, inset-aware bottom padding, ReviewTab loading gate, and tablet maxWidth", () => {
  for (const listFile of [
    "src/screens/hubs/index.tsx",
    "src/screens/admin-course-hubs/index.tsx",
    "src/screens/hub-detail/tabs/StreamTab.tsx",
    "src/screens/hub-detail/tabs/ClassworkTab.tsx",
    "src/screens/hub-detail/tabs/MaterialsTab.tsx",
    "src/screens/hub-detail/tabs/MembersTab.tsx",
    "src/screens/hub-detail/tabs/ReviewTab.tsx",
  ]) {
    const src = readMobileFile(listFile);
    assert.match(src, /<RefreshControl[\s\S]*?colors=\{\[/, `Missing Android colors on RefreshControl in ${listFile}`);
    assert.match(src, /maxWidth:\s*760/, `Missing tablet maxWidth: 760 in ${listFile}`);
  }

  for (const tabFile of [
    "src/screens/hub-detail/tabs/StreamTab.tsx",
    "src/screens/hub-detail/tabs/ClassworkTab.tsx",
    "src/screens/hub-detail/tabs/MaterialsTab.tsx",
  ]) {
    const src = readMobileFile(tabFile);
    assert.match(src, /useSafeAreaInsets/);
    assert.match(src, /insets\.bottom/);
  }

  const reviewTab = readMobileFile("src/screens/hub-detail/tabs/ReviewTab.tsx");
  assert.match(reviewTab, /isLoading \? \(\s*<CourseHubSkeleton variant="review" \/>/);

  const joinHubModal = readMobileFile("src/screens/hubs/components/join-hub-modal.tsx");
  assert.match(joinHubModal, /keyboardShouldPersistTaps="handled"/);
  assert.match(joinHubModal, /returnKeyType="done"/);
});

test("Course Hub segmented tabs and modals enforce tablist semantics, clamped Android elevations, and zero heavy shadow halos", () => {
  for (const tabComponent of [
    "src/screens/hub-detail/index.tsx",
    "src/screens/hubs/components/course-tabs.tsx",
    "src/screens/hub-detail/components/materials/MaterialsFilterTabs.tsx",
    "src/screens/hub-detail/components/assessment-details/BulkGradingModal.tsx",
  ]) {
    const src = readMobileFile(tabComponent);
    assert.match(src, /accessibilityRole="tablist"/, `Missing tablist role in ${tabComponent}`);
    assert.match(src, /android_ripple=/, `Missing android_ripple in ${tabComponent}`);
  }

  for (const dirRel of [
    "src/screens/hubs",
    "src/screens/admin-course-hubs",
    "src/screens/hub-detail",
  ]) {
    const files = collectFiles(path.resolve(process.cwd(), dirRel));
    for (const file of files) {
      const content = fs.readFileSync(file, "utf8");
      assert.equal(
        /elevation:\s*(?:1\d|2\d)/.test(content),
        false,
        `Found heavy Android elevation >= 10 in ${path.relative(process.cwd(), file)}`,
      );
    }
  }
});

test("Sub-cycle 2 inline modal overlays, synced status-bar visibility hooks, and WCAG AA theme tokens", () => {
  const createModalSrc = readMobileFile("src/screens/hubs/components/create-hub-modal.tsx");
  assert.match(createModalSrc, /<DepartmentPickerModal[\s\S]*renderInline=\{true\}/);
  assert.match(createModalSrc, /<DayPickerModal[\s\S]*renderInline=\{true\}/);

  const editModalSrc = readMobileFile("src/screens/hub-detail/components/edit-hub/EditHubModal.tsx");
  assert.match(editModalSrc, /<DepartmentPickerModal[\s\S]*renderInline=\{true\}/);
  assert.match(editModalSrc, /<DayPickerModal[\s\S]*renderInline=\{true\}/);

  const teacherSelectSrc = readMobileFile("src/screens/hubs/components/searchable-teacher-select.tsx");
  assert.match(teacherSelectSrc, /<TeacherProfileModal[\s\S]*renderInline=\{true\}/);

  for (const rel of [
    "src/screens/hub-detail/components/edit-class-link-modal.tsx",
    "src/screens/hub-detail/components/hub-options-modal.tsx",
  ]) {
    const src = readMobileFile(rel);
    assert.ok(src.includes("useStatusBarSyncedModalVisible"), `Missing synced modal visibility in ${rel}`);
    assert.match(src, /<Toast[\s\S]*?config=\{toastConfig\}/, `Missing in-modal Toast in ${rel}`);
  }

  const resolverSrc = readMobileFile("src/screens/hubs/theme/course-theme-resolver.ts");
  assert.ok(resolverSrc.includes("caughtUpText: colors.semantic."));
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(resolverSrc), false);
});
