import "@/theme/typography";
import { useEffect } from "react";
import { Slot, useRouter, useSegments } from "expo-router";
export { ErrorBoundary } from "expo-router";
import { Platform, StatusBar, StyleSheet, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { QueryClientProvider } from "@tanstack/react-query";
import * as SplashScreen from "expo-splash-screen";
import * as WebBrowser from "expo-web-browser";
import { queryClient } from "@/services/query-client";
import { useFonts } from "expo-font";
import {
  BricolageGrotesque_400Regular,
  BricolageGrotesque_500Medium,
  BricolageGrotesque_600SemiBold,
  BricolageGrotesque_700Bold,
  BricolageGrotesque_800ExtraBold,
} from "@expo-google-fonts/bricolage-grotesque";
import {
  Onest_400Regular,
  Onest_500Medium,
  Onest_600SemiBold,
  Onest_700Bold,
  Onest_800ExtraBold,
} from "@expo-google-fonts/onest";

import { toastConfig } from "@/components/ui/toast-config";
import { useNotificationObserver } from "@/features/notifications/useNotificationObserver";
import { useCurrentUser } from "@/hooks/use-current-user";
import { getStoredOnboardingState } from "@/services/session-storage";

// Complete any pending web auth sessions (for Google OAuth popups on web)
WebBrowser.maybeCompleteAuthSession();

if (Platform.OS !== "web") {
  void SplashScreen.preventAutoHideAsync().catch(() => {});
}

// ============================================================================
// WEB ACCESSIBILITY & GOOGLE FONTS INJECTION
// ============================================================================
if (Platform.OS === "web" && typeof document !== "undefined") {
  // Inject Google Fonts web stylesheet for instant CDN rendering of Bricolage Grotesque & Onest
  if (!document.getElementById("smuct-google-fonts")) {
    const link = document.createElement("link");
    link.id = "smuct-google-fonts";
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;500;600;700;800&family=Onest:wght@400;500;600;700;800&display=swap";
    document.head.appendChild(link);

    const style = document.createElement("style");
    style.id = "smuct-global-fonts";
    style.innerHTML = `
      body, button, input, select, textarea {
        font-family: 'Onest', sans-serif !important;
      }
      h1, h2, h3, h4, h5, h6 {
        font-family: 'Bricolage Grotesque', sans-serif !important;
      }
    `;
    document.head.appendChild(style);
  }

  // Prevent web "Blocked aria-hidden on an element because its descendant retained focus"
  if (typeof Element !== "undefined") {
    const rawSetAttribute: typeof Element.prototype.setAttribute =
      (Element.prototype.setAttribute as any).__rawSetAttribute ||
      Element.prototype.setAttribute;
    const rawRemoveAttribute: typeof Element.prototype.removeAttribute =
      (Element.prototype.removeAttribute as any).__rawRemoveAttribute ||
      Element.prototype.removeAttribute;

    if (!(Element.prototype.setAttribute as any).__ariaHiddenInertPatched) {
      const patchedSetAttribute = function (
        this: Element,
        name: string,
        value: string,
      ) {
        if (name.toLowerCase() === "aria-hidden") {
          if (String(value) === "true") {
            if (
              document.activeElement instanceof HTMLElement &&
              (this === document.activeElement ||
                this.contains(document.activeElement))
            ) {
              document.activeElement.blur();
            }
            rawRemoveAttribute.call(this, "aria-hidden");
            return rawSetAttribute.call(this, "inert", "");
          }
          rawRemoveAttribute.call(this, "inert");
          return rawRemoveAttribute.call(this, "aria-hidden");
        }
        return rawSetAttribute.call(this, name, value);
      };
      (patchedSetAttribute as any).__rawSetAttribute = rawSetAttribute;
      (patchedSetAttribute as any).__ariaHiddenInertPatched = true;
      Element.prototype.setAttribute = patchedSetAttribute;

      const patchedRemoveAttribute = function (this: Element, name: string) {
        if (name.toLowerCase() === "aria-hidden") {
          rawRemoveAttribute.call(this, "inert");
        }
        return rawRemoveAttribute.call(this, name);
      };
      (patchedRemoveAttribute as any).__rawRemoveAttribute = rawRemoveAttribute;
      Element.prototype.removeAttribute = patchedRemoveAttribute;

      document.querySelectorAll('[aria-hidden="true"]').forEach((el) => {
        if (
          document.activeElement instanceof HTMLElement &&
          (el === document.activeElement || el.contains(document.activeElement))
        ) {
          document.activeElement.blur();
        }
        rawRemoveAttribute.call(el, "aria-hidden");
        rawSetAttribute.call(el, "inert", "");
      });
    }
  }
}

function NotificationLifecycle() {
  useNotificationObserver();
  return null;
}

const PUBLIC_ROOT_SEGMENTS = new Set(["(auth)", "oauth", "privacy-policy"]);

function AuthRouteGuard() {
  const router = useRouter();
  const segments = useSegments();
  const { role, isPending, isAuthenticated } = useCurrentUser();

  useEffect(() => {
    if (isPending) return;

    const topSegment = segments[0];
    if (!topSegment || PUBLIC_ROOT_SEGMENTS.has(topSegment)) {
      return;
    }

    if (!isAuthenticated) {
      router.replace("/(auth)/login");
      return;
    }

    if (role === "STUDENT") {
      let cancelled = false;
      void getStoredOnboardingState().then((onboarded) => {
        if (!cancelled && onboarded === false) {
          router.replace("/(auth)/onboard");
        }
      });
      return () => {
        cancelled = true;
      };
    }
  }, [isAuthenticated, isPending, role, router, segments]);

  return null;
}

function RootToastHost() {
  const insets = useSafeAreaInsets();
  return (
    <View
      pointerEvents="box-none"
      collapsable={false}
      style={[StyleSheet.absoluteFill, styles.toastLayer]}
    >
      <Toast
        config={toastConfig}
        topOffset={Math.max(insets.top + 8, 44)}
      />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    BricolageGrotesque_400Regular,
    BricolageGrotesque_500Medium,
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_700Bold,
    BricolageGrotesque_800ExtraBold,
    Onest_400Regular,
    Onest_500Medium,
    Onest_600SemiBold,
    Onest_700Bold,
    Onest_800ExtraBold,
    "BricolageGrotesque-Regular": BricolageGrotesque_400Regular,
    "BricolageGrotesque-Medium": BricolageGrotesque_500Medium,
    "BricolageGrotesque-SemiBold": BricolageGrotesque_600SemiBold,
    "BricolageGrotesque-Bold": BricolageGrotesque_700Bold,
    "BricolageGrotesque-ExtraBold": BricolageGrotesque_800ExtraBold,
    "Onest-Regular": Onest_400Regular,
    "Onest-Medium": Onest_500Medium,
    "Onest-SemiBold": Onest_600SemiBold,
    "Onest-Bold": Onest_700Bold,
    "Onest-ExtraBold": Onest_800ExtraBold,
    "Bricolage Grotesque": BricolageGrotesque_700Bold,
    BricolageGrotesque: BricolageGrotesque_700Bold,
    Onest: Onest_400Regular,
  });

  useEffect(() => {
    if (fontError) {
      console.error("[RootLayout] Font loading error:", fontError);
    }
    if (Platform.OS !== "web" && (fontsLoaded || fontError)) {
      void SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <AuthRouteGuard />
        <NotificationLifecycle />
        <StatusBar
          barStyle="dark-content"
          backgroundColor="transparent"
          translucent={true}
        />
        <Slot />
        <RootToastHost />
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  toastLayer: {
    zIndex: 9999,
    elevation: 50,
  },
});
