import { colors } from "@/theme/colors";
import { fontFamily, titleFontFamily } from "@/theme/typography";

export { fontFamily, titleFontFamily };

export const MAX_CONSULTATION_SLOTS = 50;
export const MAX_EXPERTISE_FIELDS = 50;
export const MAX_QUALIFICATIONS = 20;
export const MAX_PASSWORD_LENGTH = 128;

export const FACULTY_COLORS = {
  background: colors.background,
  textPrimary: colors.navyInk,
  textSecondary: colors.slate500,
  textMuted: colors.slate400,
  danger: colors.semantic.red.solid,

  // Top banner
  bannerBg: colors.semantic.emerald.tint,
  bannerBorder: colors.semantic.emerald.mintBorderStrong,
  bannerIconBg: "#00875A",

  // Account details
  accountCardBg: colors.white,
  accountCardBorder: colors.slate100,
  accountBadgeBg: colors.semantic.sky.soft,
  accountBadgeText: colors.semantic.sky.accent,
  accountIconBg: colors.semantic.sky.soft,
  accountIconColor: colors.semantic.sky.accent,
  inputBg: colors.slate50,
  inputBorder: colors.slate200,
  inputFocusBorder: colors.semantic.sky.accent,
  infoIcon: colors.semantic.teal.solid,

  // Academic position
  academicCardBg: colors.semantic.amber.paleSurface,
  academicCardBorder: colors.semantic.amber.border,
  academicBadgeBg: colors.semantic.amber.soft,
  academicBadgeText: colors.semantic.amber.deep,
  academicIconBg: colors.semantic.amber.soft,
  academicIconColor: colors.semantic.amber.accent,
  academicFieldBg: colors.white,
  academicFieldBorder: colors.semantic.amber.border,
  academicHelperText: colors.semantic.amber.deep,

  // Office & availability
  officeCardBg: colors.semantic.emerald.softSurface,
  officeCardBorder: colors.semantic.emerald.mintBorderStrong,
  officeBadgeBg: colors.semantic.emerald.border,
  officeBadgeText: colors.semantic.emerald.accent,
  officeIconBg: colors.semantic.emerald.border,
  officeIconColor: colors.semantic.emerald.accent,
  officeBoxBg: colors.white,
  officeBoxBorder: colors.semantic.emerald.border,
  slotChipBg: colors.semantic.emerald.tint,
  slotChipBorder: "#86EFAC",
  slotChipText: colors.semantic.emerald.darker,
  slotDot: colors.semantic.emerald.solid,
  batchPillBg: colors.semantic.teal.soft,
  batchPillText: colors.semantic.teal.deep,

  // Academic profile
  profileCardBg: colors.semantic.violet.softTint,
  profileCardBorder: colors.semantic.violet.halo,
  profileBadgeBg: colors.semantic.violet.soft,
  profileBadgeText: colors.semantic.violet.accent,
  profileIconBg: colors.semantic.violet.soft,
  profileIconColor: colors.semantic.violet.accent,
  tagBg: colors.white,
  tagBorder: colors.semantic.violet.border,
  tagText: "#4C1D95",
  addTagBg: colors.semantic.violet.tint,
  addTagBorder: "#C4B5FD",
  addTagText: colors.semantic.violet.accent,
  qualCardBg: colors.white,
  qualCardBorder: colors.semantic.violet.border,
  qualBadgeBg: colors.semantic.violet.soft,
  qualBadgeText: colors.semantic.violet.accent,
  linkFieldBg: colors.white,
  linkFieldBorder: colors.semantic.violet.border,
  linkIconColor: colors.auth.accentPurple,

  // Submit button
  submitBtn: "#00875A",
  submitBtnText: colors.white,
};

export const DESIGNATIONS = [
  "Lecturer",
  "Senior Lecturer",
  "Assistant Professor",
  "Associate Professor",
  "Professor",
  "Adjunct Faculty",
];

export const DAYS_OF_WEEK = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
