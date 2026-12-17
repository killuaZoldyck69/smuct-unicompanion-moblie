import React from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import type { AppNotification } from "@/services/notification-service";
import { formatNotificationDateSafe } from "@/features/notifications/notification-logic";
import { NOTIFICATION_THEME, TYPE_ICONS } from "../constants";
import { styles } from "../styles";

interface NotificationCardProps {
  item: AppNotification;
  onPress: (item: AppNotification) => void;
}

export const NotificationCard = React.memo(function NotificationCard({
  item,
  onPress,
}: NotificationCardProps) {
  const isUnread = !item.readAt;
  const formattedTime = formatNotificationDateSafe(item.createdAt);
  const a11yTime = formattedTime ? ` Received ${formattedTime}.` : "";

  return (
    <View style={[styles.cardClip, isUnread && styles.unreadCardClip]}>
      <Pressable
        style={({ pressed }) => [
          styles.notificationCard,
          pressed && Platform.OS !== "android" && styles.pressedCard,
        ]}
        onPress={() => onPress(item)}
        android_ripple={{ color: NOTIFICATION_THEME.ripple }}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={`${isUnread ? "Unread notification: " : ""}${item.title}. ${item.body}${a11yTime}`}
        accessibilityHint="Opens notification details"
        accessibilityState={{ selected: isUnread }}
      >
        <View
          style={[styles.iconWrap, isUnread && styles.unreadIconWrap]}
          importantForAccessibility="no-hide-descendants"
        >
          <Feather
            name={TYPE_ICONS[item.type] ?? "bell"}
            size={18}
            color={
              isUnread
                ? NOTIFICATION_THEME.accent
                : NOTIFICATION_THEME.iconMuted
            }
          />
        </View>
        <View style={styles.copy}>
          <View style={styles.titleRow}>
            <Text style={styles.cardTitle} numberOfLines={2}>
              {item.title}
            </Text>
            {isUnread && (
              <View style={styles.unreadDot} accessible={false} />
            )}
          </View>
          <Text style={styles.body} numberOfLines={3}>
            {item.body}
          </Text>
          {formattedTime ? (
            <Text style={styles.timestamp}>{formattedTime}</Text>
          ) : null}
        </View>
        <Feather
          name="chevron-right"
          size={18}
          color={NOTIFICATION_THEME.chevron}
        />
      </Pressable>
    </View>
  );
});
