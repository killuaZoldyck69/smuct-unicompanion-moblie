import { Feather } from "@expo/vector-icons";
import {
  NoticeCategory,
  NoticeFilterCategory,
} from "@/features/notices/notice-logic";

export type NoticeCategoryKey = NoticeFilterCategory;

export interface NoticeCategoryTheme {
  key: NoticeCategory;
  label: string;
  description: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  accentBarColor: string;
  icon: keyof typeof Feather.glyphMap;
  iconBg: string;
}

export interface NormalizedNotice {
  id: string;
  title: string;
  body: string;
  referenceNo: string | null;
  category: NoticeCategory;
  categoryLabel: string;
  issuerName: string;
  issuerDesignation: string;
  copyTo: string[];
  issueDate: string;
  formattedDate: string;
  isImportant: boolean;
  isNew: boolean;
}
