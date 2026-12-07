import React from "react";
import { View, Text, ScrollView, TouchableOpacity, TextInput } from "react-native";
import { Feather } from "@expo/vector-icons";
import { ALUMNI_AUTHORING_LIMITS } from "@/features/alumni/alumni-authoring-logic";
import { BENTO } from "../constants";
import { alumniCsvModalStyles as styles } from "./alumni-csv-modal-styles";

export type CsvPreviewFilter = "ALL" | "VALID" | "ERROR";

interface AlumniCsvModalHeaderProps {
  activeTab: "FILE" | "PASTE";
  fileName: string | null;
  totalRows: number;
  validCount: number;
  errorCount: number;
  csvRawText: string;
  isImporting: boolean;
  headerError: string | null;
  exceedsBulkLimit: boolean;
  filterPreview: CsvPreviewFilter;
  onPickDocument: () => void;
  onUseSample: () => void;
  onCopyTemplate: () => void;
  onClear: () => void;
  onChangeCsvText: (text: string) => void;
  onFilterChange: (mode: CsvPreviewFilter) => void;
}

export const AlumniCsvModalHeader: React.FC<AlumniCsvModalHeaderProps> =
  React.memo(
    ({
      activeTab,
      fileName,
      totalRows,
      validCount,
      errorCount,
      csvRawText,
      isImporting,
      headerError,
      exceedsBulkLimit,
      filterPreview,
      onPickDocument,
      onUseSample,
      onCopyTemplate,
      onClear,
      onChangeCsvText,
      onFilterChange,
    }) => (
      <View>
        {activeTab === "FILE" ? (
          <View style={styles.uploadBoxContainer}>
            {fileName ? (
              <View style={styles.loadedFileCard}>
                <View style={styles.fileIconBox}>
                  <Feather name="check" size={20} color={BENTO.emerald} />
                </View>
                <View style={styles.fileDetails}>
                  <Text style={styles.loadedFileName} numberOfLines={1}>
                    {fileName}
                  </Text>
                  <Text style={styles.loadedFileMeta}>
                    {totalRows} data rows found
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={onClear}
                  disabled={isImporting}
                  style={[
                    styles.removeFileBtn,
                    isImporting && styles.disabledBtn,
                  ]}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isImporting }}
                  accessibilityLabel="Remove loaded CSV file"
                >
                  <Feather name="trash-2" size={16} color={BENTO.rose} />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.dropZone, isImporting && styles.disabledBtn]}
                onPress={onPickDocument}
                disabled={isImporting}
                activeOpacity={0.8}
                accessible={true}
                accessibilityRole="button"
                accessibilityState={{ disabled: isImporting }}
                accessibilityLabel="Select alumni CSV file"
              >
                <View style={styles.uploadIconCircle}>
                  <Feather name="upload-cloud" size={28} color={BENTO.navy} />
                </View>
                <Text style={styles.dropZoneTitle}>Select Alumni CSV File</Text>
                <Text style={styles.dropZoneSubtitle}>
                  Tap here to choose a .csv file (max 2 MB,{" "}
                  {ALUMNI_AUTHORING_LIMITS.bulkMaxRecords} rows)
                </Text>
                <View style={styles.chooseFileBtn}>
                  <Text style={styles.chooseFileBtnText}>Browse Files</Text>
                </View>
              </TouchableOpacity>
            )}

            <View style={styles.sampleStrip}>
              <TouchableOpacity
                style={[styles.sampleBtn, isImporting && styles.disabledBtn]}
                onPress={onUseSample}
                disabled={isImporting}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityState={{ disabled: isImporting }}
                accessibilityLabel="Load sample alumni CSV data"
              >
                <Feather
                  name="play"
                  size={13}
                  color={BENTO.navy}
                  style={styles.sampleBtnIcon}
                />
                <Text style={styles.sampleBtnText}>Load Sample Data</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.sampleBtn, isImporting && styles.disabledBtn]}
                onPress={onCopyTemplate}
                disabled={isImporting}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityState={{ disabled: isImporting }}
                accessibilityLabel="Copy sample CSV template"
              >
                <Feather
                  name="copy"
                  size={13}
                  color={BENTO.slate}
                  style={styles.sampleBtnIcon}
                />
                <Text style={styles.sampleBtnText}>Copy Template</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.pasteContainer}>
            <View style={styles.pasteHeaderRow}>
              <Text style={styles.pasteLabel}>PASTE RAW CSV DATA</Text>
              {csvRawText.length > 0 && !isImporting ? (
                <TouchableOpacity
                  onPress={onClear}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Clear pasted CSV data"
                >
                  <Text style={styles.pasteClearText}>Clear</Text>
                </TouchableOpacity>
              ) : null}
            </View>
            <ScrollView
              style={[styles.pasteInputWrap, isImporting && styles.disabledBtn]}
              nestedScrollEnabled={true}
              keyboardShouldPersistTaps="handled"
            >
              <TextInput
                style={styles.pasteInput}
                multiline={true}
                scrollEnabled={false}
                numberOfLines={6}
                value={csvRawText}
                onChangeText={onChangeCsvText}
                maxLength={ALUMNI_AUTHORING_LIMITS.csvMaxFileBytes}
                editable={!isImporting}
                placeholder="Paste CSV text here with headers: name,department,batch,graduationYear..."
                placeholderTextColor={BENTO.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                accessible={true}
                accessibilityLabel="Raw CSV text input"
              />
            </ScrollView>
          </View>
        )}

        {headerError ? (
          <View style={styles.alertBanner} accessibilityLiveRegion="polite">
            <Feather name="alert-triangle" size={16} color={BENTO.rose} />
            <Text style={styles.alertBannerText}>{headerError}</Text>
          </View>
        ) : null}

        {exceedsBulkLimit ? (
          <View
            style={[styles.alertBanner, styles.alertBannerWarning]}
            accessibilityLiveRegion="polite"
          >
            <Feather name="alert-circle" size={16} color={BENTO.amberDeep} />
            <Text
              style={[styles.alertBannerText, styles.alertBannerTextWarning]}
            >
              Found {validCount} valid rows, which exceeds the maximum{" "}
              {ALUMNI_AUTHORING_LIMITS.bulkMaxRecords} records per import.
            </Text>
          </View>
        ) : null}

        {totalRows > 0 ? (
          <View style={styles.previewSection}>
            <View style={styles.statsGrid}>
              <View style={styles.statBox}>
                <Text style={styles.statNumber}>{totalRows}</Text>
                <Text style={styles.statLabel}>TOTAL ROWS</Text>
              </View>
              <View style={[styles.statBox, styles.statBoxValid]}>
                <Text style={[styles.statNumber, styles.statNumberValid]}>
                  {validCount}
                </Text>
                <Text style={styles.statLabel}>READY</Text>
              </View>
              <View
                style={[styles.statBox, errorCount > 0 && styles.statBoxError]}
              >
                <Text
                  style={[
                    styles.statNumber,
                    {
                      color: errorCount > 0 ? BENTO.rose : BENTO.slateLight,
                    },
                  ]}
                >
                  {errorCount}
                </Text>
                <Text style={styles.statLabel}>ISSUES</Text>
              </View>
            </View>

            <View style={styles.previewFilterRow}>
              {(["ALL", "VALID", "ERROR"] as const).map((mode) => {
                const active = filterPreview === mode;
                const label =
                  mode === "ALL"
                    ? `All (${totalRows})`
                    : mode === "VALID"
                    ? `Valid (${validCount})`
                    : `Errors (${errorCount})`;
                return (
                  <TouchableOpacity
                    key={mode}
                    style={[
                      styles.previewFilterPill,
                      active && styles.previewFilterPillActive,
                    ]}
                    onPress={() => onFilterChange(mode)}
                    hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={`Filter preview: ${label}`}
                  >
                    <Text
                      style={[
                        styles.previewFilterText,
                        active && styles.previewFilterTextActive,
                      ]}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ) : null}
      </View>
    ),
  );
