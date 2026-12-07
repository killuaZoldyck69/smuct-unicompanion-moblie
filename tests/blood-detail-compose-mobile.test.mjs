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

test("hospital-map-helpers computes distances, allowlists URLs, escapes XSS, and parses Nominatim responses", () => {
  const helpers = loadTsModule("src/screens/blood/hospital-map-helpers.ts");

  const distZero = helpers.getDistanceInMeters(23.8298, 90.4215, 23.8298, 90.4215);
  assert.equal(distZero, 0);
  const distDhaka = helpers.getDistanceInMeters(23.8298, 90.4215, 23.8318, 90.4215);
  assert.equal(distDhaka > 150 && distDhaka < 300, true);

  assert.equal(helpers.isSafeMapWebViewUrl("about:blank"), true);
  assert.equal(helpers.isSafeMapWebViewUrl("https://tile.openstreetmap.org/16/49234/28301.png"), true);
  assert.equal(helpers.isSafeMapWebViewUrl("https://a.tile.openstreetmap.org/1/2/3.png"), true);
  assert.equal(helpers.isSafeMapWebViewUrl("https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"), true);
  assert.equal(helpers.isSafeMapWebViewUrl("javascript:alert(1)"), false);
  assert.equal(helpers.isSafeMapWebViewUrl("file:///etc/passwd"), false);
  assert.equal(helpers.isSafeMapWebViewUrl("http://tile.openstreetmap.org/1/2/3.png"), false);
  assert.equal(helpers.isSafeMapWebViewUrl("https://evil.example.com/phish.html"), false);

  const serialized = helpers.serializeJsonForScript("</script><img src=x onerror=alert(1)>\u2028");
  assert.equal(serialized.includes("</script>"), false);
  assert.equal(serialized.includes("\\u003c/script\\u003e"), true);
  assert.equal(serialized.includes("\\u2028"), true);

  const xssName = "<img src=x onerror=alert(1)> DMCH";
  const destHtml = helpers.generateHospitalDestinationMapHtml(23.7258, 90.3976, xssName);
  assert.equal(destHtml.includes("calloutLabel.textContent = hospitalShortName"), true);
  assert.equal(destHtml.includes("MAP_LOAD_ERROR"), true);
  assert.equal(destHtml.includes("typeof L === 'undefined'"), true);
  assert.equal(destHtml.includes(xssName), false);

  const pickerHtml = helpers.generateHospitalPickerMapHtml(
    [{ name: "Marine Health Care", area: "Khilkhet", address: "Dhaka", latitude: 23.8298, longitude: 90.4215 }],
    23.8298,
    90.4215,
    xssName,
  );
  assert.equal(pickerHtml.includes("bindPopup(buildPopupEl("), true);
  assert.equal(pickerHtml.includes("MAP_LOAD_ERROR"), true);
  assert.equal(pickerHtml.includes("typeof L === 'undefined'"), true);
  assert.equal(pickerHtml.includes("bindPopup('<div>'"), false);
  assert.equal(pickerHtml.includes(xssName), false);

  const searchParsed = helpers.parseNominatimSearchResults([
    {
      name: "Evercare Hospital",
      display_name: "Evercare Hospital, Bashundhara, Dhaka, Bangladesh",
      category: "amenity",
      lat: "23.8103",
      lon: "90.4312",
    },
    {
      name: "Invalid",
      lat: "999",
      lon: "90.4",
    },
  ]);
  assert.equal(searchParsed.length, 1);
  assert.equal(searchParsed[0].name, "Evercare Hospital");
  assert.equal(searchParsed[0].isHospital, true);

  const revParsed = helpers.parseNominatimReverseGeocode(
    {
      name: "Square Hospital",
      display_name: "Square Hospital, Panthapath, Dhaka, Bangladesh",
      address: {
        hospital: "Square Hospital",
        road: "Bir Uttam Road",
        quarter: "Panthapath",
        city: "Dhaka",
      },
    },
    23.7533,
    90.3816,
  );
  assert.equal(revParsed?.name, "Square Hospital, Panthapath");
  assert.equal(revParsed?.area, "Panthapath");
});

test("Sub-cycle 3 source guards: detail route guards, modals, map picker, compose limits & zero raw colors", () => {
  const detailSrc = readMobileFile("src/app/blood/[id].tsx");
  assert.equal(detailSrc.includes("authClient.useSession"), false);
  assert.equal(detailSrc.includes("useBloodDetailController"), true);
  assert.equal(detailSrc.includes("<Redirect"), true);
  assert.equal(detailSrc.includes('from "expo-image"'), true);
  assert.equal(detailSrc.includes("isSafeBloodImageUrl"), true);
  assert.equal(detailSrc.includes("UgcGuidelinesModal"), true);
  assert.equal(detailSrc.includes("UgcReportModal"), true);
  assert.equal(detailSrc.includes("volunteerMainPress"), true);
  assert.equal(detailSrc.includes("ListHeaderComponent={listHeaderElement}"), true);
  assert.equal(detailSrc.includes("ListHeaderComponent={renderOriginalPost}"), false);
  assert.equal(detailSrc.includes("const renderReply = useCallback("), true);
  assert.equal(detailSrc.includes("minHeight: 44"), true);

  const detailControllerSrc = readMobileFile("src/screens/blood/hooks/use-blood-detail-controller.ts");
  assert.equal(detailControllerSrc.includes("useCurrentUser"), true);
  assert.equal(detailControllerSrc.includes("isValidBloodUuid"), true);
  assert.equal(detailControllerSrc.includes("useNetworkStatus"), true);
  assert.equal(detailControllerSrc.includes("isUgcTermsRequiredError"), true);
  assert.equal(detailControllerSrc.includes("pendingRetryVolunteer"), true);
  assert.equal(detailControllerSrc.includes("if (!isAuthenticated) return;"), true);
  assert.equal(detailControllerSrc.includes("if (mutatingRef.current || isResponding || isResolving || isDeleting)"), true);

  const modalFiles = [
    "src/screens/blood/components/blood-confirm-modal.tsx",
    "src/screens/blood/components/blood-profile-modal.tsx",
    "src/screens/blood/components/profile-requirement-modal.tsx",
    "src/screens/blood/components/compose-blood-modal.tsx",
  ];
  for (const relPath of modalFiles) {
    const src = readMobileFile(relPath);
    assert.equal(src.includes("useModalStatusBar"), true, `${relPath} missing useModalStatusBar`);
    assert.equal(src.includes("useStatusBarSyncedModalVisible"), true, `${relPath} missing useStatusBarSyncedModalVisible`);
    assert.equal(src.includes("navigationBarTranslucent"), true, `${relPath} missing navigationBarTranslucent`);
    assert.equal(src.includes("accessibilityViewIsModal"), true, `${relPath} missing accessibilityViewIsModal`);
  }

  const profileModalSrc = readMobileFile("src/screens/blood/components/blood-profile-modal.tsx");
  assert.equal(profileModalSrc.includes('from "expo-image"'), true);
  assert.equal(profileModalSrc.includes("isSafeBloodImageUrl"), true);
  assert.equal(profileModalSrc.includes("canContact !== false"), true);

  const composeSrc = readMobileFile("src/screens/blood/components/compose-blood-modal.tsx");
  assert.equal(composeSrc.includes("ModalKeyboardAvoidingView"), true);
  assert.equal(composeSrc.includes("BLOOD_LIMITS.bagsMax"), true);
  assert.equal(composeSrc.includes("renderInline={true}"), true);
  assert.equal(composeSrc.includes("BLOOD_LIMITS.detailsMax"), true);
  assert.equal(composeSrc.includes("latitude: matchedPop ? matchedPop.latitude : undefined"), true);
  assert.equal(composeSrc.includes("initialAddress={form.hospitalAddress}"), true);
  assert.equal(composeSrc.includes('edges={["top", "left", "right"]}'), true);
  assert.equal(composeSrc.includes('accessibilityRole="radiogroup"'), true);
  assert.equal(composeSrc.includes('accessibilityRole="radio"'), true);

  const mapPickerSrc = readMobileFile("src/screens/blood/components/hospital-map-picker-modal.tsx");
  assert.equal(mapPickerSrc.includes('mixedContentMode="always"'), false);
  assert.equal(mapPickerSrc.includes("allowFileAccess={true}"), false);
  assert.equal(mapPickerSrc.includes("console.warn"), false);
  assert.equal(mapPickerSrc.includes("BROWSER_USER_AGENT"), false);
  assert.equal(mapPickerSrc.includes("AbortController"), true);
  assert.equal(mapPickerSrc.includes("[mapOrigin.lat, mapOrigin.lng, mapOrigin.name]"), true);
  assert.equal(mapPickerSrc.includes("[selectedHospital.latitude"), false);
  assert.equal(mapPickerSrc.includes("serializeJsonForScript"), true);
  assert.equal(mapPickerSrc.includes("initialAddress?: string"), true);
  assert.equal(mapPickerSrc.includes("resolveInitialHospitalState"), true);
  assert.equal(mapPickerSrc.includes('data?.type === "MAP_LOAD_ERROR"'), true);
  assert.equal(mapPickerSrc.includes("onHttpError"), true);
  assert.equal(mapPickerSrc.includes("ModalKeyboardAvoidingView"), true);
  assert.equal(mapPickerSrc.includes('edges={["top", "left", "right"]}'), true);
  assert.equal(mapPickerSrc.includes("Number.isFinite(Number(data.latitude))"), true);

  const destCardSrc = readMobileFile("src/screens/blood/components/hospital-destination-card.tsx");
  assert.equal(destCardSrc.includes("useNetworkStatus"), true);
  assert.equal(destCardSrc.includes("isSafeMapWebViewUrl"), true);
  assert.equal(destCardSrc.includes("onLoadStart"), true);
  assert.equal(destCardSrc.includes("onHttpError"), true);
  assert.equal(destCardSrc.includes("MAP_LOAD_ERROR"), true);

  const constantsSrc = readMobileFile("src/screens/blood/constants.ts");
  assert.equal(constantsSrc.includes("BENTO_COLORS"), false);
  const feedScreenSrc = readMobileFile("src/screens/blood/index.tsx");
  assert.equal(feedScreenSrc.includes("BENTO_COLORS"), false);
  assert.equal(feedScreenSrc.includes("{isComposeVisible && ("), false);

  const sub3TokenizedFiles = [
    "src/app/blood/[id].tsx",
    "src/screens/blood/components/blood-admission-card.tsx",
    "src/screens/blood/components/hospital-destination-card.tsx",
    "src/screens/blood/components/hospital-map-picker-modal.tsx",
    "src/screens/blood/components/hospital-map-picker-styles.ts",
    "src/screens/blood/components/compose-blood-modal.tsx",
    "src/screens/blood/components/compose-blood-modal-styles.ts",
    "src/screens/blood/components/blood-confirm-modal.tsx",
    "src/screens/blood/components/blood-profile-modal.tsx",
    "src/screens/blood/components/profile-requirement-modal.tsx",
    "src/screens/blood/components/blood-request-details-skeleton.tsx",
  ];
  const rawColorRegex = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/;
  for (const relPath of sub3TokenizedFiles) {
    assert.equal(
      rawColorRegex.test(readMobileFile(relPath)),
      false,
      `${relPath} should not contain raw hex or rgb/rgba literals`,
    );
  }
});

test("buildCompiledLocation deduplicates addresses and normalizes room fields", () => {
  const { buildCompiledLocation } = loadTsModule("src/screens/blood/hospital-map-helpers.ts");

  assert.equal(buildCompiledLocation("", "", "", "", "", ""), "");
  assert.equal(
    buildCompiledLocation(
      "Square Hospital, Panthapath",
      "4th",
      "ICU",
      "12",
      "Near Nurse Station",
      "Panthapath",
    ),
    "Square Hospital, Panthapath, 4th Floor, ICU, Bed 12, (Near Nurse Station)",
  );
  assert.equal(
    buildCompiledLocation(
      "Dhaka Medical College",
      "2nd Floor",
      "302",
      "Bed 5",
      "   ",
      "Secretariat Rd",
    ),
    "Dhaka Medical College, Secretariat Rd, 2nd Floor, Ward 302, Bed 5",
  );
});

test("fetchJsonWithTimeout handles success, HTTP errors, external abort, and timeouts", async () => {
  const { fetchJsonWithTimeout } = loadTsModule("src/screens/blood/hospital-map-helpers.ts");
  const originalFetch = globalThis.fetch;

  try {
    globalThis.fetch = async () => ({
      ok: true,
      status: 200,
      json: async () => [{ display_name: "Evercare" }],
    });
    const okData = await fetchJsonWithTimeout("https://example.com", {}, 500);
    assert.deepEqual(okData, [{ display_name: "Evercare" }]);

    globalThis.fetch = async () => ({
      ok: false,
      status: 503,
      json: async () => ({}),
    });
    await assert.rejects(
      () => fetchJsonWithTimeout("https://example.com", {}, 500),
      /HTTP 503/,
    );

    const externalController = new AbortController();
    globalThis.fetch = async (_url, init) => {
      assert.equal(init.signal.aborted, true);
      throw new Error("Aborted");
    };
    externalController.abort();
    await assert.rejects(
      () => fetchJsonWithTimeout("https://example.com", {}, 500, externalController.signal),
      /Aborted/,
    );

    globalThis.fetch = (_url, init) =>
      new Promise((_resolve, reject) => {
        init.signal.addEventListener("abort", () => reject(new Error("Timed out")), {
          once: true,
        });
      });
    await assert.rejects(
      () => fetchJsonWithTimeout("https://example.com", {}, 20),
      /Timed out/,
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
