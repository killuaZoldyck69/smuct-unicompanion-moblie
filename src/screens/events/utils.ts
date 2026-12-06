import { Share } from "react-native";
import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";
import { CampusEventItem } from "@/services/event-service";
import {
  extractPlainTextForEventCopyShare,
  formatEventDateInDhaka,
  formatEventFullDateInDhaka,
  formatEventTimeInDhaka,
  getEventDateComponentsInDhaka,
} from "@/features/events/event-logic";

export const formatEventDate = (
  dateStr: string | undefined,
  style: "short" | "longWithWeekday" = "short",
): string => formatEventDateInDhaka(dateStr, style);

export const formatEventFullDate = (
  dateStr: string | undefined,
): { dayMonthYear: string; weekdayText: string } =>
  formatEventFullDateInDhaka(dateStr);

export const getEventDateComponents = (dateStr: string | undefined) =>
  getEventDateComponentsInDhaka(dateStr);

export const formatEventTime = (dateStr: string | undefined): string =>
  formatEventTimeInDhaka(dateStr);

export const stripHtmlToPlainText = extractPlainTextForEventCopyShare;

export const safeShareEvent = async (event: CampusEventItem): Promise<void> => {
  try {
    const dateStr = event.eventDate || event.createdAt;
    const formattedDate = formatEventDate(dateStr, "longWithWeekday");
    const formattedTime = formatEventTime(dateStr);
    const cleanDesc = stripHtmlToPlainText(event.description);

    const message = `🎉 ${event.title}\n\n📅 Date: ${formattedDate}\n🕒 Time: ${formattedTime}\n📍 Venue: ${
      event.location || "Permanent Campus"
    }${cleanDesc ? `\n\n${cleanDesc}` : ""}\n\nShared via SMUCT UniCompanion`;

    await Share.share({ message });
  } catch {
    Toast.show({
      type: "error",
      text1: "Sharing Failed",
      text2: "Unable to open system share dialog.",
    });
  }
};

export const safeCopyEvent = async (event: CampusEventItem): Promise<void> => {
  try {
    const dateStr = event.eventDate || event.createdAt;
    const formattedDate = formatEventDate(dateStr);
    const formattedTime = formatEventTime(dateStr);
    const cleanDesc = stripHtmlToPlainText(event.description);

    await Clipboard.setStringAsync(
      `${event.title} - ${formattedDate} at ${formattedTime}, ${
        event.location || "Campus"
      }${cleanDesc ? `\n\n${cleanDesc}` : ""}`,
    );
    Toast.show({
      type: "success",
      text1: "Event Details Copied",
      text2: "Information copied to clipboard.",
    });
  } catch {
    Toast.show({
      type: "error",
      text1: "Copy Failed",
      text2: "Unable to copy information to clipboard.",
    });
  }
};
