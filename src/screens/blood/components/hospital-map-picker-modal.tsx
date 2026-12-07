import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  BackHandler,
  FlatList,
  Keyboard,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { BLOOD_LIMITS } from "@/features/blood/blood-logic";
import {
  ModalKeyboardAvoidingView,
  useSoftKeyboardOpen,
} from "@/components/ui/modal-keyboard-avoider";
import {
  useModalStatusBar,
  useStatusBarSyncedModalVisible,
} from "@/hooks/use-modal-status-bar";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { BLOOD_THEME, POPULAR_HOSPITALS } from "../constants";
import {
  APP_MAP_USER_AGENT,
  fetchJsonWithTimeout,
  generateHospitalPickerMapHtml,
  getDistanceInMeters,
  isSafeMapWebViewUrl,
  type MapSearchResultItem,
  NOMINATIM_TIMEOUT_MS,
  parseNominatimReverseGeocode,
  parseNominatimSearchResults,
  serializeJsonForScript,
} from "../hospital-map-helpers";
import { hospitalMapPickerStyles as styles } from "./hospital-map-picker-styles";

export interface SelectedHospitalLocation {
  name: string;
  area?: string;
  address?: string;
  latitude: number;
  longitude: number;
}

interface HospitalMapPickerModalProps {
  visible: boolean;
  initialHospitalName?: string;
  initialLatitude?: number;
  initialLongitude?: number;
  initialAddress?: string;
  onSelectHospital: (hospital: SelectedHospitalLocation) => void;
  onClose: () => void;
  renderInline?: boolean;
}

function resolveInitialHospitalState(
  initialHospitalName?: string,
  initialLatitude?: number,
  initialLongitude?: number,
  initialAddress?: string,
): SelectedHospitalLocation {
  const defaultHospital = POPULAR_HOSPITALS[0];
  const trimmedName = initialHospitalName?.trim() || "";
  const trimmedAddress = initialAddress?.trim() || "";
  const hasFiniteCoords =
    typeof initialLatitude === "number" &&
    Number.isFinite(initialLatitude) &&
    typeof initialLongitude === "number" &&
    Number.isFinite(initialLongitude) &&
    initialLatitude >= -90 &&
    initialLatitude <= 90 &&
    initialLongitude >= -180 &&
    initialLongitude <= 180;

  if (!trimmedName && !hasFiniteCoords) {
    return {
      name: defaultHospital.name,
      area: defaultHospital.area,
      address: trimmedAddress || defaultHospital.address,
      latitude: defaultHospital.latitude,
      longitude: defaultHospital.longitude,
    };
  }

  const matched = POPULAR_HOSPITALS.find((h) => {
    if (trimmedName && h.name.toLowerCase() === trimmedName.toLowerCase()) {
      return true;
    }
    if (hasFiniteCoords) {
      return (
        getDistanceInMeters(
          initialLatitude,
          initialLongitude,
          h.latitude,
          h.longitude,
        ) <= 100
      );
    }
    return false;
  });

  if (matched) {
    return {
      name: trimmedName || matched.name,
      area: matched.area,
      address: trimmedAddress || matched.address,
      latitude: hasFiniteCoords ? initialLatitude : matched.latitude,
      longitude: hasFiniteCoords ? initialLongitude : matched.longitude,
    };
  }

  return {
    name: trimmedName || "Selected Hospital Location",
    area: undefined,
    address: trimmedAddress || undefined,
    latitude: hasFiniteCoords ? initialLatitude : defaultHospital.latitude,
    longitude: hasFiniteCoords ? initialLongitude : defaultHospital.longitude,
  };
}

export const HospitalMapPickerModal = memo(function HospitalMapPickerModal({
  visible,
  initialHospitalName,
  initialLatitude,
  initialLongitude,
  initialAddress,
  onSelectHospital,
  onClose,
  renderInline = false,
}: HospitalMapPickerModalProps) {
  const insets = useSafeAreaInsets();
  const { isOffline } = useNetworkStatus();
  const isKeyboardOpen = useSoftKeyboardOpen();
  const syncedVisible = useStatusBarSyncedModalVisible(visible);
  useModalStatusBar(
    visible && !renderInline,
    "dark-content",
    "dark-content",
  );

  const webViewRef = useRef<WebView>(null);
  const searchAbortRef = useRef<AbortController | null>(null);
  const reverseAbortRef = useRef<AbortController | null>(null);
  const wasVisibleRef = useRef(false);
  const wasOfflineRef = useRef(isOffline);

  const defaultHospital = POPULAR_HOSPITALS[0];

  const [mapOrigin, setMapOrigin] = useState(() => {
    const initial = resolveInitialHospitalState(
      initialHospitalName,
      initialLatitude,
      initialLongitude,
      initialAddress,
    );
    return {
      lat: initial.latitude,
      lng: initial.longitude,
      name: initial.name,
    };
  });

  const [selectedHospital, setSelectedHospital] =
    useState<SelectedHospitalLocation>(() =>
      resolveInitialHospitalState(
        initialHospitalName,
        initialLatitude,
        initialLongitude,
        initialAddress,
      ),
    );

  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isLoadingMap, setIsLoadingMap] = useState(true);
  const [mapLoadError, setMapLoadError] = useState(false);
  const [isResolvingLocation, setIsResolvingLocation] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState("");
  const [onlineResults, setOnlineResults] = useState<MapSearchResultItem[]>([]);
  const [isSearchingOnline, setIsSearchingOnline] = useState(false);

  useEffect(() => {
    if (visible && !wasVisibleRef.current) {
      const resolved = resolveInitialHospitalState(
        initialHospitalName,
        initialLatitude,
        initialLongitude,
        initialAddress,
      );
      setMapOrigin({
        lat: resolved.latitude,
        lng: resolved.longitude,
        name: resolved.name,
      });
      setSelectedHospital(resolved);
      setSearchQuery("");
      setIsSearchOpen(false);
      setIsEditingName(false);
      setEditedName("");
      setOnlineResults([]);
      setMapLoadError(false);
      setIsLoadingMap(!isOffline);
    }
    if (!visible && wasVisibleRef.current) {
      searchAbortRef.current?.abort();
      reverseAbortRef.current?.abort();
    }
    wasVisibleRef.current = visible;
  }, [
    initialAddress,
    initialHospitalName,
    initialLatitude,
    initialLongitude,
    isOffline,
    visible,
  ]);

  useEffect(() => {
    if (wasOfflineRef.current && !isOffline && visible) {
      setMapLoadError(false);
      setIsLoadingMap(true);
    }
    wasOfflineRef.current = isOffline;
  }, [isOffline, visible]);

  useEffect(() => {
    return () => {
      searchAbortRef.current?.abort();
      reverseAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!renderInline || !visible) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose, renderInline, visible]);

  const localMatches = useMemo<MapSearchResultItem[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return POPULAR_HOSPITALS.filter(
      (h) =>
        h.name.toLowerCase().includes(q) ||
        h.area.toLowerCase().includes(q) ||
        h.address.toLowerCase().includes(q),
    ).map((h) => ({
      name: h.name,
      area: h.area,
      address: h.address,
      latitude: h.latitude,
      longitude: h.longitude,
      isHospital: true,
    }));
  }, [searchQuery]);

  const combinedSearchResults = useMemo<MapSearchResultItem[]>(() => {
    const localNames = new Set(localMatches.map((m) => m.name.toLowerCase()));
    const filteredOnline = onlineResults.filter(
      (o) => !localNames.has(o.name.toLowerCase()),
    );
    return [...localMatches, ...filteredOnline];
  }, [localMatches, onlineResults]);

  const executeOnlineSearch = useCallback(
    async (query: string) => {
      const q = query.trim();
      if (q.length < 2 || isOffline) {
        searchAbortRef.current?.abort();
        setOnlineResults([]);
        setIsSearchingOnline(false);
        return;
      }

      searchAbortRef.current?.abort();
      const controller = new AbortController();
      searchAbortRef.current = controller;

      setIsSearchingOnline(true);
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
          q,
        )}&countrycodes=bd&limit=7&accept-language=en`;

        const data = await fetchJsonWithTimeout(
          url,
          {
            "User-Agent": APP_MAP_USER_AGENT,
            Accept: "application/json",
          },
          NOMINATIM_TIMEOUT_MS,
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setOnlineResults(parseNominatimSearchResults(data));
        }
      } catch {
        if (!controller.signal.aborted) {
          setOnlineResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearchingOnline(false);
        }
      }
    },
    [isOffline],
  );

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2 || isOffline) {
      searchAbortRef.current?.abort();
      setOnlineResults([]);
      setIsSearchingOnline(false);
      return;
    }

    const timer = setTimeout(() => {
      void executeOnlineSearch(q);
    }, 400);

    return () => clearTimeout(timer);
  }, [executeOnlineSearch, isOffline, searchQuery]);

  const resolveExactLocation = useCallback(
    async (lat: number, lng: number) => {
      reverseAbortRef.current?.abort();
      const controller = new AbortController();
      reverseAbortRef.current = controller;
      setIsResolvingLocation(true);

      for (const h of POPULAR_HOSPITALS) {
        const dist = getDistanceInMeters(lat, lng, h.latitude, h.longitude);
        if (dist <= 250) {
          setSelectedHospital({
            name: h.name,
            area: h.area,
            address: h.address,
            latitude: h.latitude,
            longitude: h.longitude,
          });
          setIsResolvingLocation(false);
          const safeName = serializeJsonForScript(h.name);
          const safeArea = serializeJsonForScript(h.area);
          webViewRef.current?.injectJavaScript(
            `window.updateMarkerLocationName && window.updateMarkerLocationName(${safeName}, ${safeArea}); true;`,
          );
          return;
        }
      }

      if (!isOffline) {
        try {
          const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=en`;
          const data = await fetchJsonWithTimeout(
            url,
            {
              "User-Agent": APP_MAP_USER_AGENT,
              Accept: "application/json",
            },
            NOMINATIM_TIMEOUT_MS,
            controller.signal,
          );
          if (controller.signal.aborted) return;

          const parsed = parseNominatimReverseGeocode(data, lat, lng);
          if (parsed) {
            setSelectedHospital({
              name: parsed.name,
              area: parsed.area,
              address: parsed.address,
              latitude: lat,
              longitude: lng,
            });
            const safeName = serializeJsonForScript(parsed.name);
            const safeArea = serializeJsonForScript(parsed.area);
            webViewRef.current?.injectJavaScript(
              `window.updateMarkerLocationName && window.updateMarkerLocationName(${safeName}, ${safeArea}); true;`,
            );
            setIsResolvingLocation(false);
            return;
          }
        } catch {
          if (controller.signal.aborted) return;
        }
      }

      if (controller.signal.aborted) return;
      const fallbackName = "Selected Hospital Location, Dhaka";
      setSelectedHospital({
        name: fallbackName,
        area: "Dhaka",
        address: "Dhaka, Bangladesh",
        latitude: lat,
        longitude: lng,
      });
      setIsResolvingLocation(false);
    },
    [isOffline],
  );

  const handleWebViewMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const data = JSON.parse(event.nativeEvent.data);
        if (
          data?.type === "SELECT_HOSPITAL" &&
          Number.isFinite(Number(data.latitude)) &&
          Number.isFinite(Number(data.longitude)) &&
          Number(data.latitude) >= -90 &&
          Number(data.latitude) <= 90 &&
          Number(data.longitude) >= -180 &&
          Number(data.longitude) <= 180
        ) {
          setSelectedHospital({
            name: String(data.name || defaultHospital.name),
            area: typeof data.area === "string" ? data.area : undefined,
            address: typeof data.address === "string" ? data.address : undefined,
            latitude: Number(data.latitude),
            longitude: Number(data.longitude),
          });
          setIsEditingName(false);
          setIsSearchOpen(false);
          Keyboard.dismiss();
        } else if (
          data?.type === "MAP_TAP" &&
          Number.isFinite(Number(data.latitude)) &&
          Number.isFinite(Number(data.longitude)) &&
          Number(data.latitude) >= -90 &&
          Number(data.latitude) <= 90 &&
          Number(data.longitude) >= -180 &&
          Number(data.longitude) <= 180
        ) {
          setIsSearchOpen(false);
          setIsEditingName(false);
          Keyboard.dismiss();
          void resolveExactLocation(
            Number(data.latitude),
            Number(data.longitude),
          );
        } else if (data?.type === "MAP_LOAD_ERROR") {
          setMapLoadError(true);
          setIsLoadingMap(false);
        }
      } catch {
        // Ignore invalid messages
      }
    },
    [defaultHospital.name, resolveExactLocation],
  );

  const handleSelectSearchResult = useCallback(
    (item: {
      name: string;
      area?: string;
      address?: string;
      latitude: number;
      longitude: number;
    }) => {
      setSelectedHospital({
        name: item.name,
        area: item.area,
        address: item.address,
        latitude: item.latitude,
        longitude: item.longitude,
      });

      setSearchQuery(item.name);
      setIsSearchOpen(false);
      setIsEditingName(false);
      Keyboard.dismiss();

      const safeName = serializeJsonForScript(item.name);
      const safeArea = serializeJsonForScript(item.area || "");
      webViewRef.current?.injectJavaScript(
        `window.panToHospital && window.panToHospital(${safeName}, ${item.latitude}, ${item.longitude}, ${safeArea}); true;`,
      );
    },
    [],
  );

  const handleRecenterUttara = useCallback(() => {
    handleSelectSearchResult(defaultHospital);
  }, [defaultHospital, handleSelectSearchResult]);

  const handleZoomIn = useCallback(() => {
    webViewRef.current?.injectJavaScript(
      "window.zoomIn && window.zoomIn(); true;",
    );
  }, []);

  const handleZoomOut = useCallback(() => {
    webViewRef.current?.injectJavaScript(
      "window.zoomOut && window.zoomOut(); true;",
    );
  }, []);

  const handleConfirm = useCallback(() => {
    onSelectHospital(selectedHospital);
    onClose();
  }, [selectedHospital, onSelectHospital, onClose]);

  const handleSaveCustomName = useCallback(() => {
    const trimmed = editedName
      .trim()
      .slice(0, BLOOD_LIMITS.hospitalNameMax);
    if (trimmed) {
      setSelectedHospital((prev) => ({
        ...prev,
        name: trimmed,
      }));
      const safeName = serializeJsonForScript(trimmed);
      const safeArea = serializeJsonForScript(selectedHospital.area || "");
      webViewRef.current?.injectJavaScript(
        `window.updateMarkerLocationName && window.updateMarkerLocationName(${safeName}, ${safeArea}); true;`,
      );
    }
    setIsEditingName(false);
    Keyboard.dismiss();
  }, [editedName, selectedHospital.area]);

  const handleClearSearch = useCallback(() => {
    searchAbortRef.current?.abort();
    setSearchQuery("");
    setOnlineResults([]);
    setIsSearchOpen(false);
  }, []);

  const handleRetryMap = useCallback(() => {
    setMapLoadError(false);
    setIsLoadingMap(true);
  }, []);

  // Build HTML strictly from initial mapOrigin snapshot so map taps & selections never reload the WebView
  const htmlContent = useMemo(
    () =>
      generateHospitalPickerMapHtml(
        POPULAR_HOSPITALS,
        mapOrigin.lat,
        mapOrigin.lng,
        mapOrigin.name,
      ),
    [mapOrigin.lat, mapOrigin.lng, mapOrigin.name],
  );

  const showMapFallback = isOffline || mapLoadError;

  const content = (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerInner}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={onClose}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.7}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Back to form"
          >
            <Feather
              name="arrow-left"
              size={20}
              color={BLOOD_THEME.deepNavy}
            />
          </TouchableOpacity>

          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle}>Select Hospital Location</Text>
            <Text style={styles.headerSubtitle}>
              Tap pin on map or choose hospital by name
            </Text>
          </View>

          <TouchableOpacity
            style={styles.closeBtn}
            onPress={onClose}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.7}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Close map"
          >
            <Feather name="x" size={18} color={BLOOD_THEME.subtleText} />
          </TouchableOpacity>
        </View>
      </View>

      <ModalKeyboardAvoidingView
        enabled={visible}
        style={styles.keyboardAvoid}
      >

      {/* Search Bar & Dropdown */}
      <View style={styles.searchSection}>
        <View style={styles.searchInner}>
          <View style={styles.searchBox}>
            <Feather
              name="search"
              size={16}
              color={BLOOD_THEME.subtleText}
              style={styles.searchLeadingIcon}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search hospital or area (e.g. Uttara, Evercare, DMCH)..."
              placeholderTextColor={BLOOD_THEME.subtleText}
              value={searchQuery}
              onChangeText={(text) => {
                setSearchQuery(text);
                setIsSearchOpen(true);
              }}
              onFocus={() => setIsSearchOpen(true)}
              maxLength={BLOOD_LIMITS.searchMax}
              returnKeyType="search"
              onSubmitEditing={() => void executeOnlineSearch(searchQuery)}
              accessible={true}
              accessibilityLabel="Search hospital name or area"
            />
            {isSearchingOnline && (
              <ActivityIndicator
                size="small"
                color={BLOOD_THEME.crimson}
                style={styles.searchSpinner}
              />
            )}
            {searchQuery.length > 0 && !isSearchingOnline && (
              <TouchableOpacity
                onPress={handleClearSearch}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={styles.searchClearBtn}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Clear hospital search"
              >
                <Feather
                  name="x-circle"
                  size={16}
                  color={BLOOD_THEME.subtleText}
                />
              </TouchableOpacity>
            )}
          </View>

          {isSearchOpen && searchQuery.trim().length > 0 && (
            <View style={styles.searchDropdownCard}>
              <View style={styles.dropdownHeaderRow}>
                <Text style={styles.dropdownHeaderText}>
                  {combinedSearchResults.length > 0
                    ? `MATCHING LOCATIONS (${combinedSearchResults.length})`
                    : isSearchingOnline
                      ? "SEARCHING HOSPITALS..."
                      : "NO MATCHING HOSPITALS FOUND"}
                </Text>
                <TouchableOpacity
                  onPress={() => setIsSearchOpen(false)}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  style={styles.dropdownCloseBtn}
                >
                  <Text style={styles.dropdownCloseText}>Close</Text>
                </TouchableOpacity>
              </View>

              <FlatList
                data={combinedSearchResults}
                keyExtractor={(item, index) => `${item.name}-${index}`}
                keyboardShouldPersistTaps="handled"
                style={styles.dropdownList}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.dropdownItem}
                    onPress={() => handleSelectSearchResult(item)}
                    activeOpacity={0.7}
                  >
                    <View
                      style={[
                        styles.dropdownItemIconCircle,
                        item.isHospital && styles.dropdownItemIconCircleHospital,
                      ]}
                    >
                      <Feather
                        name={item.isHospital ? "plus-circle" : "map-pin"}
                        size={15}
                        color={
                          item.isHospital
                            ? BLOOD_THEME.crimson
                            : BLOOD_THEME.deepNavy
                        }
                      />
                    </View>
                    <View style={styles.dropdownItemTextWrap}>
                      <Text style={styles.dropdownItemTitle} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text
                        style={styles.dropdownItemSubtitle}
                        numberOfLines={1}
                      >
                        {item.address || item.area}
                      </Text>
                    </View>
                    <Feather
                      name="chevron-right"
                      size={15}
                      color={BLOOD_THEME.borderStrong}
                    />
                  </TouchableOpacity>
                )}
                ListEmptyComponent={
                  !isSearchingOnline ? (
                    <View style={styles.dropdownEmptyWrap}>
                      <Text style={styles.dropdownEmptyText}>
                        {isOffline
                          ? "Offline search only checks popular hospitals. Choose a preset below or enter a custom name."
                          : `No hospital found matching "${searchQuery}". Tap on the map or enter a custom name below.`}
                      </Text>
                    </View>
                  ) : null
                }
              />
            </View>
          )}
        </View>
      </View>

      {/* Popular Hospitals Chips */}
      <View style={styles.chipsContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {POPULAR_HOSPITALS.map((h, idx) => {
            const isSelected = selectedHospital.name === h.name;
            return (
              <TouchableOpacity
                key={`${h.name}-${idx}`}
                style={[
                  styles.hospitalChip,
                  isSelected && styles.hospitalChipActive,
                ]}
                onPress={() => handleSelectSearchResult(h)}
                activeOpacity={0.7}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={`Select ${h.name}`}
              >
                <Feather
                  name="map-pin"
                  size={11}
                  color={isSelected ? BLOOD_THEME.white : BLOOD_THEME.crimson}
                  style={styles.hospitalChipIcon}
                />
                <Text
                  style={[
                    styles.hospitalChipText,
                    isSelected && styles.hospitalChipTextActive,
                  ]}
                  numberOfLines={1}
                >
                  {h.name.replace(" Hospital", "")}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Interactive Map or Offline/Load Error Fallback */}
      <View style={styles.mapContainer}>
        {showMapFallback ? (
          <View style={styles.offlineMapCard}>
            <Feather
              name={isOffline ? "wifi-off" : "map"}
              size={28}
              color={isOffline ? BLOOD_THEME.amberDeep : BLOOD_THEME.crimson}
            />
            <Text style={styles.offlineMapTitle}>
              {isOffline
                ? "Interactive Map Unavailable Offline"
                : "Interactive Map Unavailable"}
            </Text>
            <Text style={styles.offlineMapDesc}>
              {isOffline
                ? 'Select one of the popular hospitals above or tap "Edit Name" below to enter any custom hospital location.'
                : 'Map tiles could not load right now. Select a popular hospital above, tap "Edit Name" below, or retry.'}
            </Text>
            {!isOffline && mapLoadError && (
              <TouchableOpacity
                style={styles.retryMapBtn}
                onPress={handleRetryMap}
                activeOpacity={0.85}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Retry loading interactive map"
              >
                <Feather
                  name="refresh-cw"
                  size={13}
                  color={BLOOD_THEME.white}
                />
                <Text style={styles.retryMapBtnText}>Retry Map</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <>
            <WebView
              ref={webViewRef}
              originWhitelist={["about:blank", "https://*"]}
              onShouldStartLoadWithRequest={(req) =>
                isSafeMapWebViewUrl(req.url)
              }
              source={{ html: htmlContent }}
              style={styles.webView}
              javaScriptEnabled={true}
              domStorageEnabled={true}
              onMessage={handleWebViewMessage}
              onLoadStart={() => setIsLoadingMap(true)}
              onLoadEnd={() => setIsLoadingMap(false)}
              onError={() => {
                setMapLoadError(true);
                setIsLoadingMap(false);
              }}
              onHttpError={() => {
                setMapLoadError(true);
                setIsLoadingMap(false);
              }}
            />

            {isLoadingMap && (
              <View style={styles.mapLoadingOverlay}>
                <ActivityIndicator size="large" color={BLOOD_THEME.crimson} />
                <Text style={styles.mapLoadingText}>
                  Loading Campus Map...
                </Text>
              </View>
            )}

            <View style={styles.floatingControls}>
              <TouchableOpacity
                style={styles.floatingBtn}
                onPress={handleRecenterUttara}
                activeOpacity={0.8}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Center on Uttara SMUCT"
              >
                <Feather
                  name="compass"
                  size={18}
                  color={BLOOD_THEME.deepNavy}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.floatingBtn}
                onPress={handleZoomIn}
                activeOpacity={0.8}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Zoom in"
              >
                <Feather name="plus" size={18} color={BLOOD_THEME.deepNavy} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.floatingBtn}
                onPress={handleZoomOut}
                activeOpacity={0.8}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Zoom out"
              >
                <Feather name="minus" size={18} color={BLOOD_THEME.deepNavy} />
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>

      {/* Bottom Confirmation Card */}
      <View
        style={[
          styles.bottomCard,
          {
            paddingBottom: isKeyboardOpen
              ? 12
              : Math.max(insets.bottom, 16),
          },
        ]}
      >
        <View style={styles.bottomInner}>
          <View style={styles.selectedRow}>
            <View style={styles.selectedIconCircle}>
              <Feather name="map-pin" size={18} color={BLOOD_THEME.crimson} />
            </View>
            <View style={styles.selectedTextWrap}>
              <View style={styles.labelWithEditRow}>
                <Text style={styles.selectedHospitalLabel}>
                  CONFIRMED HOSPITAL LOCATION
                </Text>
                {!isResolvingLocation && !isEditingName && (
                  <TouchableOpacity
                    onPress={() => {
                      setEditedName(selectedHospital.name);
                      setIsEditingName(true);
                    }}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    style={styles.editNameBtn}
                    activeOpacity={0.7}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Edit selected hospital name"
                  >
                    <Feather
                      name="edit-2"
                      size={11}
                      color={BLOOD_THEME.crimson}
                      style={styles.editNameIcon}
                    />
                    <Text style={styles.editNameBtnText}>Edit Name</Text>
                  </TouchableOpacity>
                )}
              </View>

              {isResolvingLocation ? (
                <View style={styles.resolvingRow}>
                  <ActivityIndicator size="small" color={BLOOD_THEME.crimson} />
                  <Text style={styles.resolvingText}>
                    Finding exact location name...
                  </Text>
                </View>
              ) : isEditingName ? (
                <View style={styles.editNameRow}>
                  <TextInput
                    style={styles.editNameInput}
                    value={editedName}
                    onChangeText={setEditedName}
                    placeholder="Enter hospital or clinic name..."
                    placeholderTextColor={BLOOD_THEME.subtleText}
                    maxLength={BLOOD_LIMITS.hospitalNameMax}
                    autoFocus={true}
                    selectTextOnFocus={true}
                  />
                  <TouchableOpacity
                    onPress={handleSaveCustomName}
                    style={styles.saveNameBtn}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Save custom hospital name"
                  >
                    <Feather
                      name="check"
                      size={15}
                      color={BLOOD_THEME.white}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setIsEditingName(false)}
                    style={styles.cancelNameBtn}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Cancel editing hospital name"
                  >
                    <Feather
                      name="x"
                      size={15}
                      color={BLOOD_THEME.subtleText}
                    />
                  </TouchableOpacity>
                </View>
              ) : (
                <Text style={styles.selectedHospitalName} numberOfLines={2}>
                  {selectedHospital.name}
                </Text>
              )}

              <Text style={styles.selectedHospitalAddress} numberOfLines={2}>
                {selectedHospital.address ||
                  selectedHospital.area ||
                  "Location confirmed on map"}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.confirmBtn,
              isResolvingLocation && styles.confirmBtnDisabled,
            ]}
            onPress={handleConfirm}
            disabled={isResolvingLocation}
            activeOpacity={0.88}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Confirm hospital location"
          >
            <Feather
              name="check"
              size={18}
              color={BLOOD_THEME.white}
              style={styles.confirmBtnIcon}
            />
            <Text style={styles.confirmBtnText}>
              Confirm Hospital Location
            </Text>
          </TouchableOpacity>
        </View>
      </View>
      </ModalKeyboardAvoidingView>
    </SafeAreaView>
  );

  if (renderInline) {
    return visible ? (
      <View style={styles.inlineOverlay}>{content}</View>
    ) : null;
  }

  return (
    <Modal
      visible={syncedVisible}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      accessibilityViewIsModal={true}
      onRequestClose={onClose}
    >
      {content}
    </Modal>
  );
});
