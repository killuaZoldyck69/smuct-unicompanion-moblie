import { normalizeNoticeCategory } from "@/features/notices/notice-logic";
import { CATEGORY_THEMES, DEFAULT_CATEGORY_THEME } from "../constants";
import { NoticeCategoryTheme } from "../types";

export function resolveNoticeVisualTheme(
  categoryKey?: string | null,
): NoticeCategoryTheme {
  const normalized = normalizeNoticeCategory(categoryKey);
  return CATEGORY_THEMES[normalized] ?? DEFAULT_CATEGORY_THEME;
}
