import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { FontAwesome5, Feather } from "@expo/vector-icons";
import { handleOpenUrl } from "@/utils/academic-formatters";
import { sortQualifications } from "@/utils/qualification-order";
import { colors } from "@/theme/colors";
import { fontFamily, titleFontFamily } from "@/theme/typography";

export interface TeacherProfessionalProfile {
  expertiseFields?: string | string[] | null;
  academicQualifications?: unknown;
  linkedInUrl?: string | null;
  linkedinUrl?: string | null;
  personalWebsiteUrl?: string | null;
  websiteUrl?: string | null;
}

export interface TeacherProfessionalProfileCardProps {
  profile?: TeacherProfessionalProfile | null;
}

interface ParsedQualification {
  degree: string;
  details: string;
}

const isPlainRecord = (val: unknown): val is Record<string, unknown> =>
  Boolean(val) && typeof val === "object" && !Array.isArray(val);

const readNonEmptyString = (
  record: Record<string, unknown>,
  keys: string[],
): string | null => {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
    if (typeof value === "number" && Number.isFinite(value)) {
      return String(value);
    }
  }
  return null;
};

export const TeacherProfessionalProfileCard = React.memo(
  ({ profile }: TeacherProfessionalProfileCardProps) => {
    const expertiseList = React.useMemo(() => {
      const raw = profile?.expertiseFields;
      if (Array.isArray(raw) && raw.length > 0) {
        return raw.filter((s) => typeof s === "string" && s.trim().length > 0);
      }
      if (typeof raw === "string" && raw.trim().length > 0) {
        try {
          const parsed: unknown = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed.filter(
              (s): s is string => typeof s === "string" && s.trim().length > 0,
            );
          }
        } catch {}
        return raw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
      }
      return [];
    }, [profile?.expertiseFields]);

    const qualificationsList = React.useMemo<ParsedQualification[]>(() => {
      const raw = profile?.academicQualifications;
      if (!raw) return [];

      let data: unknown = raw;
      if (typeof raw === "string") {
        const trimmed = raw.trim();
        if (!trimmed) return [];
        try {
          data = JSON.parse(trimmed);
        } catch {
          const fromStr = trimmed
            .split(/[\n;]/)
            .map((line) => line.trim())
            .filter(Boolean)
            .map((line) => {
              const parts = line.split(/[-—–]/);
              if (parts.length >= 2) {
                return {
                  degree: parts[0].trim(),
                  details: parts.slice(1).join(" — ").trim(),
                };
              }
              return { degree: line, details: "" };
            });
          return sortQualifications(fromStr, (q) => q.degree, (q) => q.details);
        }
      }

      if (Array.isArray(data)) {
        const fromArr = data
          .map((q): ParsedQualification | null => {
            if (!q) return null;
            if (typeof q === "string") {
              const parts = q.split(/[-—–]/);
              if (parts.length >= 2) {
                return {
                  degree: parts[0].trim(),
                  details: parts.slice(1).join(" — ").trim(),
                };
              }
              return { degree: q.trim(), details: "" };
            }
            if (isPlainRecord(q)) {
              const degreeVal = readNonEmptyString(q, ["degree", "title"]);
              const fieldVal = readNonEmptyString(q, ["field"]);
              const degree =
                degreeVal || (fieldVal ? `Degree in ${fieldVal}` : "Degree");
              const detailsParts = [
                fieldVal && degreeVal && degreeVal !== fieldVal
                  ? fieldVal
                  : null,
                readNonEmptyString(q, [
                  "institution",
                  "institute",
                  "university",
                ]),
                readNonEmptyString(q, ["year", "passingYear"]),
                readNonEmptyString(q, ["honors", "grade"]),
              ].filter((part): part is string => Boolean(part));
              return {
                degree,
                details: detailsParts.join(" — "),
              };
            }
            return null;
          })
          .filter((item): item is ParsedQualification =>
            Boolean(item && item.degree),
          );

        return sortQualifications(fromArr, (q) => q.degree, (q) => q.details);
      }

      if (isPlainRecord(data)) {
        const fromObj = Object.entries(data)
          .map(([key, val]): ParsedQualification | null => {
            if (!key) return null;
            if (typeof val === "string") {
              return { degree: key.trim(), details: val.trim() };
            }
            if (isPlainRecord(val)) {
              const detailsParts = [
                readNonEmptyString(val, [
                  "institution",
                  "institute",
                  "university",
                ]),
                readNonEmptyString(val, ["year"]),
                readNonEmptyString(val, ["honors"]),
              ].filter((part): part is string => Boolean(part));
              return {
                degree: readNonEmptyString(val, ["degree"]) || key.trim(),
                details: detailsParts.join(" — "),
              };
            }
            return { degree: key.trim(), details: String(val) };
          })
          .filter((item): item is ParsedQualification =>
            Boolean(item && item.degree),
          );

        return sortQualifications(fromObj, (q) => q.degree, (q) => q.details);
      }

      return [];
    }, [profile?.academicQualifications]);

    const linkedInTarget = (
      profile?.linkedInUrl ||
      profile?.linkedinUrl ||
      ""
    ).trim();
    const portfolioTarget = (
      profile?.personalWebsiteUrl ||
      profile?.websiteUrl ||
      ""
    ).trim();

    return (
      <View style={styles.cardContainer}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <View style={styles.iconBox}>
              <FontAwesome5
                name="award"
                size={14}
                color={colors.semantic.violet.deep}
              />
            </View>
            <Text style={styles.headerTitle}>PROFESSIONAL PROFILE</Text>
          </View>
        </View>

        <Text style={styles.sectionSubtitle}>RESEARCH & EXPERTISE</Text>
        {expertiseList.length > 0 ? (
          <View style={styles.chipsWrap}>
            {expertiseList.map((item, index) => (
              <View key={`${item}-${index}`} style={styles.expertiseChip}>
                <Text style={styles.expertiseChipText}>{item}</Text>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.emptyCardBox}>
            <Text style={styles.emptyText}>No research areas specified</Text>
          </View>
        )}

        <Text style={[styles.sectionSubtitle, styles.qualificationsSubtitle]}>
          QUALIFICATIONS
        </Text>
        {qualificationsList.length > 0 ? (
          <View style={styles.streamlinedContainer}>
            {qualificationsList.map((qual, index) => {
              const isLast = index === qualificationsList.length - 1;
              return (
                <View
                  key={`${qual.degree}-${index}`}
                  style={styles.streamlinedRow}
                >
                  <View style={styles.timelineCol}>
                    <View style={styles.timelineDot}>
                      <FontAwesome5
                        name="graduation-cap"
                        size={10}
                        color={colors.semantic.violet.accent}
                      />
                    </View>
                    {!isLast && <View style={styles.timelineLine} />}
                  </View>

                  <View
                    style={[
                      styles.streamlinedContent,
                      !isLast && styles.streamlinedContentSpacing,
                    ]}
                  >
                    <Text style={styles.streamlinedDegree}>{qual.degree}</Text>
                    {Boolean(qual.details) && (
                      <Text style={styles.streamlinedDetails}>
                        {qual.details}
                      </Text>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <View style={styles.emptyCardBox}>
            <Text style={styles.emptyText}>No qualifications listed</Text>
          </View>
        )}

        {Boolean(linkedInTarget) && (
          <TouchableOpacity
            style={styles.linkCard}
            activeOpacity={0.8}
            onPress={() => handleOpenUrl(linkedInTarget)}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Open LinkedIn Profile"
          >
            <View style={styles.linkLeft}>
              <View style={styles.linkIconCircleLinkedIn}>
                <Feather
                  name="linkedin"
                  size={15}
                  color={colors.semantic.blue.linkedin}
                />
              </View>
              <Text style={styles.linkLabel}>LinkedIn Profile</Text>
            </View>
            <Feather name="external-link" size={15} color={colors.slate400} />
          </TouchableOpacity>
        )}

        {Boolean(portfolioTarget) && (
          <TouchableOpacity
            style={styles.linkCard}
            activeOpacity={0.8}
            onPress={() => handleOpenUrl(portfolioTarget)}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Open Academic Portfolio"
          >
            <View style={styles.linkLeft}>
              <View style={styles.linkIconCirclePortfolio}>
                <Feather
                  name="globe"
                  size={15}
                  color={colors.semantic.teal.solid}
                />
              </View>
              <Text style={styles.linkLabel}>Academic Portfolio</Text>
            </View>
            <Feather name="external-link" size={15} color={colors.slate400} />
          </TouchableOpacity>
        )}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: colors.semantic.violet.softTint,
    borderWidth: 1.2,
    borderColor: colors.semantic.violet.halo,
    borderRadius: 24,
    padding: 18,
    marginBottom: 16,
    shadowColor: colors.semantic.violet.deep,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: colors.auth.cornerPurple,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  headerTitle: {
    fontFamily: titleFontFamily,
    fontSize: 12,
    fontWeight: "800",
    color: colors.semantic.violet.deepest,
    letterSpacing: 0.8,
  },
  sectionSubtitle: {
    fontFamily,
    fontSize: 10.5,
    fontWeight: "700",
    color: colors.semantic.violet.deepest,
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  qualificationsSubtitle: {
    marginTop: 16,
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  expertiseChip: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.semantic.violet.halo,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  expertiseChipText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "700",
    color: colors.semantic.violet.deep,
  },
  streamlinedContainer: {
    backgroundColor: colors.white,
    borderRadius: 16,
    paddingTop: 16,
    paddingBottom: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.semantic.violet.border,
  },
  streamlinedRow: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  timelineCol: {
    alignItems: "center",
    width: 22,
    marginRight: 12,
  },
  timelineDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.semantic.violet.softTint,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.semantic.violet.halo,
  },
  timelineLine: {
    width: 1.5,
    flex: 1,
    backgroundColor: colors.semantic.violet.halo,
    marginVertical: 3,
  },
  streamlinedContent: {
    flex: 1,
    paddingTop: 1,
  },
  streamlinedContentSpacing: {
    paddingBottom: 14,
  },
  streamlinedDegree: {
    fontFamily: titleFontFamily,
    fontSize: 14,
    fontWeight: "700",
    color: colors.navyInk,
    lineHeight: 18,
    marginBottom: 2,
  },
  streamlinedDetails: {
    fontFamily,
    fontSize: 12,
    color: colors.slate500,
    fontWeight: "500",
    lineHeight: 17,
  },
  linkCard: {
    backgroundColor: colors.white,
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
    borderWidth: 1,
    borderColor: colors.semantic.violet.border,
  },
  linkLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  linkIconCircleLinkedIn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.semantic.blue.tint,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  linkIconCirclePortfolio: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.semantic.emerald.softTint,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  linkLabel: {
    fontFamily,
    fontSize: 13.5,
    fontWeight: "700",
    color: colors.navyInk,
  },
  emptyCardBox: {
    backgroundColor: colors.white,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.semantic.violet.border,
    borderStyle: "dashed",
  },
  emptyText: {
    fontFamily,
    fontSize: 12,
    color: colors.slate400,
    fontStyle: "italic",
    textAlign: "center",
  },
});
