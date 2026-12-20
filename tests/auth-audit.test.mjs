import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  resolveSplashRoute,
  classifyLoginProfileCheckError,
  canSplashNavigate,
} from "../src/features/auth/auth-routing-logic.ts";
import {
  sanitizeOnboardForm,
  parseOnboardApiError,
} from "../src/screens/onboard/utils.ts";
import {
  MAX_PASSWORD_LENGTH,
  validatePassword,
  getPasswordCriteria,
} from "../src/utils/password-validator.ts";
import {
  EMAIL_REGEX,
  normalizeUserRole,
  readRouteParam,
  getErrorMessage,
} from "../src/features/auth/auth-helpers.ts";

describe("resolveSplashRoute (Mobile-19 & Mobile-20)", () => {
  it("clears stale local session and routes to login when online and unauthenticated", () => {
    const decision = resolveSplashRoute({
      sessionCheck: { status: "unauthenticated" },
      studentProfileCheck: "not_applicable",
      cachedSession: {
        hasToken: true,
        user: { id: "u-1", role: "STUDENT", emailVerified: true },
        onboarded: true,
      },
    });

    assert.deepEqual(decision, {
      destination: "/(auth)/login",
      shouldClearSession: true,
    });
  });

  it("routes authenticated un-onboarded students to /(auth)/onboard instead of /(tabs)", () => {
    const decision = resolveSplashRoute({
      sessionCheck: {
        status: "authenticated",
        user: { id: "u-1", role: "STUDENT", emailVerified: true },
      },
      studentProfileCheck: "not_found",
      cachedSession: {
        hasToken: true,
        user: { id: "u-1", role: "STUDENT", emailVerified: true },
        onboarded: null,
      },
    });

    assert.deepEqual(decision, {
      destination: "/(auth)/onboard",
      shouldClearSession: false,
      onboardedStateToPersist: false,
    });
  });

  it("routes authenticated onboarded students to /(tabs) and persists onboardedStateToPersist=true", () => {
    const decision = resolveSplashRoute({
      sessionCheck: {
        status: "authenticated",
        user: { id: "u-1", role: "STUDENT", emailVerified: true },
      },
      studentProfileCheck: "exists",
      cachedSession: {
        hasToken: true,
        user: { id: "u-1", role: "STUDENT", emailVerified: true },
        onboarded: false,
      },
    });

    assert.deepEqual(decision, {
      destination: "/(tabs)",
      shouldClearSession: false,
      onboardedStateToPersist: true,
    });
  });

  it("routes authenticated teachers/admins directly to /(tabs)", () => {
    const decision = resolveSplashRoute({
      sessionCheck: {
        status: "authenticated",
        user: { id: "t-1", role: "TEACHER", emailVerified: true },
      },
      studentProfileCheck: "not_applicable",
      cachedSession: {
        hasToken: true,
        user: { id: "t-1", role: "TEACHER", emailVerified: true },
        onboarded: null,
      },
    });

    assert.deepEqual(decision, {
      destination: "/(tabs)",
      shouldClearSession: false,
      onboardedStateToPersist: true,
    });
  });

  it("respects offline local token and routes un-onboarded students to /(auth)/onboard", () => {
    const unOnboardedOffline = resolveSplashRoute({
      sessionCheck: { status: "network_error" },
      studentProfileCheck: "not_applicable",
      cachedSession: {
        hasToken: true,
        user: { id: "u-1", role: "STUDENT", emailVerified: true },
        onboarded: false,
      },
    });

    assert.deepEqual(unOnboardedOffline, {
      destination: "/(auth)/onboard",
      shouldClearSession: false,
    });

    const onboardedOffline = resolveSplashRoute({
      sessionCheck: { status: "network_error" },
      studentProfileCheck: "not_applicable",
      cachedSession: {
        hasToken: true,
        user: { id: "u-1", role: "STUDENT", emailVerified: true },
        onboarded: true,
      },
    });

    assert.deepEqual(onboardedOffline, {
      destination: "/(tabs)",
      shouldClearSession: false,
    });
  });
});

describe("classifyLoginProfileCheckError (Mobile-19)", () => {
  it("treats only HTTP 404 as route_to_onboard", () => {
    assert.deepEqual(
      classifyLoginProfileCheckError({ response: { status: 404 } }),
      { action: "route_to_onboard" }
    );
  });

  it("aborts login on transient 5xx, 429, or network errors instead of routing to onboard", () => {
    assert.equal(
      classifyLoginProfileCheckError({ response: { status: 500 } }).action,
      "abort_login"
    );
    assert.equal(
      classifyLoginProfileCheckError({ response: { status: 503 } }).action,
      "abort_login"
    );
    assert.equal(
      classifyLoginProfileCheckError({ response: { status: 429 } }).action,
      "abort_login"
    );
    assert.equal(classifyLoginProfileCheckError(undefined).action, "abort_login");
  });
});

describe("sanitizeOnboardForm & parseOnboardApiError", () => {
  const validForm = {
    imageUri: "file:///avatar.jpg",
    studentId: "221071055",
    faculty: "Faculty of Science and Information Technology",
    department: "CSE",
    program: "B.Sc. in CSE",
    batch: "31",
    currentSemester: "8",
    section: "a",
    bloodGroup: "O_POSITIVE",
    phoneNumber: "01712345678",
  };

  it("validates 9-digit studentId and includes atomic phoneNumber and bloodGroup in payload", () => {
    const result = sanitizeOnboardForm(validForm);
    assert.equal(result.error, undefined);
    assert.deepEqual(result.payload, {
      studentId: "221071055",
      faculty: "Faculty of Science and Information Technology",
      department: "CSE",
      program: "B.Sc. in CSE",
      batch: "31",
      currentSemester: 8,
      section: "A",
      phoneNumber: "+8801712345678",
      bloodGroup: "O_POSITIVE",
    });
  });

  it("rejects non-9-digit student IDs", () => {
    const shortId = sanitizeOnboardForm({ ...validForm, studentId: "12345" });
    assert.equal(shortId.error?.field, "studentId");
    assert.match(shortId.error?.message || "", /9 digits/i);
  });

  it("distinguishes 403 deletion cooldowns from session expiry and 409 duplicate studentId from already onboarded", () => {
    const cooldownErr = parseOnboardApiError({
      response: {
        status: 403,
        data: {
          message:
            "This Student ID was recently associated with a deleted account. Please wait until the cooldown expires.",
        },
      },
    });
    assert.equal(cooldownErr.title, "Registration Restricted");
    assert.equal(cooldownErr.isSessionExpired, false);

    const duplicateIdErr = parseOnboardApiError({
      response: {
        status: 409,
        data: {
          message: "This Student ID is already registered to another account.",
        },
      },
    });
    assert.equal(duplicateIdErr.title, "Student ID Already Registered");
    assert.equal(duplicateIdErr.isAlreadyOnboarded, false);

    const alreadyOnboardedErr = parseOnboardApiError({
      response: {
        status: 409,
        data: {
          message: "Student profile already exists for this user",
        },
      },
    });
    assert.equal(alreadyOnboardedErr.title, "Profile Already Exists");
    assert.equal(alreadyOnboardedErr.isAlreadyOnboarded, true);
  });
});

describe("validatePassword", () => {
  it("enforces length (8-128), uppercase, lowercase, number, and special character", () => {
    assert.equal(validatePassword("Strong#123").isValid, true);
    assert.equal(validatePassword("weak").isValid, false);
    assert.equal(
      validatePassword(`Ab1!${"x".repeat(MAX_PASSWORD_LENGTH)}`).isValid,
      false
    );
    assert.deepEqual(getPasswordCriteria("Strong#123"), {
      hasMinLength: true,
      hasMaxLength: true,
      hasUppercase: true,
      hasLowercase: true,
      hasNumber: true,
      hasSpecialChar: true,
      allValid: true,
    });
  });
});

describe("canSplashNavigate", () => {
  it("blocks navigation until both authResolved and uiReady are true", () => {
    assert.equal(
      canSplashNavigate({ authResolved: false, uiReady: true, hasNavigated: false }),
      false
    );
    assert.equal(
      canSplashNavigate({ authResolved: true, uiReady: false, hasNavigated: false }),
      false
    );
    assert.equal(
      canSplashNavigate({ authResolved: true, uiReady: true, hasNavigated: true }),
      false
    );
    assert.equal(
      canSplashNavigate({ authResolved: true, uiReady: true, hasNavigated: false }),
      true
    );
  });
});

describe("useLoginForm hardening invariants", () => {
  it("guards double-submit with submittingRef, defers student onboarding state, and inspects OTP resend error", () => {
    const src = fs.readFileSync(
      path.resolve(process.cwd(), "src/screens/login/hooks/use-login-form.ts"),
      "utf8"
    );

    assert.match(src, /const submittingRef = useRef\(false\)/);
    assert.match(src, /if \(submittingRef\.current\) return;/);
    assert.match(
      src,
      /userRole === "TEACHER" \|\| userRole === "ADMIN"\s*\?\s*\{\s*onboarded:\s*true\s*\}\s*:\s*\{\}/s
    );
    assert.match(src, /const otpRes = await authClient\.emailOtp/);
    assert.match(src, /otpRes\?\.error/);
  });
});

describe("Auth UI/UX & Android Ergonomics Audit", () => {
  const read = (rel) =>
    fs.readFileSync(path.resolve(process.cwd(), rel), "utf8");

  it("OtpInputGroup uses responsive flex sizing, gap, one-time-code autofill, and tabular numerals", () => {
    const src = read("src/screens/verify-email/components/otp-input-group.tsx");
    assert.match(src, /flex:\s*1/);
    assert.match(src, /gap:\s*8/);
    assert.match(src, /autoComplete=\{index === 0 \? "one-time-code" : "off"\}/);
    assert.match(src, /fontVariant:\s*\["tabular-nums"\]/);
    assert.match(src, /includeFontPadding:\s*false/);
    assert.equal(src.includes("maxLength={index === 0 ? OTP_LENGTH : 1}"), false);
  });

  it("ProgramSelectModal and BloodGroupModal implement modal StatusBar sync, Android keyboard padding, and tokenized colors", () => {
    const programSrc = read("src/screens/onboard/components/program-select-modal.tsx");
    assert.match(programSrc, /useModalStatusBar/);
    assert.match(programSrc, /useStatusBarSyncedModalVisible/);
    assert.match(programSrc, /keyboardHeight/);
    assert.match(programSrc, /keyboardDismissMode="on-drag"/);
    assert.equal(programSrc.includes("clearButtonMode"), false);
    assert.equal(programSrc.includes("#CBD5E1"), false);
    assert.equal(programSrc.includes("rgba(19, 27, 46, 0.45)"), false);

    const bloodSrc = read("src/screens/onboard/components/blood-group-modal.tsx");
    assert.match(bloodSrc, /useModalStatusBar/);
    assert.match(bloodSrc, /useStatusBarSyncedModalVisible/);
    assert.equal(bloodSrc.includes("#CBD5E1"), false);
    assert.equal(bloodSrc.includes("rgba(19, 27, 46, 0.45)"), false);
  });

  it("AuthKeyboardScrollView constrains tablet width, Splash is reactive/tokenized, and typography locks fixed font scaling", () => {
    const scrollSrc = read("src/components/ui/auth-keyboard-scroll-view.tsx");
    assert.match(scrollSrc, /maxWidth:\s*460/);
    assert.match(scrollSrc, /stopAnimation\(\)/);

    const splashSrc = read("src/screens/splash/index.tsx");
    assert.match(splashSrc, /useWindowDimensions\(\)/);
    assert.equal(splashSrc.includes("Dimensions.get("), false);

    const splashConstantsSrc = read("src/screens/splash/constants.ts");
    assert.match(splashConstantsSrc, /colors\.auth\.background/);

    const typographySrc = read("src/theme/typography.ts");
    assert.equal(typographySrc.includes("allowFontScaling: false"), true);
    assert.equal(typographySrc.includes("maxFontSizeMultiplier: 1"), true);
    assert.equal(typographySrc.includes("getFontScale = () => 1"), false);
  });

  it("Password eye icons and PasswordCriteriaChips are consistent across auth cards and profile modals", () => {
    const cardFiles = [
      "src/screens/login/components/login-card.tsx",
      "src/screens/register/components/register-card.tsx",
      "src/screens/reset-password/components/reset-password-card.tsx",
      "src/screens/profile/components/shared/change-password-modal.tsx",
      "src/screens/profile/components/shared/delete-account-modal.tsx",
    ];
    for (const file of cardFiles) {
      const src = read(file);
      assert.match(src, /\? "eye" : "eye-off"/);
      assert.equal(src.includes('? "eye-off" : "eye"'), false);
    }

    assert.match(
      read("src/screens/register/components/register-card.tsx"),
      /<PasswordCriteriaChips\s+password=\{password\}/
    );
    assert.match(
      read("src/screens/reset-password/components/reset-password-card.tsx"),
      /<PasswordCriteriaChips\s+password=\{newPassword\}/
    );
    assert.match(
      read("src/screens/profile/components/shared/change-password-modal.tsx"),
      /<PasswordCriteriaChips\s+password=\{newPassword\}/
    );
  });
});

describe("auth-helpers & code-quality refactoring invariants", () => {
  const read = (rel) =>
    fs.readFileSync(path.resolve(process.cwd(), rel), "utf8");

  it("normalizeUserRole validates allowed roles and falls back to STUDENT", () => {
    assert.equal(normalizeUserRole("TEACHER"), "TEACHER");
    assert.equal(normalizeUserRole(" teacher "), "TEACHER");
    assert.equal(normalizeUserRole("admin"), "ADMIN");
    assert.equal(normalizeUserRole("STUDENT"), "STUDENT");
    assert.equal(normalizeUserRole("SUPERADMIN"), "STUDENT");
    assert.equal(normalizeUserRole(null), "STUDENT");
    assert.equal(normalizeUserRole(undefined), "STUDENT");
  });

  it("readRouteParam trims strings and handles array or missing route params", () => {
    assert.equal(readRouteParam(["  student@smuct.edu.bd ", "other"]), "student@smuct.edu.bd");
    assert.equal(readRouteParam("  user@smuct.edu.bd  "), "user@smuct.edu.bd");
    assert.equal(readRouteParam(undefined), "");
  });

  it("getErrorMessage extracts non-empty Error/object messages and uses fallback otherwise", () => {
    assert.equal(getErrorMessage(new Error("  Invalid OTP  "), "fallback"), "Invalid OTP");
    assert.equal(getErrorMessage({ message: "  Server busy  " }, "fallback"), "Server busy");
    assert.equal(getErrorMessage({ message: "   " }, "fallback"), "fallback");
    assert.equal(getErrorMessage(null, "fallback"), "fallback");
  });

  it("EMAIL_REGEX accepts valid emails and rejects malformed values", () => {
    assert.equal(EMAIL_REGEX.test("student@smuct.edu.bd"), true);
    assert.equal(EMAIL_REGEX.test("bad-email"), false);
    assert.equal(EMAIL_REGEX.test("a b@smuct.edu.bd"), false);
  });

  it("enforces clean hook boundaries after auth code-quality refactoring", () => {
    const currentUserSrc = read("src/hooks/use-current-user.ts");
    assert.equal(currentUserSrc.includes("data?.session || data"), false);
    assert.equal(currentUserSrc.includes("isPending || isLoading"), false);

    assert.match(read("src/screens/verify-email/hooks/use-verify-email-form.ts"), /useOtpCodeFlow/);
    assert.match(read("src/screens/reset-password/hooks/use-reset-password-form.ts"), /useOtpCodeFlow/);

    assert.equal(read("src/screens/login/hooks/use-login-form.ts").includes("isEmailFocused"), false);
    assert.equal(read("src/screens/register/hooks/use-register-form.ts").includes("isEmailFocused"), false);
  });

  it("prevents post-logout login redirect flicker from stale 401 responses and push-token sync", async () => {
    const { shouldHandleSessionInvalidation } = await import(
      "../src/services/auth-session-policy.ts"
    );
    assert.equal(
      shouldHandleSessionInvalidation(401, "/notifications/push-token", {}),
      false,
    );
    assert.equal(
      shouldHandleSessionInvalidation(401, "/api/notifications/push-token", {}),
      false,
    );
    assert.equal(
      shouldHandleSessionInvalidation(401, "/hubs/my", {}),
      true,
    );

    const apiSrc = read("src/services/api.ts");
    assert.match(apiSrc, /getStoredSessionToken/);
    assert.match(
      apiSrc,
      /if\s*\(!hasCachedQueryUser\s*&&\s*!cachedSession\?\.user\s*&&\s*!storedToken\)/,
    );
  });
});
