import { colors } from "@/theme/colors";
import { rounded, shadows } from "@/theme/layout";
import { fontFamily, titleFontFamily } from "@/theme/typography";

export { fontFamily, titleFontFamily };

export const BLOOD_THEME = {
  background: colors.homeBackground,
  deepNavy: colors.navyDeep,
  ink: colors.navyInk,
  slate800: colors.slate800,
  white: colors.white,
  whiteSoft: colors.whiteAlpha20,
  whiteGlass: colors.whiteAlpha92,
  neutralText: colors.onBackground,
  textBody: colors.slate700,
  textSecondary: colors.slate600,
  subtleText: colors.slate500,
  mutedIcon: colors.slate400,
  mutedTime: colors.slateMutedIcon,

  surfaceSubtle: colors.slate50,
  surfaceMuted: colors.slate100,
  borderInput: colors.slate200,
  borderStrong: colors.slate300,
  subtleBorder: colors.borderSubtle,
  borderCard: colors.borderCard,
  dividerNeutral: colors.navyAlpha05,
  navyAlpha06: colors.navyAlpha06,
  inkAlpha08: colors.inkAlpha08,
  mapSurface: colors.softNeutralSurface,
  mapBlock: colors.coolTint,
  mapOverlay: colors.homeBgAlpha85,
  scrim: colors.scrimDark,
  ripple: colors.inkAlpha08,

  crimson: colors.semantic.rose.deep,
  crimsonSolid: colors.semantic.rose.solid,
  crimsonAlert: colors.semantic.red.accent,
  crimsonHighlight: colors.semantic.red.accent,
  crimsonDeep: colors.semantic.red.deep,
  crimsonDarkText: colors.semantic.red.darkText,
  roseDarkText: colors.semantic.rose.darkText,
  roseBg: colors.semantic.rose.tint,
  roseWarmSurface: colors.semantic.rose.warmSurface,
  roseSoftSurface: colors.semantic.rose.softBorder,
  roseSoftBorder: colors.semantic.red.softBorder,
  roseBorder: colors.semantic.rose.border,
  roseStrongBorder: colors.semantic.red.light,
  roseAlpha08: colors.semantic.rose.alpha08,
  roseAlpha14: colors.semantic.rose.alpha14,
  roseAlpha20: colors.semantic.red.alpha20,
  roseAlpha22: colors.semantic.red.alpha22,

  emerald: colors.semantic.emerald.accent,
  emeraldSolid: colors.semantic.emerald.solid,
  emeraldSurface: colors.semantic.emerald.mintSurface,
  emeraldTint: colors.semantic.emerald.softTint,
  emeraldSoft: colors.semantic.emerald.soft,
  emeraldBorder: colors.semantic.emerald.mintBorder,
  emeraldStrongBorder: colors.semantic.emerald.mintBorderStrong,
  emeraldAlpha15: colors.semantic.emerald.alpha15,

  blueTint: colors.semantic.blue.tint,
  blueSoft: colors.semantic.blue.soft,
  blueBorder: colors.semantic.blue.border,
  blueAccent: colors.semantic.blue.accent,
  blueDarker: colors.semantic.blue.darker,
  blueAlpha20: colors.semantic.blue.alpha20,

  amberTint: colors.semantic.amber.tint,
  amberBorder: colors.semantic.amber.border,
  amberSolid: colors.semantic.amber.solid,
  amberDeep: colors.semantic.amber.deep,
  amberDarkText: colors.semantic.amber.darkText,

  orangeSolid: colors.semantic.orange.solid,

  errorTint: colors.semantic.red.tint,
  errorBorder: colors.semantic.red.border,

  cardRadius: 24,
  pillRadius: rounded.full,
  contentMaxWidth: 780,

  shadow: {
    ...shadows.level1,
    shadowColor: colors.black,
    shadowRadius: 20,
    elevation: 2,
  },
  urgentShadow: {
    shadowColor: colors.semantic.rose.solid,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 3,
  },
  fabShadow: {
    shadowColor: colors.semantic.rose.deep,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 6,
  },
  heroShadow: {
    shadowColor: colors.navyDeep,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 28,
    elevation: 6,
  },
} as const;

export const BLOOD_GROUPS = [
  { label: "A+", value: "A_POSITIVE" },
  { label: "A-", value: "A_NEGATIVE" },
  { label: "B+", value: "B_POSITIVE" },
  { label: "B-", value: "B_NEGATIVE" },
  { label: "O+", value: "O_POSITIVE" },
  { label: "O-", value: "O_NEGATIVE" },
  { label: "AB+", value: "AB_POSITIVE" },
  { label: "AB-", value: "AB_NEGATIVE" },
] as const;

export const URGENCY_LEVELS = ["High", "Medium", "Standard"] as const;

export const DEFAULT_BLOOD_FILTERS = {
  urgency: "ALL",
  status: "ACTIVE",
  bloodGroup: "ALL",
  myPostsOnly: false,
} as const;

export type BloodFilterType = "URGENT" | "ALL" | "FULFILLED";

export interface BloodFeedCounts {
  urgent: number;
  active: number;
  fulfilled: number;
  total: number;
}

export interface HospitalLocationItem {
  name: string;
  area: string;
  latitude: number;
  longitude: number;
  address: string;
}

export const POPULAR_HOSPITALS: HospitalLocationItem[] = [
  {
    name: "Marine Health Care",
    area: "Khilkhet, Dhaka",
    latitude: 23.8298,
    longitude: 90.4215,
    address: "House 12, Road 4, Nikunja-2, Khilkhet, Dhaka",
  },
  {
    name: "Uttara Adhunik Medical College Hospital",
    area: "Uttara Sector 9",
    latitude: 23.8748,
    longitude: 90.3967,
    address: "House 34, Road 4, Sector 9, Uttara, Dhaka",
  },
  {
    name: "Kuwait Bangladesh Friendship Hospital",
    area: "Uttara Sector 6",
    latitude: 23.8647,
    longitude: 90.4042,
    address: "Issha Kha Avenue, Sector 6, Uttara, Dhaka",
  },
  {
    name: "Kurmitola General Hospital",
    area: "Dhaka Cantonment",
    latitude: 23.8193,
    longitude: 90.4103,
    address: "Airport Road, Dhaka Cantonment, Dhaka",
  },
  {
    name: "Dhaka Medical College Hospital (DMCH)",
    area: "Bakshibazar",
    latitude: 23.7258,
    longitude: 90.3976,
    address: "Secretariat Road, Bakshibazar, Dhaka",
  },
  {
    name: "Evercare Hospital Dhaka",
    area: "Bashundhara R/A",
    latitude: 23.8103,
    longitude: 90.4312,
    address: "Plot 81, Block E, Bashundhara R/A, Dhaka",
  },
  {
    name: "Square Hospital",
    area: "Panthapath",
    latitude: 23.7533,
    longitude: 90.3816,
    address: "18/F Bir Uttam Qazi Nuruzzaman Sarak, Panthapath, Dhaka",
  },
  {
    name: "United Hospital",
    area: "Gulshan-2",
    latitude: 23.8051,
    longitude: 90.4158,
    address: "Plot 15, Road 71, Gulshan-2, Dhaka",
  },
  {
    name: "Shaheed Suhrawardy Medical College Hospital",
    area: "Sher-e-Bangla Nagar",
    latitude: 23.7699,
    longitude: 90.3712,
    address: "Mirpur Road, Sher-e-Bangla Nagar, Dhaka",
  },
  {
    name: "BSMMU (PG Hospital)",
    area: "Shahbagh",
    latitude: 23.7389,
    longitude: 90.3948,
    address: "Shahbagh, Dhaka",
  },
  {
    name: "LabAid Specialized Hospital",
    area: "Dhanmondi",
    latitude: 23.7423,
    longitude: 90.3826,
    address: "House 06, Road 04, Dhanmondi, Dhaka",
  },
  {
    name: "Ibn Sina Medical College Hospital",
    area: "Kallyanpur",
    latitude: 23.7806,
    longitude: 90.3582,
    address: "1/1 B, Kallyanpur, Mirpur Road, Dhaka",
  },
  {
    name: "National Institute of Cardiovascular Diseases (NICVD)",
    area: "Sher-e-Bangla Nagar",
    latitude: 23.7712,
    longitude: 90.3701,
    address: "Sher-e-Bangla Nagar, Dhaka",
  },
];

export interface NewBloodPostForm {
  patientName: string;
  patientCondition: string;
  details?: string;
  bloodGroup: string;
  bagsNeeded: number;
  location: string;
  urgency: string;
  contactPhone: string;
  hospitalName?: string;
  hospitalAddress?: string;
  floor?: string;
  ward?: string;
  bed?: string;
  additionalLocationNotes?: string;
  latitude?: number;
  longitude?: number;
}
