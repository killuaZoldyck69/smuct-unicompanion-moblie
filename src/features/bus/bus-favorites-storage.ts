import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import {
  BUS_MAX_PINNED_ROUTES,
  isValidBusUuid,
  parseStoredPinnedBusIds,
} from "./bus-logic";

function getPinnedStorageKey(userId?: string | null): string {
  const safeUser = (userId ?? "guest").replace(/[^A-Za-z0-9._-]/g, "_");
  return `smuct_bus_pinned_${safeUser || "guest"}`;
}

export async function getPinnedBusRouteIds(
  userId?: string | null,
): Promise<string[]> {
  const key = getPinnedStorageKey(userId);
  try {
    if (Platform.OS === "web") {
      if (typeof window === "undefined" || !window.localStorage) {
        return [];
      }
      return parseStoredPinnedBusIds(window.localStorage.getItem(key));
    }
    const raw = await SecureStore.getItemAsync(key);
    return parseStoredPinnedBusIds(raw);
  } catch {
    return [];
  }
}

export async function savePinnedBusRouteIds(
  ids: readonly string[],
  userId?: string | null,
): Promise<void> {
  const key = getPinnedStorageKey(userId);
  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const id of ids) {
    if (isValidBusUuid(id)) {
      const trimmed = id.trim();
      if (!seen.has(trimmed)) {
        seen.add(trimmed);
        normalized.push(trimmed);
        if (normalized.length >= BUS_MAX_PINNED_ROUTES) {
          break;
        }
      }
    }
  }

  const serialized = JSON.stringify(normalized);
  try {
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem(key, serialized);
      }
      return;
    }
    await SecureStore.setItemAsync(key, serialized);
  } catch {
    // Non-fatal: UI keeps in-memory pinned state even if storage quota fails
  }
}
