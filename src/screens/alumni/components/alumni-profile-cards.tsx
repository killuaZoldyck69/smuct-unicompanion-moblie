import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";
import { BENTO } from "../constants";
import { AlumniItem } from "../types";
import { openSafeLink } from "../utils";
import { alumniProfileModalStyles as styles } from "./alumni-profile-modal-styles";

interface AlumniProfileCardsProps {
  alumni: AlumniItem;
  batchYearText: string;
  role: string;
}

export const AlumniProfileCards: React.FC<AlumniProfileCardsProps> = React.memo(
  ({ alumni, batchYearText, role }) => {
    const company = alumni.currentCompany;
    const linkedIn = alumni.linkedInUrl;

    return (
      <>
        <View style={styles.bentoCard}>
          <View style={styles.cardHeader}>
            <View style={[styles.cardIconBox, { backgroundColor: BENTO.blueBg }]}>
              <Feather name="award" size={14} color={BENTO.blueText} />
            </View>
            <Text style={styles.cardTitle}>ACADEMIC CREDENTIALS</Text>
          </View>

          {Boolean(alumni.studentId) && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Student ID</Text>
              <Text style={[styles.infoValue, styles.monoValue]}>
                {alumni.studentId}
              </Text>
            </View>
          )}

          {Boolean(alumni.degree) && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Degree Program</Text>
              <Text style={styles.infoValue}>{alumni.degree}</Text>
            </View>
          )}

          {Boolean(alumni.department) && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Department</Text>
              <Text style={styles.infoValue}>{alumni.department}</Text>
            </View>
          )}

          <View style={[styles.infoRow, styles.lastRow]}>
            <Text style={styles.infoLabel}>Batch & Year</Text>
            <Text style={styles.infoValue}>{batchYearText}</Text>
          </View>
        </View>

        {Boolean(company || role) && (
          <View style={styles.bentoCard}>
            <View style={styles.cardHeader}>
              <View
                style={[styles.cardIconBox, { backgroundColor: BENTO.amberBg }]}
              >
                <Feather name="briefcase" size={14} color={BENTO.amber} />
              </View>
              <Text style={styles.cardTitle}>CAREER & INDUSTRY</Text>
            </View>

            {Boolean(company) && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Company</Text>
                <Text style={styles.infoValue}>{company}</Text>
              </View>
            )}

            {Boolean(role) && (
              <View style={[styles.infoRow, styles.lastRow]}>
                <Text style={styles.infoLabel}>Designation / Role</Text>
                <Text style={styles.infoValue}>{role}</Text>
              </View>
            )}
          </View>
        )}

        {Boolean(
          alumni.email ||
            alumni.phone ||
            linkedIn ||
            alumni.personalWebsiteUrl,
        ) && (
          <View style={styles.bentoCard}>
            <View style={styles.cardHeader}>
              <View
                style={[styles.cardIconBox, { backgroundColor: BENTO.greenBg }]}
              >
                <Feather name="globe" size={14} color={BENTO.greenText} />
              </View>
              <Text style={styles.cardTitle}>CONTACT & CONNECTIVITY</Text>
            </View>

            {Boolean(alumni.phone) && (
              <TouchableOpacity
                style={styles.infoInteractiveRow}
                onPress={() => openSafeLink(`tel:${alumni.phone}`)}
                activeOpacity={0.7}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Call ${alumni.phone}`}
              >
                <View style={styles.interactiveLabelGroup}>
                  <Feather
                    name="phone"
                    size={13}
                    color={BENTO.emerald}
                    style={styles.rowLeadingIcon}
                  />
                  <Text style={styles.infoLabel}>Phone</Text>
                </View>
                <View style={styles.interactiveValueGroup}>
                  <Text style={styles.interactiveLinkText}>{alumni.phone}</Text>
                  <Feather
                    name="arrow-up-right"
                    size={13}
                    color={BENTO.emerald}
                    style={styles.rowTrailingIcon}
                  />
                </View>
              </TouchableOpacity>
            )}

            {Boolean(alumni.email) && (
              <TouchableOpacity
                style={styles.infoInteractiveRow}
                onPress={() => openSafeLink(`mailto:${alumni.email}`)}
                activeOpacity={0.7}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Email ${alumni.email}`}
              >
                <View style={styles.interactiveLabelGroup}>
                  <Feather
                    name="mail"
                    size={13}
                    color={BENTO.blueText}
                    style={styles.rowLeadingIcon}
                  />
                  <Text style={styles.infoLabel}>Email</Text>
                </View>
                <View style={styles.interactiveValueGroup}>
                  <Text
                    style={[
                      styles.interactiveLinkText,
                      { color: BENTO.blueText },
                    ]}
                    numberOfLines={1}
                  >
                    {alumni.email}
                  </Text>
                  <Feather
                    name="arrow-up-right"
                    size={13}
                    color={BENTO.blueText}
                    style={styles.rowTrailingIcon}
                  />
                </View>
              </TouchableOpacity>
            )}

            {Boolean(linkedIn) && (
              <TouchableOpacity
                style={styles.infoInteractiveRow}
                onPress={() => openSafeLink(linkedIn)}
                activeOpacity={0.7}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Open LinkedIn profile"
              >
                <View style={styles.interactiveLabelGroup}>
                  <Feather
                    name="share-2"
                    size={13}
                    color={BENTO.linkedin}
                    style={styles.rowLeadingIcon}
                  />
                  <Text style={styles.infoLabel}>LinkedIn</Text>
                </View>
                <View style={styles.interactiveValueGroup}>
                  <Text
                    style={[
                      styles.interactiveLinkText,
                      { color: BENTO.linkedin },
                    ]}
                    numberOfLines={1}
                  >
                    View Profile
                  </Text>
                  <Feather
                    name="external-link"
                    size={13}
                    color={BENTO.linkedin}
                    style={styles.rowTrailingIcon}
                  />
                </View>
              </TouchableOpacity>
            )}

            {Boolean(alumni.personalWebsiteUrl) && (
              <TouchableOpacity
                style={[styles.infoInteractiveRow, styles.lastRow]}
                onPress={() => openSafeLink(alumni.personalWebsiteUrl)}
                activeOpacity={0.7}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Open personal website"
              >
                <View style={styles.interactiveLabelGroup}>
                  <Feather
                    name="link"
                    size={13}
                    color={BENTO.purple}
                    style={styles.rowLeadingIcon}
                  />
                  <Text style={styles.infoLabel}>Website</Text>
                </View>
                <View style={styles.interactiveValueGroup}>
                  <Text
                    style={[
                      styles.interactiveLinkText,
                      { color: BENTO.purple },
                    ]}
                    numberOfLines={1}
                  >
                    {alumni.personalWebsiteUrl}
                  </Text>
                  <Feather
                    name="external-link"
                    size={13}
                    color={BENTO.purple}
                    style={styles.rowTrailingIcon}
                  />
                </View>
              </TouchableOpacity>
            )}
          </View>
        )}

        {alumni.skills && alumni.skills.length > 0 && (
          <View style={styles.bentoCard}>
            <View style={styles.cardHeader}>
              <View
                style={[styles.cardIconBox, { backgroundColor: BENTO.pinkBg }]}
              >
                <Feather name="tag" size={14} color={BENTO.pinkText} />
              </View>
              <Text style={styles.cardTitle}>SKILLS & EXPERTISE</Text>
            </View>

            <View style={styles.skillsWrapper}>
              {alumni.skills.map((skill, index) => (
                <View key={`${skill}-${index}`} style={styles.skillChip}>
                  <Text style={styles.skillChipText}>{skill}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </>
    );
  },
);
