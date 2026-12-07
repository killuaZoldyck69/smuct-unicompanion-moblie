import React, {
  useState,
  useMemo,
  useEffect,
  useCallback,
  useRef,
} from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as Clipboard from "expo-clipboard";
import Toast from "react-native-toast-message";
import { toastConfig } from "@/components/ui/toast-config";
import {
  ModalKeyboardAvoidingView,
  useSoftKeyboardOpen,
} from "@/components/ui/modal-keyboard-avoider";
import {
  ALUMNI_AUTHORING_LIMITS,
  SAMPLE_ALUMNI_CSV,
  ParsedAlumniCsvRow,
  getUtf8ByteLength,
  isAllowedCsvFile,
  parseAlumniCsv,
} from "@/features/alumni/alumni-authoring-logic";
import { extractAlumniApiErrorMessage } from "@/features/alumni/alumni-logic";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { BENTO } from "../constants";
import { CreateAlumniInput } from "../types";
import {
  AlumniCsvModalHeader,
  CsvPreviewFilter,
} from "./alumni-csv-modal-header";
import { AlumniCsvRowCard } from "./alumni-csv-row-card";
import { alumniCsvModalStyles as styles } from "./alumni-csv-modal-styles";

interface AlumniCsvModalProps {
  visible: boolean;
  isImporting: boolean;
  onImport: (records: CreateAlumniInput[]) => void;
  onClose: () => void;
}

const csvRowKeyExtractor = (item: ParsedAlumniCsvRow) => `row-${item.rowNumber}`;

async function readCsvUriText(uri: string): Promise<string> {
  const resp = await fetch(uri);
  if (!resp.ok) {
    throw new Error("Could not read selected file.");
  }
  return resp.text();
}

export const AlumniCsvModal: React.FC<AlumniCsvModalProps> = React.memo(
  ({ visible, isImporting, onImport, onClose }) => {
    const insets = useSafeAreaInsets();
    const { height: windowHeight } = useWindowDimensions();
    const syncedVisible = useStatusBarSyncedModalVisible(visible);
    useModalStatusBar(visible, "light-content", "dark-content");
    const isKeyboardOpen = useSoftKeyboardOpen(visible);

    const visibleRef = useRef(visible);
    const isPickingRef = useRef(false);
    visibleRef.current = visible;

    const [fileName, setFileName] = useState<string | null>(null);
    const [csvRawText, setCsvRawText] = useState("");
    const [activeTab, setActiveTab] = useState<"FILE" | "PASTE">("FILE");
    const [filterPreview, setFilterPreview] =
      useState<CsvPreviewFilter>("ALL");

    // Reset on open so slide-out close animation never flashes empty drop-zone
    useEffect(() => {
      if (!visible) return;
      setFileName(null);
      setCsvRawText("");
      setActiveTab("FILE");
      setFilterPreview("ALL");
    }, [visible]);

    const handleRequestClose = useCallback(() => {
      if (!isImporting) {
        onClose();
      }
    }, [isImporting, onClose]);

    const handleClear = useCallback(() => {
      if (isImporting) return;
      setFileName(null);
      setCsvRawText("");
      setFilterPreview("ALL");
    }, [isImporting]);

    const handleChangeCsvText = useCallback((text: string) => {
      setFileName(text.trim() ? "pasted_data.csv" : null);
      setCsvRawText(text);
    }, []);

    const handlePickDocument = useCallback(async () => {
      if (isImporting || isPickingRef.current) return;
      isPickingRef.current = true;
      try {
        const res = await DocumentPicker.getDocumentAsync({
          type: [
            "text/csv",
            "text/comma-separated-values",
            "application/csv",
            "application/vnd.ms-excel",
            "text/plain",
          ],
          copyToCacheDirectory: true,
        });

        if (
          !visibleRef.current ||
          res.canceled ||
          !res.assets ||
          res.assets.length === 0
        ) {
          return;
        }

        const file = res.assets[0];
        if (!isAllowedCsvFile(file.name, file.mimeType)) {
          Toast.show({
            type: "error",
            text1: "Invalid File Format",
            text2: "Please select a valid .csv file.",
          });
          return;
        }

        if (
          typeof file.size === "number" &&
          file.size > ALUMNI_AUTHORING_LIMITS.csvMaxFileBytes
        ) {
          Toast.show({
            type: "error",
            text1: "File Too Large",
            text2: "CSV file must not exceed 2 MB.",
          });
          return;
        }

        let textContent = "";
        if (file.file && typeof file.file.text === "function") {
          textContent = await file.file.text();
        } else if (file.uri) {
          textContent = await readCsvUriText(file.uri);
        }

        if (!visibleRef.current) return;

        if (
          getUtf8ByteLength(textContent) >
          ALUMNI_AUTHORING_LIMITS.csvMaxFileBytes
        ) {
          Toast.show({
            type: "error",
            text1: "File Too Large",
            text2: "CSV content exceeds the 2 MB limit.",
          });
          return;
        }

        setFileName(file.name || "import.csv");
        setCsvRawText(textContent);
        setFilterPreview("ALL");
        Toast.show({
          type: "success",
          text1: "CSV File Loaded",
          text2: `${file.name || "File"} ready for preview and validation`,
        });
      } catch (err: unknown) {
        if (!visibleRef.current) return;
        Toast.show({
          type: "error",
          text1: "File Read Error",
          text2: extractAlumniApiErrorMessage(err, "Could not read CSV file."),
        });
      } finally {
        isPickingRef.current = false;
      }
    }, [isImporting]);

    const handleCopyTemplate = useCallback(async () => {
      if (isImporting) return;
      try {
        await Clipboard.setStringAsync(SAMPLE_ALUMNI_CSV);
        Toast.show({
          type: "success",
          text1: "Template Copied",
          text2: "Sample CSV template copied to clipboard",
        });
      } catch (err: unknown) {
        Toast.show({
          type: "error",
          text1: "Copy Failed",
          text2: extractAlumniApiErrorMessage(
            err,
            "Could not copy template to clipboard.",
          ),
        });
      }
    }, [isImporting]);

    const handleUseSample = useCallback(() => {
      if (isImporting) return;
      setFileName("sample_alumni.csv");
      setCsvRawText(SAMPLE_ALUMNI_CSV);
      setFilterPreview("ALL");
      Toast.show({
        type: "info",
        text1: "Sample CSV Loaded",
        text2: "Sample data loaded into preview",
      });
    }, [isImporting]);

    const parseResult = useMemo(() => parseAlumniCsv(csvRawText), [csvRawText]);
    const parsedRows = parseResult.rows;

    const filteredDisplayRows = useMemo(() => {
      if (filterPreview === "VALID") {
        return parsedRows.filter((r) => r.status === "VALID");
      }
      if (filterPreview === "ERROR") {
        return parsedRows.filter(
          (r) => r.status === "ERROR" || r.status === "DUPLICATE",
        );
      }
      return parsedRows;
    }, [parsedRows, filterPreview]);

    const handleConfirmImport = useCallback(() => {
      if (isImporting) return;
      if (parseResult.validCount === 0) {
        Toast.show({
          type: "error",
          text1: "No Valid Records",
          text2: "Fix errors in your CSV before confirming import",
        });
        return;
      }
      if (parseResult.exceedsBulkLimit) {
        Toast.show({
          type: "error",
          text1: "Bulk Limit Exceeded",
          text2: `Maximum ${ALUMNI_AUTHORING_LIMITS.bulkMaxRecords} valid alumni allowed per import.`,
        });
        return;
      }

      const records = parsedRows
        .filter((r) => r.status === "VALID" && r.data !== null)
        .map((r) => r.data as CreateAlumniInput);
      onImport(records);
    }, [
      isImporting,
      parseResult.validCount,
      parseResult.exceedsBulkLimit,
      parsedRows,
      onImport,
    ]);

    const renderRowItem = useCallback(
      ({ item }: { item: ParsedAlumniCsvRow }) => <AlumniCsvRowCard row={item} />,
      [],
    );

    const canConfirm =
      parseResult.validCount > 0 &&
      !parseResult.exceedsBulkLimit &&
      !isImporting;
    const maxSheetHeight = isKeyboardOpen
      ? "100%"
      : Math.min(windowHeight - insets.top - 24, 720);
    const footerBottomPadding = isKeyboardOpen
      ? 12
      : Math.max(insets.bottom, 14);

    const listHeader = useMemo(
      () => (
        <AlumniCsvModalHeader
          activeTab={activeTab}
          fileName={fileName}
          totalRows={parsedRows.length}
          validCount={parseResult.validCount}
          errorCount={parseResult.errorCount}
          csvRawText={csvRawText}
          isImporting={isImporting}
          headerError={parseResult.headerError}
          exceedsBulkLimit={parseResult.exceedsBulkLimit}
          filterPreview={filterPreview}
          onPickDocument={handlePickDocument}
          onUseSample={handleUseSample}
          onCopyTemplate={handleCopyTemplate}
          onClear={handleClear}
          onChangeCsvText={handleChangeCsvText}
          onFilterChange={setFilterPreview}
        />
      ),
      [
        activeTab,
        fileName,
        parsedRows.length,
        parseResult.validCount,
        parseResult.errorCount,
        csvRawText,
        isImporting,
        parseResult.headerError,
        parseResult.exceedsBulkLimit,
        filterPreview,
        handlePickDocument,
        handleUseSample,
        handleCopyTemplate,
        handleClear,
        handleChangeCsvText,
      ],
    );

    return (
      <Modal
        visible={syncedVisible}
        animationType="slide"
        transparent={true}
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        accessibilityViewIsModal={true}
        onRequestClose={handleRequestClose}
      >
        <ModalKeyboardAvoidingView
          style={[styles.overlay, { paddingTop: insets.top + 16 }]}
          statusBarTranslucent={true}
        >
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            disabled={isImporting}
            onPress={handleRequestClose}
            accessible={false}
          />

          <View
            style={[styles.sheetContainer, { maxHeight: maxSheetHeight }]}
          >
            <View style={styles.dragHandle} />

            <View style={styles.headerRow}>
              <View style={styles.headerTitleCol}>
                <Text style={styles.headerTitle}>Import Alumni CSV</Text>
                <Text style={styles.headerSubtitle}>
                  Bulk register graduates with format validation and duplicate
                  detection
                </Text>
              </View>

              <TouchableOpacity
                onPress={handleRequestClose}
                disabled={isImporting}
                style={[styles.closeBtn, isImporting && styles.disabledBtn]}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityState={{ disabled: isImporting }}
                accessibilityLabel="Close CSV modal"
              >
                <Feather name="x" size={20} color={BENTO.navy} />
              </TouchableOpacity>
            </View>

            <View style={styles.tabBar} accessibilityRole="tablist">
              <TouchableOpacity
                style={[
                  styles.tabBtn,
                  activeTab === "FILE" && styles.tabBtnActive,
                ]}
                onPress={() => setActiveTab("FILE")}
                disabled={isImporting}
                accessible={true}
                accessibilityRole="tab"
                accessibilityState={{
                  selected: activeTab === "FILE",
                  disabled: isImporting,
                }}
                accessibilityLabel="Upload CSV file tab"
              >
                <Feather
                  name="file-text"
                  size={14}
                  color={activeTab === "FILE" ? BENTO.white : BENTO.slate}
                  style={styles.tabIcon}
                />
                <Text
                  style={[
                    styles.tabBtnText,
                    activeTab === "FILE" && styles.tabBtnTextActive,
                  ]}
                >
                  Upload File
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.tabBtn,
                  activeTab === "PASTE" && styles.tabBtnActive,
                ]}
                onPress={() => setActiveTab("PASTE")}
                disabled={isImporting}
                accessible={true}
                accessibilityRole="tab"
                accessibilityState={{
                  selected: activeTab === "PASTE",
                  disabled: isImporting,
                }}
                accessibilityLabel="Paste CSV text tab"
              >
                <Feather
                  name="clipboard"
                  size={14}
                  color={activeTab === "PASTE" ? BENTO.white : BENTO.slate}
                  style={styles.tabIcon}
                />
                <Text
                  style={[
                    styles.tabBtnText,
                    activeTab === "PASTE" && styles.tabBtnTextActive,
                  ]}
                >
                  Paste CSV Text
                </Text>
              </TouchableOpacity>
            </View>

            <FlatList
              style={styles.listArea}
              contentContainerStyle={styles.listContent}
              data={filteredDisplayRows}
              keyExtractor={csvRowKeyExtractor}
              renderItem={renderRowItem}
              ListHeaderComponent={listHeader}
              ListEmptyComponent={
                parsedRows.length > 0 ? (
                  <View style={styles.emptyFilteredBox}>
                    <Text style={styles.emptyFilteredText}>
                      No rows match the selected filter.
                    </Text>
                  </View>
                ) : null
              }
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              initialNumToRender={12}
              maxToRenderPerBatch={12}
              windowSize={5}
              removeClippedSubviews={false}
            />

            <View
              style={[
                styles.footerActions,
                { paddingBottom: footerBottomPadding },
              ]}
            >
              <TouchableOpacity
                style={[styles.cancelBtn, isImporting && styles.disabledBtn]}
                onPress={handleRequestClose}
                disabled={isImporting}
                activeOpacity={0.7}
                accessible={true}
                accessibilityRole="button"
                accessibilityState={{ disabled: isImporting }}
                accessibilityLabel="Cancel CSV import"
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.confirmBtn, !canConfirm && styles.disabledBtn]}
                onPress={handleConfirmImport}
                disabled={!canConfirm}
                activeOpacity={0.85}
                accessible={true}
                accessibilityRole="button"
                accessibilityState={{ disabled: !canConfirm, busy: isImporting }}
                accessibilityLabel={`Confirm and import ${parseResult.validCount} valid alumni`}
              >
                {isImporting ? (
                  <ActivityIndicator size="small" color={BENTO.white} />
                ) : (
                  <>
                    <Feather
                      name="upload"
                      size={15}
                      color={BENTO.white}
                      style={styles.confirmBtnIcon}
                    />
                    <Text
                      style={styles.confirmBtnText}
                      numberOfLines={1}
                      adjustsFontSizeToFit={true}
                      minimumFontScale={0.85}
                    >
                      Confirm & Import ({parseResult.validCount})
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </ModalKeyboardAvoidingView>
        {syncedVisible ? (
          <Toast
            config={toastConfig}
            topOffset={Math.max(insets.top + 12, 44)}
          />
        ) : null}
      </Modal>
    );
  },
);
