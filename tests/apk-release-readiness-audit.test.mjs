import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const MOBILE_ROOT = path.resolve(import.meta.dirname, "..");

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(MOBILE_ROOT, relPath), "utf8"));
}

function readPngDimensions(relPath) {
  const fullPath = path.join(MOBILE_ROOT, relPath);
  assert.equal(fs.existsSync(fullPath), true, `Missing asset: ${relPath}`);
  const buf = fs.readFileSync(fullPath);
  const pngSig = "89504e470d0a1a0a";
  assert.equal(
    buf.subarray(0, 8).toString("hex"),
    pngSig,
    `Invalid PNG header: ${relPath}`,
  );
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

function walkSourceFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkSourceFiles(full));
    } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

describe("Batch 3: Mobile APK Release Readiness, Assets & Env Hygiene", () => {
  it("app.json configures clean name, versionCode, Google Services alignment, cleartext=false, and Android 12+ splash", () => {
    const appJson = readJson("app.json");
    const googleServices = readJson("google-services.json");
    const expo = appJson.expo;

    assert.equal(expo.name, "UniCompanion");
    assert.equal(expo.splash, undefined);
    assert.equal(expo.android.versionCode >= 1, true);
    assert.equal(expo.icon, "./src/assets/icon.png");
    assert.equal(expo.web.favicon, "./src/assets/favicon.png");

    const gsPackages = (googleServices.client ?? []).map(
      (c) => c.client_info?.android_client_info?.package_name,
    );
    assert.equal(
      gsPackages.includes(expo.android.package),
      true,
      "app.json expo.android.package must match google-services.json",
    );

    const pluginByName = new Map();
    for (const entry of expo.plugins ?? []) {
      if (Array.isArray(entry)) {
        pluginByName.set(entry[0], entry[1]);
      } else {
        pluginByName.set(entry, {});
      }
    }

    const splashPlugin = pluginByName.get("expo-splash-screen");
    assert.ok(splashPlugin, "expo-splash-screen plugin must be configured");
    assert.equal(splashPlugin.image, "./src/assets/splash-icon.png");
    assert.equal(splashPlugin.backgroundColor, "#FAFCFF");

    const buildProps = pluginByName.get("expo-build-properties");
    assert.ok(buildProps, "expo-build-properties plugin must be configured");
    assert.equal(buildProps.android?.usesCleartextTraffic, false);

    const notifPlugin = pluginByName.get("expo-notifications");
    assert.ok(notifPlugin, "expo-notifications plugin must be configured");
    assert.equal(notifPlugin.icon, "./src/assets/notification-icon.png");
  });

  it("all configured app icons, adaptive layers, splash, and notification icons meet high-DPI dimensions", () => {
    const appJson = readJson("app.json");
    const expo = appJson.expo;
    const adaptive = expo.android.adaptiveIcon;

    const iconDims = readPngDimensions(expo.icon);
    assert.ok(iconDims.width >= 1024 && iconDims.height >= 1024);

    const fgDims = readPngDimensions(adaptive.foregroundImage);
    assert.ok(fgDims.width >= 1024 && fgDims.height >= 1024);

    const bgDims = readPngDimensions(adaptive.backgroundImage);
    assert.ok(bgDims.width >= 1024 && bgDims.height >= 1024);

    const monoDims = readPngDimensions(adaptive.monochromeImage);
    assert.ok(monoDims.width >= 1024 && monoDims.height >= 1024);

    const splashDims = readPngDimensions("./src/assets/splash-icon.png");
    assert.ok(splashDims.width >= 1024 && splashDims.height >= 1024);

    const notifDims = readPngDimensions("./src/assets/notification-icon.png");
    assert.ok(notifDims.width >= 96 && notifDims.height >= 96);
  });

  it("eas.json is tracked (not gitignored) and preview/production set HTTPS EXPO_PUBLIC_API_BASE_URL", () => {
    const easJson = readJson("eas.json");
    assert.equal(easJson.build.preview.android.buildType, "apk");
    assert.equal(
      easJson.build.preview.env.EXPO_PUBLIC_API_BASE_URL.startsWith("https://"),
      true,
    );
    assert.equal(
      easJson.build.production.env.EXPO_PUBLIC_API_BASE_URL.startsWith("https://"),
      true,
    );

    const gitignore = fs.readFileSync(
      path.join(MOBILE_ROOT, ".gitignore"),
      "utf8",
    );
    const lines = gitignore.split(/\r?\n/).map((l) => l.trim());
    assert.equal(lines.includes("eas.json"), false);
  });

  it("removes dead EXPO_PUBLIC_GOOGLE_CLIENT_ID refs, centralizes EXPO_PUBLIC_API_BASE_URL, and bundles zero secrets", () => {
    const srcFiles = walkSourceFiles(path.join(MOBILE_ROOT, "src"));
    const apiConfigPath = path.join(
      MOBILE_ROOT,
      "src",
      "services",
      "api-config.ts",
    );

    const secretPatterns = [
      /xkeysib-/i,
      /CLOUDINARY_API_SECRET/i,
      /BETTER_AUTH_SECRET/i,
      /GOOGLE_CLIENT_SECRET/i,
      /BEGIN PRIVATE KEY/,
      /postgres:\/\//i,
    ];

    for (const file of srcFiles) {
      const content = fs.readFileSync(file, "utf8");
      assert.equal(
        content.includes("EXPO_PUBLIC_GOOGLE_CLIENT_ID"),
        false,
        `Dead EXPO_PUBLIC_GOOGLE_CLIENT_ID found in ${file}`,
      );
      assert.equal(
        content.includes("hasClientIdConfigured"),
        false,
        `Dead hasClientIdConfigured found in ${file}`,
      );
      if (
        file !== apiConfigPath &&
        content.includes("process.env.EXPO_PUBLIC_API_BASE_URL")
      ) {
        assert.fail(
          `Direct process.env.EXPO_PUBLIC_API_BASE_URL read outside api-config.ts in ${file}`,
        );
      }
      for (const pattern of secretPatterns) {
        assert.equal(
          pattern.test(content),
          false,
          `Potential secret pattern ${pattern} matched in ${file}`,
        );
      }
    }

    const envExample = fs.readFileSync(
      path.join(MOBILE_ROOT, ".env.example"),
      "utf8",
    );
    assert.equal(envExample.includes("EXPO_PUBLIC_API_BASE_URL="), true);
    assert.equal(envExample.includes("EXPO_PUBLIC_GOOGLE_CLIENT_ID"), false);

    const pkgJson = readJson("package.json");
    assert.equal("@lottiefiles/dotlottie-react" in pkgJson.dependencies, true);
    assert.equal("expo-splash-screen" in pkgJson.dependencies, true);
    assert.equal("expo-build-properties" in pkgJson.dependencies, true);
  });
});
