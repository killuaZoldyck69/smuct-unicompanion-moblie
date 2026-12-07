import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Linking,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import Svg, { Line, Rect } from "react-native-svg";
import Toast from "react-native-toast-message";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { BLOOD_THEME, fontFamily } from "../constants";
import {
  generateHospitalDestinationMapHtml,
  isSafeMapWebViewUrl,
} from "../hospital-map-helpers";
import type { ParsedHospitalLocation } from "../utils";

interface HospitalDestinationCardProps {
  parsedHospital: ParsedHospitalLocation;
}

export const HospitalDestinationCard = React.memo(
  function HospitalDestinationCard({
    parsedHospital,
  }: HospitalDestinationCardProps) {
    const { isOffline } = useNetworkStatus();
    const webViewRef = useRef<WebView>(null);
    const [mapLoaded, setMapLoaded] = useState(false);
    const [mapError, setMapError] = useState(false);
    const [isMovePadVisible, setIsMovePadVisible] = useState(false);

    const wasOfflineRef = useRef(isOffline);
    const showFallbackCanvas = isOffline || mapError;

    const mapHtml = useMemo(
      () =>
        generateHospitalDestinationMapHtml(
          parsedHospital.latitude,
          parsedHospital.longitude,
          parsedHospital.shortName,
        ),
      [
        parsedHospital.latitude,
        parsedHospital.longitude,
        parsedHospital.shortName,
      ],
    );

    useEffect(() => {
      if (!isOffline && (wasOfflineRef.current || mapHtml)) {
        setMapLoaded(false);
        setMapError(false);
      }
      wasOfflineRef.current = isOffline;
    }, [isOffline, mapHtml]);

    const handleOpenInMaps = useCallback(() => {
      const { name, latitude, longitude } = parsedHospital;
      const cleanName = encodeURIComponent(name || "Hospital");

      const iosUrl = `maps:0,0?q=${cleanName}&ll=${latitude},${longitude}`;
      const androidUrl = `geo:${latitude},${longitude}?q=${latitude},${longitude}(${cleanName})`;
      const googleMapsWebUrl = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;

      const nativeUrl = Platform.select({
        ios: iosUrl,
        android: androidUrl,
        default: googleMapsWebUrl,
      });

      if (nativeUrl) {
        Linking.canOpenURL(nativeUrl)
          .then((supported) => {
            if (supported) {
              return Linking.openURL(nativeUrl);
            }
            return Linking.openURL(googleMapsWebUrl);
          })
          .catch(() => {
            Linking.openURL(googleMapsWebUrl).catch(() => {
              Toast.show({
                type: "error",
                text1: "Cannot Open Maps",
                text2: "Unable to launch directions to the hospital.",
              });
            });
          });
      } else {
        Linking.openURL(googleMapsWebUrl).catch(() => {
          Toast.show({
            type: "error",
            text1: "Cannot Open Maps",
            text2: "Unable to launch directions to the hospital.",
          });
        });
      }
    }, [parsedHospital]);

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

    const handleRecenter = useCallback(() => {
      webViewRef.current?.injectJavaScript(
        "window.recenterMap && window.recenterMap(); true;",
      );
    }, []);

    const handlePan = useCallback((dx: number, dy: number) => {
      webViewRef.current?.injectJavaScript(
        `window.panMap && window.panMap(${dx}, ${dy}); true;`,
      );
    }, []);

    const handleWebViewMessage = useCallback(
      (event: WebViewMessageEvent) => {
        try {
          const data = JSON.parse(event.nativeEvent.data);
          if (data?.type === "MARKER_TAP") {
            handleOpenInMaps();
          } else if (data?.type === "MAP_LOAD_ERROR") {
            setMapError(true);
            setMapLoaded(false);
          }
        } catch {
          // Ignore malformed bridge messages
        }
      },
      [handleOpenInMaps],
    );

    return (
      <View style={styles.cardContainer}>
        {/* 1. CARD HEADER: HOSPITAL FULL NAME WITH FULL ADDRESS */}
        <Text style={styles.destinationTag}>DESTINATION</Text>

        <View style={styles.headerContentRow}>
          <View style={styles.hospitalTitleSection}>
            <View style={styles.pinCircle}>
              <Feather
                name="map-pin"
                size={15}
                color={BLOOD_THEME.crimsonSolid}
              />
            </View>
            <View style={styles.hospitalDetailsBlock}>
              <Text style={styles.hospitalNameText} numberOfLines={2}>
                {parsedHospital.name}
              </Text>
              <Text style={styles.hospitalAddressText} numberOfLines={4}>
                {parsedHospital.address ||
                  parsedHospital.area ||
                  "Dhaka, Bangladesh"}
              </Text>
            </View>
          </View>
        </View>

        {/* 2. INTERACTIVE HOSPITAL LOCATION MAP */}
        <View style={styles.mapCanvas}>
          {!showFallbackCanvas ? (
            <WebView
              ref={webViewRef}
              originWhitelist={["about:blank", "https://*"]}
              onShouldStartLoadWithRequest={(req) =>
                isSafeMapWebViewUrl(req.url)
              }
              source={{ html: mapHtml }}
              style={styles.webView}
              scrollEnabled={false}
              pointerEvents="auto"
              javaScriptEnabled={true}
              domStorageEnabled={true}
              nestedScrollEnabled={false}
              overScrollMode="never"
              onMessage={handleWebViewMessage}
              onLoadStart={() => setMapLoaded(false)}
              onLoadEnd={() => setMapLoaded(true)}
              onError={() => setMapError(true)}
              onHttpError={() => setMapError(true)}
            />
          ) : (
            <View style={styles.fallbackCanvas}>
              <Svg
                width="100%"
                height="100%"
                viewBox="0 0 320 180"
                preserveAspectRatio="none"
              >
                <Rect
                  width="320"
                  height="180"
                  rx="16"
                  fill={BLOOD_THEME.mapSurface}
                />
                <Line
                  x1="0"
                  y1="90"
                  x2="320"
                  y2="90"
                  stroke={BLOOD_THEME.background}
                  strokeWidth="14"
                />
                <Line
                  x1="160"
                  y1="0"
                  x2="160"
                  y2="180"
                  stroke={BLOOD_THEME.background}
                  strokeWidth="14"
                />
                <Rect
                  x="14"
                  y="14"
                  width="132"
                  height="62"
                  rx="10"
                  fill={BLOOD_THEME.mapBlock}
                />
                <Rect
                  x="174"
                  y="14"
                  width="132"
                  height="62"
                  rx="10"
                  fill={BLOOD_THEME.mapBlock}
                />
                <Rect
                  x="14"
                  y="104"
                  width="132"
                  height="62"
                  rx="10"
                  fill={BLOOD_THEME.mapBlock}
                />
                <Rect
                  x="174"
                  y="104"
                  width="132"
                  height="62"
                  rx="10"
                  fill={BLOOD_THEME.mapBlock}
                />
              </Svg>

              <View style={styles.centerCalloutContainer}>
                <View style={styles.hospitalCalloutBanner}>
                  <View style={styles.medicalCrossBox}>
                    <Feather name="plus" size={10} color={BLOOD_THEME.white} />
                  </View>
                  <Text style={styles.hospitalCalloutText} numberOfLines={1}>
                    {parsedHospital.shortName}
                  </Text>
                </View>
                <View style={styles.pointerArrow} />
              </View>
            </View>
          )}

          {!mapLoaded && !showFallbackCanvas && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="small" color={BLOOD_THEME.crimson} />
            </View>
          )}

          {mapLoaded && !showFallbackCanvas && (
            <View style={styles.floatingControls}>
              <TouchableOpacity
                style={styles.controlBtn}
                onPress={handleZoomIn}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                activeOpacity={0.75}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Zoom in map"
              >
                <Feather name="plus" size={16} color={BLOOD_THEME.slate800} />
              </TouchableOpacity>

              <View style={styles.controlDivider} />

              <TouchableOpacity
                style={styles.controlBtn}
                onPress={handleZoomOut}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                activeOpacity={0.75}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Zoom out map"
              >
                <Feather name="minus" size={16} color={BLOOD_THEME.slate800} />
              </TouchableOpacity>

              <View style={styles.controlDivider} />

              <TouchableOpacity
                style={styles.controlBtn}
                onPress={handleRecenter}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                activeOpacity={0.75}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Recenter map on hospital"
              >
                <Feather
                  name="crosshair"
                  size={15}
                  color={BLOOD_THEME.crimson}
                />
              </TouchableOpacity>

              <View style={styles.controlDivider} />

              <TouchableOpacity
                style={[
                  styles.controlBtn,
                  isMovePadVisible && styles.controlBtnActive,
                ]}
                onPress={() => setIsMovePadVisible((prev) => !prev)}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                activeOpacity={0.75}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel={
                  isMovePadVisible
                    ? "Hide directional move controls"
                    : "Show directional move controls"
                }
              >
                <Feather
                  name="move"
                  size={14}
                  color={
                    isMovePadVisible
                      ? BLOOD_THEME.blueAccent
                      : BLOOD_THEME.textSecondary
                  }
                />
              </TouchableOpacity>
            </View>
          )}

          {mapLoaded && !showFallbackCanvas && isMovePadVisible && (
            <View style={styles.compactDpadContainer}>
              <TouchableOpacity
                style={styles.dpadCloseBadge}
                onPress={() => setIsMovePadVisible(false)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Close pan controls"
              >
                <Feather name="x" size={9} color={BLOOD_THEME.white} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.dpadArrowBtn}
                onPress={() => handlePan(0, -75)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                activeOpacity={0.65}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Pan map up"
              >
                <Feather
                  name="chevron-up"
                  size={15}
                  color={BLOOD_THEME.slate800}
                />
              </TouchableOpacity>

              <View style={styles.dpadMiddleRow}>
                <TouchableOpacity
                  style={styles.dpadArrowBtn}
                  onPress={() => handlePan(-75, 0)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  activeOpacity={0.65}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Pan map left"
                >
                  <Feather
                    name="chevron-left"
                    size={15}
                    color={BLOOD_THEME.slate800}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.dpadCenterBtn}
                  onPress={handleRecenter}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  activeOpacity={0.65}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Recenter map on hospital"
                >
                  <Feather
                    name="crosshair"
                    size={12}
                    color={BLOOD_THEME.crimson}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.dpadArrowBtn}
                  onPress={() => handlePan(75, 0)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  activeOpacity={0.65}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Pan map right"
                >
                  <Feather
                    name="chevron-right"
                    size={15}
                    color={BLOOD_THEME.slate800}
                  />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.dpadArrowBtn}
                onPress={() => handlePan(0, 75)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                activeOpacity={0.65}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Pan map down"
              >
                <Feather
                  name="chevron-down"
                  size={15}
                  color={BLOOD_THEME.slate800}
                />
              </TouchableOpacity>
            </View>
          )}

          {mapLoaded && !showFallbackCanvas && !isMovePadVisible && (
            <TouchableOpacity
              style={styles.movePillBadge}
              onPress={() => setIsMovePadVisible(true)}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              activeOpacity={0.82}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Open map move controls"
            >
              <Feather
                name="move"
                size={10.5}
                color={BLOOD_THEME.blueAccent}
                style={styles.movePillIcon}
              />
              <Text style={styles.movePillText}>Pan / Move</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* 3. CARD BOTTOM BAR */}
        <View style={styles.bottomBar}>
          <View style={styles.locationAreaContainer}>
            <Feather
              name="layers"
              size={13.5}
              color={BLOOD_THEME.crimson}
              style={styles.layersIcon}
            />
            <Text style={styles.locationAreaText} numberOfLines={1}>
              {parsedHospital.roomInfo || "Emergency Ward / Bed"}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.openInMapsBtn}
            onPress={handleOpenInMaps}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            activeOpacity={0.84}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Open hospital location in Maps"
          >
            <Text style={styles.openInMapsText}>Open in Maps</Text>
            <Feather
              name="arrow-up-right"
              size={13.5}
              color={BLOOD_THEME.blueDarker}
              style={styles.arrowIcon}
            />
          </TouchableOpacity>
        </View>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: BLOOD_THEME.white,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: BLOOD_THEME.subtleBorder,
    padding: 16,
    marginTop: 14,
    shadowColor: BLOOD_THEME.ink,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.04,
    shadowRadius: 18,
    elevation: 2,
  },
  destinationTag: {
    fontFamily,
    fontSize: 9.5,
    fontWeight: "800",
    color: BLOOD_THEME.mutedIcon,
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 6,
  },
  headerContentRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  hospitalTitleSection: {
    flexDirection: "row",
    alignItems: "flex-start",
    flex: 1,
  },
  pinCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: BLOOD_THEME.roseSoftBorder,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
    marginTop: 2,
  },
  hospitalDetailsBlock: {
    flex: 1,
  },
  hospitalNameText: {
    fontFamily,
    fontSize: 15,
    fontWeight: "700",
    color: BLOOD_THEME.ink,
    letterSpacing: -0.2,
    lineHeight: 20,
  },
  hospitalAddressText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "500",
    color: BLOOD_THEME.subtleText,
    marginTop: 2,
    letterSpacing: -0.1,
    lineHeight: 16,
  },
  mapCanvas: {
    width: "100%",
    height: 210,
    borderRadius: 16,
    overflow: "hidden",
    marginTop: 12,
    position: "relative",
    backgroundColor: BLOOD_THEME.mapSurface,
  },
  webView: {
    width: "100%",
    height: "100%",
    backgroundColor: BLOOD_THEME.mapSurface,
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BLOOD_THEME.mapSurface,
  },
  fallbackCanvas: {
    width: "100%",
    height: "100%",
    position: "relative",
  },
  centerCalloutContainer: {
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: [{ translateX: -60 }, { translateY: -22 }],
    alignItems: "center",
  },
  hospitalCalloutBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BLOOD_THEME.crimson,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 12,
    shadowColor: BLOOD_THEME.crimson,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1.2,
    borderColor: BLOOD_THEME.white,
  },
  medicalCrossBox: {
    width: 13,
    height: 13,
    borderRadius: 2.5,
    borderWidth: 1.2,
    borderColor: BLOOD_THEME.white,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 5,
  },
  hospitalCalloutText: {
    fontFamily,
    fontSize: 11.5,
    fontWeight: "800",
    color: BLOOD_THEME.white,
    letterSpacing: -0.1,
  },
  pointerArrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 6,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: BLOOD_THEME.crimson,
    marginTop: -0.5,
  },
  floatingControls: {
    position: "absolute",
    right: 10,
    top: 10,
    backgroundColor: BLOOD_THEME.whiteGlass,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BLOOD_THEME.inkAlpha08,
    shadowColor: BLOOD_THEME.ink,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 4,
    overflow: "hidden",
  },
  controlBtn: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  controlBtnActive: {
    backgroundColor: BLOOD_THEME.blueTint,
  },
  controlDivider: {
    height: 1,
    backgroundColor: BLOOD_THEME.navyAlpha06,
    width: "70%",
    alignSelf: "center",
  },
  compactDpadContainer: {
    position: "absolute",
    left: 10,
    bottom: 10,
    width: 94,
    height: 94,
    backgroundColor: BLOOD_THEME.whiteGlass,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BLOOD_THEME.inkAlpha08,
    shadowColor: BLOOD_THEME.ink,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 6,
    alignItems: "center",
    justifyContent: "center",
    padding: 3,
  },
  dpadCloseBadge: {
    position: "absolute",
    top: -5,
    right: -5,
    width: 17,
    height: 17,
    borderRadius: 8.5,
    backgroundColor: BLOOD_THEME.textSecondary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: BLOOD_THEME.white,
    zIndex: 10,
  },
  dpadArrowBtn: {
    width: 27,
    height: 27,
    borderRadius: 8,
    backgroundColor: BLOOD_THEME.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BLOOD_THEME.dividerNeutral,
  },
  dpadMiddleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginVertical: 2,
  },
  dpadCenterBtn: {
    width: 27,
    height: 27,
    borderRadius: 8,
    backgroundColor: BLOOD_THEME.roseSoftBorder,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BLOOD_THEME.roseAlpha14,
  },
  movePillBadge: {
    position: "absolute",
    left: 10,
    bottom: 10,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BLOOD_THEME.whiteGlass,
    paddingHorizontal: 9.5,
    paddingVertical: 5.5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BLOOD_THEME.inkAlpha08,
    shadowColor: BLOOD_THEME.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },
  movePillIcon: {
    marginRight: 4,
  },
  movePillText: {
    fontFamily,
    fontSize: 10,
    fontWeight: "700",
    color: BLOOD_THEME.blueDarker,
  },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
    gap: 10,
  },
  locationAreaContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BLOOD_THEME.surfaceSubtle,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BLOOD_THEME.borderInput,
  },
  layersIcon: {
    marginRight: 6,
  },
  locationAreaText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "600",
    color: BLOOD_THEME.textBody,
    flex: 1,
  },
  openInMapsBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: BLOOD_THEME.blueTint,
    borderWidth: 1,
    borderColor: BLOOD_THEME.blueBorder,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  openInMapsText: {
    fontFamily,
    fontSize: 12,
    fontWeight: "700",
    color: BLOOD_THEME.blueDarker,
  },
  arrowIcon: {
    marginLeft: 4,
  },
});
