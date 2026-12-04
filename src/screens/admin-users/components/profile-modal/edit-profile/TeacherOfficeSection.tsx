import React from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import {
  ADMIN_USERS_MAX_OFFICE_ROOM_LENGTH,
  DAY_OFF_OPTIONS,
  fontFamily,
} from "../../../constants";
import { editModalStyles } from "./shared-styles";
import { EditableConsultationSlot } from "./teacher-profile-helpers";

interface TeacherOfficeSectionProps {
  officeRoom: string;
  onChangeOfficeRoom: (val: string) => void;
  dayOff: string;
  onSelectDayOff: (day: string) => void;
  consultationSlots: EditableConsultationSlot[];
  onOpenSlotModal: () => void;
  onRemoveSlot: (id: string) => void;
  isSaving: boolean;
}

export const TeacherOfficeSection = React.memo(
  ({
    officeRoom,
    onChangeOfficeRoom,
    dayOff,
    onSelectDayOff,
    consultationSlots,
    onOpenSlotModal,
    onRemoveSlot,
    isSaving,
  }: TeacherOfficeSectionProps) => {
    return (
      <View style={editModalStyles.card}>
        <View style={editModalStyles.cardHeader}>
          <View
            style={[
              editModalStyles.cardHeaderIcon,
              { backgroundColor: "#ECFDF5" },
            ]}
          >
            <Feather name="calendar" size={15} color="#047857" />
          </View>
          <Text style={[editModalStyles.cardTitle, { color: "#065F46" }]}>
            OFFICE & AVAILABILITY
          </Text>
        </View>

        <View style={editModalStyles.fieldGroup}>
          <Text style={editModalStyles.fieldLabel}>Office Room Number</Text>
          <View style={editModalStyles.inputWithIcon}>
            <Feather
              name="map-pin"
              size={15}
              color="#64748B"
              style={editModalStyles.inputIcon}
            />
            <TextInput
              style={editModalStyles.inputInner}
              value={officeRoom}
              onChangeText={onChangeOfficeRoom}
              placeholder="e.g. 1803"
              placeholderTextColor="#94A3B8"
              keyboardType="numeric"
              autoCorrect={false}
              maxLength={ADMIN_USERS_MAX_OFFICE_ROOM_LENGTH}
              editable={!isSaving}
            />
          </View>
        </View>

        <View style={editModalStyles.fieldGroup}>
          <View style={editModalStyles.fieldLabelRow}>
            <Text style={editModalStyles.fieldLabel}>Weekly Day Off</Text>
            {Boolean(dayOff) && (
              <TouchableOpacity
                onPress={() => onSelectDayOff("")}
                disabled={isSaving}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel="Clear day off"
              >
                <Text style={editModalStyles.clearBadgeText}>Clear</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={editModalStyles.chipsRow}>
            {DAY_OFF_OPTIONS.map((day) => {
              const isSelected = dayOff.toLowerCase() === day.toLowerCase();
              return (
                <TouchableOpacity
                  key={day}
                  style={[
                    editModalStyles.chip,
                    isSelected && localStyles.chipDayOffSelected,
                  ]}
                  disabled={isSaving}
                  hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`Day off ${day}`}
                  activeOpacity={0.8}
                  onPress={() => onSelectDayOff(isSelected ? "" : day)}
                >
                  <Text
                    style={[
                      editModalStyles.chipText,
                      isSelected && localStyles.chipDayOffTextSelected,
                    ]}
                  >
                    {day}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={localStyles.consultationCard}>
          <View style={localStyles.consultationHeaderRow}>
            <View style={localStyles.consultationTitleGroup}>
              <Feather name="clock" size={14} color="#047857" />
              <Text style={localStyles.consultationHeaderTitle}>
                CONSULTATION HOURS
              </Text>
            </View>
            <TouchableOpacity
              onPress={onOpenSlotModal}
              style={localStyles.addSlotBtn}
              disabled={isSaving}
              hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
              activeOpacity={0.7}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Add consultation slot"
            >
              <Feather name="plus" size={13} color="#065F46" />
              <Text style={localStyles.addSlotBtnText}>Add Slot</Text>
            </TouchableOpacity>
          </View>

          {consultationSlots.length === 0 ? (
            <TouchableOpacity
              onPress={onOpenSlotModal}
              style={localStyles.emptySlotContainer}
              disabled={isSaving}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Add consultation hours"
            >
              <Text style={localStyles.emptySlotText}>
                No consultation hours added yet. Tap to add.
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={localStyles.slotsList}>
              {consultationSlots.map((slot) => (
                <View key={slot.id} style={localStyles.slotChip}>
                  <View style={localStyles.slotDot} />
                  <Text style={localStyles.slotChipText} numberOfLines={1}>
                    {slot.day}: {slot.startTime} – {slot.endTime}
                  </Text>
                  <TouchableOpacity
                    onPress={() => onRemoveSlot(slot.id)}
                    disabled={isSaving}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    style={localStyles.slotRemoveBtn}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove slot for ${slot.day}`}
                  >
                    <Feather name="x" size={14} color="#047857" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>
      </View>
    );
  },
);

const localStyles = StyleSheet.create({
  chipDayOffSelected: {
    backgroundColor: "#ECFDF5",
    borderColor: "#10B981",
  },
  chipDayOffTextSelected: {
    fontFamily,
    color: "#047857",
    fontWeight: "700",
  },
  consultationCard: {
    backgroundColor: "#F0FDF8",
    borderWidth: 1.5,
    borderColor: "#A7F3D0",
    borderRadius: 14,
    padding: 14,
    marginTop: 4,
  },
  consultationHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  consultationTitleGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  consultationHeaderTitle: {
    fontFamily,
    fontSize: 11,
    fontWeight: "800",
    color: "#065F46",
    letterSpacing: 0.5,
  },
  addSlotBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#D1FAE5",
    minHeight: 32,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addSlotBtnText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: "#065F46",
  },
  emptySlotContainer: {
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#A7F3D0",
    borderRadius: 10,
    borderStyle: "dashed",
    backgroundColor: "#FFFFFF",
  },
  emptySlotText: {
    fontFamily,
    fontSize: 12.5,
    color: "#059669",
    fontStyle: "italic",
    fontWeight: "500",
  },
  slotsList: {
    gap: 8,
  },
  slotChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#86EFAC",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 8,
  },
  slotDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#10B981",
  },
  slotChipText: {
    fontFamily,
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: "#047857",
  },
  slotRemoveBtn: {
    padding: 2,
  },
});
