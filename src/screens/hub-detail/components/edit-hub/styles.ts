import { StyleSheet } from "react-native";
import {
  BENTO_THEME,
  BENTO_FONT_FAMILY,
} from "@/screens/hubs/components/create-hub";
import { colors } from "@/theme/colors";

export const editHubStyles = StyleSheet.create({
  // --- Modal Shell ---
  container: {
    flex: 1,
    backgroundColor: BENTO_THEME.canvas,
  },

  // --- Header ---
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: BENTO_THEME.borderSubtle,
    backgroundColor: BENTO_THEME.canvas,
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: BENTO_FONT_FAMILY,
    fontSize: 22,
    fontWeight: "800",
    color: BENTO_THEME.navy,
    letterSpacing: -0.4,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.white,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: BENTO_THEME.border,
    overflow: "hidden",
  },
  pressedOpacity: {
    opacity: 0.78,
  },

  // --- Scroll Content ---
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  scrollContentInner: {
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
  },
  subtitle: {
    fontFamily: BENTO_FONT_FAMILY,
    fontSize: 13,
    color: BENTO_THEME.slateMuted,
    lineHeight: 18,
    marginBottom: 14,
    paddingHorizontal: 4,
  },

  // --- Bento Cards ---
  bentoCard: {
    borderRadius: BENTO_THEME.cardRadius,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
    ...BENTO_THEME.shadow,
  },
  blueBentoCard: {
    backgroundColor: BENTO_THEME.blueCardBg,
    borderColor: BENTO_THEME.blueBorder,
  },
  mintBentoCard: {
    backgroundColor: BENTO_THEME.mintCardBg,
    borderColor: BENTO_THEME.mintBorder,
  },
  amberBentoCard: {
    backgroundColor: BENTO_THEME.amberCardBg,
    borderColor: BENTO_THEME.amberBorder,
  },
  roseBentoCard: {
    backgroundColor: BENTO_THEME.roseSoft,
    borderColor: BENTO_THEME.roseBorder,
    shadowOpacity: 0,
    elevation: 0,
  },

  // --- Card Header ---
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  cardHeaderPressable: {
    minHeight: 48,
    borderRadius: 12,
    overflow: "hidden",
    marginHorizontal: -4,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  cardHeaderRowCollapsed: {
    marginBottom: 0,
  },
  cardHeaderIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  cardHeaderTextGroup: {
    flex: 1,
    minWidth: 0,
  },
  cardHeaderRight: {
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    marginLeft: 10,
  },
  collapseChevronWrap: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  cardHeaderTitle: {
    fontFamily: BENTO_FONT_FAMILY,
    fontSize: 15,
    fontWeight: "700",
    color: BENTO_THEME.navy,
    letterSpacing: -0.1,
  },
  cardHeaderSub: {
    fontFamily: BENTO_FONT_FAMILY,
    fontSize: 11,
    fontWeight: "500",
    marginTop: 1,
    includeFontPadding: false,
  },
  statusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: BENTO_THEME.pillRadius,
  },
  statusBadgeText: {
    fontFamily: BENTO_FONT_FAMILY,
    fontSize: 9.5,
    lineHeight: 12,
    fontWeight: "700",
    letterSpacing: 0.5,
    includeFontPadding: false,
  },

  // --- Form Fields ---
  inputGroup: {
    marginBottom: 12,
  },
  inputLabel: {
    fontFamily: BENTO_FONT_FAMILY,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginBottom: 6,
    includeFontPadding: false,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    minHeight: 48,
    overflow: "hidden",
  },
  blueInputRow: {
    backgroundColor: colors.white,
    borderColor: BENTO_THEME.blueBorder,
  },
  mintInputRow: {
    backgroundColor: colors.white,
    borderColor: BENTO_THEME.mintBorder,
  },
  amberInputRow: {
    backgroundColor: colors.white,
    borderColor: BENTO_THEME.amberBorder,
  },
  roseInputRow: {
    backgroundColor: colors.white,
    borderColor: BENTO_THEME.roseBorder,
  },
  roseInputLabel: {
    color: colors.semantic.rose.darkText,
  },
  leadingIcon: {
    marginRight: 9,
  },
  textInput: {
    flex: 1,
    fontFamily: BENTO_FONT_FAMILY,
    fontSize: 13.5,
    fontWeight: "600",
    color: BENTO_THEME.navy,
    paddingVertical: 8,
    minHeight: 46,
    includeFontPadding: false,
  },
  clearBtn: {
    padding: 4,
    marginLeft: 4,
  },

  // --- Grid Layout ---
  grid: {
    flexDirection: "row",
    gap: 10,
  },
  gridStacked: {
    flexDirection: "column",
    gap: 0,
  },
  gridItem: {
    flex: 1,
    minWidth: 0,
    marginBottom: 12,
  },
  gridItemStacked: {
    flex: 0,
  },

  // --- Schedule Item Card (Amber) ---
  scheduleItemCard: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BENTO_THEME.amberBorder,
    padding: 12,
    marginBottom: 10,
  },
  scheduleItemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  scheduleBadge: {
    backgroundColor: BENTO_THEME.amberHeaderBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BENTO_THEME.pillRadius,
  },
  scheduleBadgeText: {
    fontFamily: BENTO_FONT_FAMILY,
    fontSize: 10,
    fontWeight: "700",
    color: BENTO_THEME.amberIcon,
    letterSpacing: 0.3,
    includeFontPadding: false,
  },
  deleteBtn: {
    padding: 4,
  },
  pickerText: {
    flex: 1,
    flexShrink: 1,
    fontFamily: BENTO_FONT_FAMILY,
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: "600",
    color: BENTO_THEME.navy,
    includeFontPadding: false,
  },
  pickerPlaceholderText: {
    color: BENTO_THEME.slateLight,
  },
  addScheduleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: BENTO_THEME.amberBorder,
    borderRadius: 12,
    paddingVertical: 10,
    marginTop: 2,
    gap: 6,
  },
  addScheduleBtnText: {
    fontFamily: BENTO_FONT_FAMILY,
    fontSize: 13,
    fontWeight: "700",
    color: BENTO_THEME.amberIcon,
  },

  // --- Helper Note ---
  helperRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: 2,
    paddingHorizontal: 2,
  },
  helperText: {
    flex: 1,
    fontFamily: BENTO_FONT_FAMILY,
    fontSize: 11.5,
    color: BENTO_THEME.slateMuted,
    lineHeight: 16,
  },

  // --- Exam Card (Rose) ---
  examCard: {
    backgroundColor: colors.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BENTO_THEME.roseBorder,
    padding: 12,
    marginBottom: 10,
  },
  examCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  examBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.red.softBorder,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BENTO_THEME.pillRadius,
  },
  examBadgeIcon: {
    marginRight: 5,
  },
  examBadgeText: {
    fontFamily: BENTO_FONT_FAMILY,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "700",
    color: colors.semantic.rose.darkText,
    letterSpacing: 0.3,
    includeFontPadding: false,
  },
  clearExamBtn: {
    minHeight: 48,
    minWidth: 48,
    justifyContent: "center",
    alignItems: "flex-end",
    paddingHorizontal: 6,
    borderRadius: 10,
    overflow: "hidden",
  },
  clearExamText: {
    fontFamily: BENTO_FONT_FAMILY,
    fontSize: 11.5,
    lineHeight: 15,
    fontWeight: "700",
    color: colors.semantic.rose.darkText,
    includeFontPadding: false,
  },
  roomFieldWrap: {
    marginBottom: 0,
  },
  submitErrorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.semantic.red.tint,
    borderColor: colors.semantic.red.border,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  submitErrorText: {
    flex: 1,
    fontFamily: BENTO_FONT_FAMILY,
    fontSize: 12.5,
    fontWeight: "600",
    color: colors.semantic.red.darkText,
    lineHeight: 17,
  },
  iosPickerWrap: {
    borderTopWidth: 1,
    borderTopColor: BENTO_THEME.borderSubtle,
    backgroundColor: BENTO_THEME.card,
  },
  iosPickerBar: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  iosPickerDoneBtn: {
    minHeight: 48,
    minWidth: 64,
    justifyContent: "center",
    alignItems: "flex-end",
    paddingHorizontal: 8,
    borderRadius: 10,
    overflow: "hidden",
  },
  iosPickerDoneText: {
    fontFamily: BENTO_FONT_FAMILY,
    fontSize: 15,
    fontWeight: "700",
    color: BENTO_THEME.navy,
    includeFontPadding: false,
  },

  // --- Footer Actions ---
  footer: {
    marginTop: 8,
    marginBottom: 16,
    gap: 10,
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 50,
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: colors.navyDeep,
    borderWidth: 1,
    borderColor: colors.navyDeep,
    borderRadius: 14,
  },
  saveBtnDisabled: {
    backgroundColor: colors.slate200,
    borderWidth: 1,
    borderColor: colors.slate300,
  },
  saveBtnText: {
    fontFamily: BENTO_FONT_FAMILY,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "700",
    color: colors.white,
    includeFontPadding: false,
  },
  saveBtnTextDisabled: {
    color: colors.slate600,
  },
  footerSecondaryRow: {
    flexDirection: "row",
    gap: 10,
  },
  resetBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: BENTO_THEME.border,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 10,
    overflow: "hidden",
  },
  resetBtnText: {
    fontFamily: BENTO_FONT_FAMILY,
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: "600",
    color: BENTO_THEME.slate,
    includeFontPadding: false,
  },
  cancelBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: BENTO_THEME.border,
    borderRadius: 14,
    paddingVertical: 12,
    overflow: "hidden",
  },
  cancelBtnText: {
    fontFamily: BENTO_FONT_FAMILY,
    fontSize: 13.5,
    lineHeight: 18,
    fontWeight: "600",
    color: BENTO_THEME.slate,
    includeFontPadding: false,
  },
});
