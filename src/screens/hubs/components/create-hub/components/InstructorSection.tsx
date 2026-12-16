import React, { useEffect, useState } from "react";
import { View, Text } from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { BENTO_THEME } from "../constants";
import SearchableTeacherSelect from "../../searchable-teacher-select";
import { styles } from "../styles";
import type { CreateHubCurrentUser } from "../types";

interface InstructorSectionProps {
  isVisible?: boolean;
  isCR: boolean;
  isTeacher: boolean;
  selectedTeacherId: string;
  currentUser?: CreateHubCurrentUser | null;
  onSelectTeacher: (id: string) => void;
}

export const InstructorSection = React.memo(function InstructorSection({
  isVisible = true,
  isCR,
  isTeacher,
  selectedTeacherId,
  currentUser,
  onSelectTeacher,
}: InstructorSectionProps) {
  const teacherProfile = currentUser?.teacherProfile as
    | { image?: string | null; name?: string | null; department?: string | null; user?: { image?: string | null } | null }
    | null
    | undefined;
  const teacherImage =
    teacherProfile?.image ||
    teacherProfile?.user?.image ||
    currentUser?.image ||
    null;
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [teacherImage]);

  // If CR, they must search and assign a faculty member
  if (isCR) {
    return (
      <View style={[styles.bentoCard, styles.purpleBentoCard]}>
        <View style={styles.cardHeaderRow}>
          <View
            style={[
              styles.cardHeaderIcon,
              { backgroundColor: BENTO_THEME.purpleHeaderBg },
            ]}
          >
            <Feather
              name="user-check"
              size={16}
              color={BENTO_THEME.purpleIcon}
            />
          </View>
          <View style={styles.cardHeaderTextGroup}>
            <Text style={styles.cardHeaderTitle}>Course Instructor</Text>
            <Text style={[styles.cardHeaderSub, { color: BENTO_THEME.purpleSub }]}>
              Assign a faculty member
            </Text>
          </View>
          <View
            style={[
              styles.requiredBadge,
              { backgroundColor: BENTO_THEME.purpleHeaderBg },
            ]}
          >
            <Text
              maxFontSizeMultiplier={1.2}
              style={[
                styles.requiredBadgeText,
                { color: BENTO_THEME.purpleIcon },
              ]}
            >
              ASSIGN
            </Text>
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: BENTO_THEME.purpleLabel }]}>
            SEARCH TEACHER
          </Text>
          <SearchableTeacherSelect
            isParentVisible={isVisible}
            selectedId={selectedTeacherId}
            onSelect={onSelectTeacher}
          />
        </View>
      </View>
    );
  }

  // If Teacher, they are the instructor
  if (isTeacher) {
    const teacherName =
      teacherProfile?.name || currentUser?.name || "You";
    const dept = teacherProfile?.department || "Faculty Member";

    return (
      <View style={[styles.bentoCard, styles.purpleBentoCard]}>
        <View style={styles.cardHeaderRow}>
          <View
            style={[
              styles.cardHeaderIcon,
              { backgroundColor: BENTO_THEME.purpleHeaderBg },
            ]}
          >
            <Feather
              name="user-check"
              size={16}
              color={BENTO_THEME.purpleIcon}
            />
          </View>
          <View style={styles.cardHeaderTextGroup}>
            <Text style={styles.cardHeaderTitle}>Course Instructor</Text>
            <Text style={[styles.cardHeaderSub, { color: BENTO_THEME.purpleSub }]}>
              Assigned to your profile
            </Text>
          </View>
        </View>

        <View style={styles.teacherSelfCard}>
          <View style={styles.teacherSelfAvatar}>
            {teacherImage && !imageError ? (
              <Image
                source={{ uri: teacherImage }}
                style={styles.teacherSelfAvatarImage}
                contentFit="cover"
                cachePolicy="memory-disk"
                onError={() => setImageError(true)}
                accessible={true}
                accessibilityLabel={`${teacherName}'s profile picture`}
              />
            ) : (
              <Feather name="user" size={18} color={BENTO_THEME.purpleIcon} />
            )}
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={styles.teacherSelfName}
            >
              {teacherName}
            </Text>
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={styles.teacherSelfSub}
            >
              {dept}
            </Text>
          </View>
          <Feather
            name="check-circle"
            size={18}
            color={colors.semantic.emerald.darker}
            importantForAccessibility="no"
          />
        </View>
      </View>
    );
  }

  return null;
});
