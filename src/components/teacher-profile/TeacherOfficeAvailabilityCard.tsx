import React, { useCallback } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Linking } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";
import type { ConsultationSlotData } from "@/services/directory-service";
import { colors } from "@/theme/colors";
import { fontFamily, titleFontFamily } from "@/theme/typography";

export interface TeacherOfficeProfile {
  officeRoom?: string | null;
  dayOff?: string | null;
  consultationSlots?: ConsultationSlotData[] | unknown;
}

export interface TeacherOfficeAvailabilityCardProps {
  profile?: TeacherOfficeProfile | null;
  phoneNumber?: string | null;
}

const isConsultationSlotRecord = (
  slot: unknown,
): slot is ConsultationSlotData => {
  if (!slot || typeof slot !== "object") return false;
  const candidate = slot as ConsultationSlotData;
  return Boolean(candidate.day || candidate.days);
};

export const TeacherOfficeAvailabilityCard = React.memo(
  ({ profile, phoneNumber: rawPhoneNumber }: TeacherOfficeAvailabilityCardProps) => {
    const phoneNumber = rawPhoneNumber?.trim() || null;
    const officeRoomDisplay = profile?.officeRoom?.trim() || "Not specified";
    const dayOffDisplay = profile?.dayOff?.trim() || "None";

    const consultationList: Array<{ days: string; time: string }> =
      React.useMemo(() => {
        if (
          Array.isArray(profile?.consultationSlots) &&
          profile.consultationSlots.length > 0
        ) {
          return profile.consultationSlots
            .filter(isConsultationSlotRecord)
            .map((s) => {
              const days = s.days || s.day || "";
              let timeStr = "";
              if (s.time) {
                timeStr = s.time;
              } else if (s.startTime && s.endTime) {
                timeStr = `${s.startTime} – ${s.endTime}`;
              } else if (s.startTime) {
                timeStr = s.startTime;
              } else {
                timeStr = "Not specified";
              }
              return { days, time: timeStr };
            });
        }

        return [];
      }, [profile?.consultationSlots]);

    const handleCall = useCallback(() => {
      if (!phoneNumber) return;
      const cleanNumber = phoneNumber.replace(/[^0-9+]/g, "");
      if (!cleanNumber) {
        Toast.show({
          type: "error",
          text1: "Cannot place call",
          text2: "Phone number is not in a dialable format.",
        });
        return;
      }
      Linking.openURL(`tel:${cleanNumber}`).catch(() => {
        Toast.show({
          type: "error",
          text1: "Cannot place call",
          text2: "Unable to dial phone number on this device.",
        });
      });
    }, [phoneNumber]);

    const handleCopy = useCallback(async () => {
      if (!phoneNumber) return;
      try {
        await Clipboard.setStringAsync(phoneNumber);
        Toast.show({
          type: "success",
          text1: "Phone number copied",
          text2: phoneNumber,
        });
      } catch {
        Toast.show({
          type: "error",
          text1: "Copy failed",
          text2: "Could not copy phone number to clipboard.",
        });
      }
    }, [phoneNumber]);

    return (
      <View style={styles.cardContainer}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <View style={styles.iconBox}>
              <Feather
                name="clock"
                size={14}
                color={colors.semantic.emerald.accent}
              />
            </View>
            <Text style={styles.headerTitle}>OFFICE & AVAILABILITY</Text>
          </View>
        </View>

        <View style={styles.twoColRow}>
          <View style={styles.subCardBox}>
            <Text style={styles.subCardLabel}>OFFICE ROOM</Text>
            <Text style={styles.officeRoomValue} numberOfLines={1}>
              {officeRoomDisplay}
            </Text>
          </View>

          <View style={styles.subCardBox}>
            <Text style={styles.subCardLabel}>DAY OFF</Text>
            <Text style={styles.dayOffValue} numberOfLines={1}>
              {dayOffDisplay}
            </Text>
          </View>
        </View>

        <View style={styles.phoneCardBox}>
          <View style={styles.phoneLeft}>
            <View style={styles.phoneIconBox}>
              <Feather
                name="phone"
                size={14}
                color={colors.semantic.emerald.accent}
              />
            </View>
            <View style={styles.phoneTextContainer}>
              <Text style={styles.phoneLabel}>PHONE NUMBER</Text>
              <Text
                style={[
                  styles.phoneValue,
                  !phoneNumber && styles.phoneValuePlaceholder,
                ]}
                numberOfLines={1}
                ellipsizeMode="tail"
                adjustsFontSizeToFit={true}
                minimumFontScale={0.8}
              >
                {phoneNumber || "Not provided"}
              </Text>
            </View>
          </View>

          {Boolean(phoneNumber) && (
            <View style={styles.phoneActionsRow}>
              <TouchableOpacity
                style={styles.phoneActionBtnCopy}
                onPress={handleCopy}
                activeOpacity={0.7}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Copy phone number"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather
                  name="copy"
                  size={12}
                  color={colors.semantic.emerald.darker}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.phoneActionBtnCall}
                onPress={handleCall}
                activeOpacity={0.8}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Call phone number"
                hitSlop={{ top: 9, bottom: 9, left: 6, right: 6 }}
              >
                <Feather name="phone-call" size={11} color={colors.white} />
                <Text style={styles.phoneActionBtnCallText}>Call</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.consultationCardBox}>
          <Text style={styles.consultationTitle}>WEEKLY CONSULTATION HOURS</Text>
          {consultationList.length > 0 ? (
            consultationList.map((slot, index) => (
              <View
                key={`${slot.days}-${slot.time}-${index}`}
                style={[
                  styles.consultationRow,
                  index === consultationList.length - 1 &&
                    styles.lastConsultationRow,
                ]}
              >
                <Text style={styles.consultationDays}>{slot.days}</Text>
                <View style={styles.timePill}>
                  <Text style={styles.timePillText}>{slot.time}</Text>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptyConsultationBox}>
              <Text style={styles.emptyConsultationText}>
                No consultation hours scheduled
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: colors.semantic.emerald.softTint,
    borderWidth: 1.2,
    borderColor: colors.semantic.emerald.mintBorder,
    borderRadius: 24,
    padding: 18,
    marginBottom: 16,
    shadowColor: colors.semantic.emerald.accent,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: colors.semantic.emerald.soft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  headerTitle: {
    fontFamily,
    fontSize: 12,
    fontWeight: "800",
    color: colors.semantic.emerald.darkText,
    letterSpacing: 0.8,
  },
  twoColRow: {
    flexDirection: "row",
    gap: 12,
  },
  subCardBox: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.semantic.emerald.alpha15,
  },
  subCardLabel: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "700",
    color: colors.slate400,
    letterSpacing: 0.5,
  },
  officeRoomValue: {
    fontFamily: titleFontFamily,
    fontSize: 15,
    fontWeight: "800",
    color: colors.navyInk,
    marginVertical: 4,
  },
  dayOffValue: {
    fontFamily: titleFontFamily,
    fontSize: 15,
    fontWeight: "800",
    color: colors.semantic.red.solid,
    marginVertical: 4,
  },
  consultationCardBox: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
    marginTop: 12,
    borderWidth: 1,
    borderColor: colors.semantic.emerald.alpha15,
  },
  consultationTitle: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "700",
    color: colors.slate400,
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  consultationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
  },
  lastConsultationRow: {
    borderBottomWidth: 0,
    paddingBottom: 2,
  },
  consultationDays: {
    fontFamily,
    fontSize: 13,
    fontWeight: "700",
    color: colors.slate700,
    flexShrink: 1,
  },
  timePill: {
    backgroundColor: colors.semantic.emerald.soft,
    borderWidth: 1,
    borderColor: colors.semantic.emerald.mintBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  timePillText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: colors.semantic.emerald.darker,
  },
  phoneCardBox: {
    backgroundColor: colors.white,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: colors.semantic.emerald.alpha15,
  },
  phoneLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    minWidth: 0,
    marginRight: 8,
  },
  phoneIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.semantic.emerald.soft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 9,
    flexShrink: 0,
  },
  phoneTextContainer: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
  },
  phoneLabel: {
    fontFamily,
    fontSize: 10,
    fontWeight: "700",
    color: colors.slate400,
    letterSpacing: 0.5,
  },
  phoneValue: {
    fontFamily: titleFontFamily,
    fontSize: 13.5,
    fontWeight: "800",
    color: colors.navyInk,
    marginTop: 1,
  },
  phoneValuePlaceholder: {
    fontFamily,
    fontSize: 12.5,
    fontWeight: "600",
    color: colors.slate400,
  },
  phoneActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flexShrink: 0,
  },
  phoneActionBtnCopy: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.semantic.emerald.soft,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.semantic.emerald.mintBorder,
  },
  phoneActionBtnCall: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.semantic.emerald.darker,
    minHeight: 32,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
    shadowColor: colors.semantic.emerald.darker,
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.18,
    shadowRadius: 2.5,
    elevation: 2,
  },
  phoneActionBtnCallText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: colors.white,
  },
  emptyConsultationBox: {
    backgroundColor: colors.white,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.semantic.emerald.alpha15,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  emptyConsultationText: {
    fontFamily,
    fontSize: 12,
    color: colors.slate400,
    fontStyle: "italic",
    textAlign: "center",
  },
});
