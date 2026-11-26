import { useEffect, useState } from "react";
import { Platform, StatusBar } from "react-native";

export type ModalStatusBarStyle = "dark-content" | "light-content";

/**
 * Synchronizes Android/iOS native status bar icon contrast while a modal is visible,
 * re-applying briefly after open so fading parent modals do not override icon color.
 */
export function useModalStatusBar(
  visible: boolean,
  style: ModalStatusBarStyle = "dark-content",
  restoreStyle: ModalStatusBarStyle = "dark-content",
): void {
  useEffect(() => {
    if (Platform.OS === "web" || !visible) return;

    StatusBar.setBarStyle(style, true);
    const timer = setTimeout(() => {
      StatusBar.setBarStyle(style, true);
    }, 80);

    return () => {
      clearTimeout(timer);
      StatusBar.setBarStyle(restoreStyle, true);
    };
  }, [visible, style, restoreStyle]);
}

/**
 * Android's ReactModalHostView copies the activity's status bar icon appearance into the
 * dialog window exactly once, when the dialog is shown. StatusBar updates issued afterwards
 * only reach the activity window, so a modal opened while the activity still had light icons
 * (e.g. straight after a dark-scrim options sheet) keeps invisible white icons for its lifetime.
 * Delaying the native show until the requested bar style has been applied fixes this.
 */
export function useStatusBarSyncedModalVisible(
  visible: boolean,
  delayMs = 90,
): boolean {
  const [nativeVisible, setNativeVisible] = useState(false);

  useEffect(() => {
    if (!visible) {
      setNativeVisible(false);
      return;
    }
    if (Platform.OS !== "android") {
      setNativeVisible(true);
      return;
    }
    const timer = setTimeout(() => setNativeVisible(true), delayMs);
    return () => clearTimeout(timer);
  }, [visible, delayMs]);

  return visible && nativeVisible;
}
