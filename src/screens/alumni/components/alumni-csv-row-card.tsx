import React from "react";
import { View, Text } from "react-native";
import { Feather } from "@expo/vector-icons";
import { ParsedAlumniCsvRow } from "@/features/alumni/alumni-authoring-logic";
import { BENTO } from "../constants";
import { alumniCsvModalStyles as styles } from "./alumni-csv-modal-styles";

interface AlumniCsvRowCardProps {
  row: ParsedAlumniCsvRow;
}

export const AlumniCsvRowCard: React.FC<AlumniCsvRowCardProps> = React.memo(
  ({ row }) => {
    const isValid = row.status === "VALID";
    const isDup = row.status === "DUPLICATE";

    return (
      <View
        style={[
          styles.rowCard,
          isValid
            ? styles.rowCardValid
            : isDup
            ? styles.rowCardDup
            : styles.rowCardError,
        ]}
      >
        <View style={styles.rowCardHeader}>
          <View style={styles.rowNumberPill}>
            <Text style={styles.rowNumberText}>Row {row.rowNumber}</Text>
          </View>
          <Text style={styles.rowNameText} numberOfLines={1}>
            {row.preview.name || "(Unnamed)"}
          </Text>

          <View
            style={[
              styles.rowStatusBadge,
              isValid
                ? styles.statusBadgeValid
                : isDup
                ? styles.statusBadgeDup
                : styles.statusBadgeError,
            ]}
          >
            <Feather
              name={isValid ? "check" : isDup ? "copy" : "alert-circle"}
              size={11}
              color={isValid ? BENTO.emerald : isDup ? BENTO.amber : BENTO.rose}
              style={styles.rowStatusIcon}
            />
            <Text
              style={[
                styles.rowStatusText,
                isValid
                  ? styles.statusTextValid
                  : isDup
                  ? styles.statusTextDup
                  : styles.statusTextError,
              ]}
            >
              {row.status}
            </Text>
          </View>
        </View>

        <Text style={styles.rowMetaSnippet} numberOfLines={1}>
          {[
            row.preview.studentId ? `ID: ${row.preview.studentId}` : null,
            row.preview.department || null,
            row.preview.batch || null,
            row.preview.graduationYear
              ? `Class of ${row.preview.graduationYear}`
              : null,
            row.preview.currentCompany || null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </Text>

        {row.errors.length > 0 ? (
          <View style={styles.rowErrorsBox}>
            {row.errors.map((err, eIdx) => (
              <View key={`${row.rowNumber}-${eIdx}-${err}`} style={styles.errorBullet}>
                <Feather
                  name="x"
                  size={11}
                  color={isDup ? BENTO.amber : BENTO.rose}
                  style={styles.errorBulletIcon}
                />
                <Text
                  style={[
                    styles.errorBulletText,
                    isDup
                      ? styles.errorBulletTextDup
                      : styles.errorBulletTextError,
                  ]}
                >
                  {err}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    );
  },
);
