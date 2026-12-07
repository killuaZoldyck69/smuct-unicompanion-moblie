import type { HospitalLocationItem } from "./constants";

export const APP_MAP_USER_AGENT =
  "SMUCT-UniCompanion-Mobile/1.0 (https://smuct.edu.bd)";
export const NOMINATIM_TIMEOUT_MS = 8_000;

const DEFAULT_DHAKA_LAT = 23.8298;
const DEFAULT_DHAKA_LNG = 90.4215;

const ALLOWED_HTTPS_HOSTS = new Set([
  "unpkg.com",
  "tile.openstreetmap.org",
  "a.tile.openstreetmap.org",
  "b.tile.openstreetmap.org",
  "c.tile.openstreetmap.org",
]);

export interface MapSearchResultItem {
  name: string;
  area: string;
  address: string;
  latitude: number;
  longitude: number;
  isHospital?: boolean;
}

function toSafeCoord(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < min || num > max) {
    return fallback;
  }
  return num;
}

export function getDistanceInMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371e3;
  const p1 = (lat1 * Math.PI) / 180;
  const p2 = (lat2 * Math.PI) / 180;
  const dp = ((lat2 - lat1) * Math.PI) / 180;
  const dl = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dp / 2) * Math.sin(dp / 2) +
    Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function isSafeMapWebViewUrl(rawUrl: string): boolean {
  if (typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed === "about:blank" || trimmed.startsWith("data:text/html")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    return ALLOWED_HTTPS_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function serializeJsonForScript(value: unknown): string {
  return JSON.stringify(value ?? null)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function generateHospitalDestinationMapHtml(
  lat: number,
  lng: number,
  shortName: string,
): string {
  const safeLat = toSafeCoord(lat, -90, 90, DEFAULT_DHAKA_LAT);
  const safeLng = toSafeCoord(lng, -180, 180, DEFAULT_DHAKA_LNG);
  const safeShortNameJson = serializeJsonForScript(
    String(shortName || "Hospital").slice(0, 80),
  );

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { margin:0; padding:0; box-sizing:border-box; }
    html, body, #map { width:100%; height:100%; background:#edf2f7; overflow:hidden; }
    .pin-anchor-container { position: relative !important; width: 34px !important; height: 34px !important; }
    .pin-ground-pulse {
      position: absolute; left: 17px; top: 34px; width: 18px; height: 18px;
      transform: translate(-50%, -50%); border-radius: 50%;
      background: rgba(190, 18, 60, 0.45); animation: pulse-ring 2s ease-out infinite;
      pointer-events: none; z-index: 1;
    }
    .pin-ground-dot {
      position: absolute; left: 17px; top: 34px; width: 6px; height: 6px;
      transform: translate(-50%, -50%); border-radius: 50%;
      background: #be123c; box-shadow: 0 0 4px rgba(0,0,0,0.3);
      pointer-events: none; z-index: 2;
    }
    @keyframes pulse-ring {
      0% { transform: translate(-50%, -50%) scale(0.6); opacity: 0.95; }
      100% { transform: translate(-50%, -50%) scale(2.8); opacity: 0; }
    }
    .hospital-pin-marker {
      position: absolute; top: 0; left: 0; width: 34px; height: 34px;
      background: #be123c; color: #ffffff; border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg); box-shadow: 0 4px 14px rgba(190, 18, 60, 0.5);
      border: 2.5px solid #ffffff; display: flex; align-items: center;
      justify-content: center; cursor: pointer; z-index: 5;
    }
    .hospital-pin-marker svg { transform: rotate(45deg); width: 17px; height: 17px; fill: #ffffff; }
    .hospital-floating-callout {
      position: absolute; bottom: 44px; left: 17px; transform: translateX(-50%);
      background: #be123c; color: #ffffff; padding: 5px 12px; border-radius: 12px;
      font-weight: 800; font-size: 11.5px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      display: inline-flex; align-items: center; gap: 5px; white-space: nowrap;
      box-shadow: 0 4px 14px rgba(190, 18, 60, 0.4); border: 2px solid #ffffff;
      cursor: pointer; z-index: 10;
    }
    .hospital-floating-callout::after {
      content: ''; position: absolute; bottom: -6px; left: 50%; transform: translateX(-50%);
      width: 0; height: 0; border-left: 6px solid transparent;
      border-right: 6px solid transparent; border-top: 6px solid #be123c;
    }
    .leaflet-control-container { display: none !important; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    try {
      if (typeof L === 'undefined') {
        throw new Error('Leaflet failed to load');
      }
      var hospitalShortName = ${safeShortNameJson};
      var map = L.map('map', {
        center: [${safeLat}, ${safeLng}],
        zoom: 16,
        zoomControl: false,
        attributionControl: false,
        dragging: true,
        touchZoom: true,
        doubleClickZoom: true,
        scrollWheelZoom: false,
        boxZoom: false,
        keyboard: false
      });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap'
      }).addTo(map);
      window.map = map;

      var anchorEl = document.createElement('div');
      var pulse = document.createElement('div');
      pulse.className = 'pin-ground-pulse';
      var dot = document.createElement('div');
      dot.className = 'pin-ground-dot';
      var pin = document.createElement('div');
      pin.className = 'hospital-pin-marker';
      pin.innerHTML = '<svg viewBox="0 0 24 24"><path d="M19 10.5V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v4.5A5.5 5.5 0 0 0 10.5 16h3A5.5 5.5 0 0 0 19 10.5zM11 6h2v3h3v2h-3v3h-2v-3H8V9h3V6z"/></svg>';
      var callout = document.createElement('div');
      callout.className = 'hospital-floating-callout';
      callout.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M12 8v8M8 12h8"/></svg>';
      var calloutLabel = document.createElement('span');
      calloutLabel.textContent = hospitalShortName;
      callout.appendChild(calloutLabel);

      anchorEl.appendChild(pulse);
      anchorEl.appendChild(dot);
      anchorEl.appendChild(pin);
      anchorEl.appendChild(callout);

      var icon = L.divIcon({
        className: 'pin-anchor-container',
        html: anchorEl.innerHTML,
        iconSize: [34, 34],
        iconAnchor: [17, 34]
      });
      var marker = L.marker([${safeLat}, ${safeLng}], { icon: icon }).addTo(map);
      marker.on('click', function() {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MARKER_TAP' }));
        }
      });

      window.zoomIn = function() { if (window.map) window.map.zoomIn(); };
      window.zoomOut = function() { if (window.map) window.map.zoomOut(); };
      window.recenterMap = function() {
        if (window.map) {
          window.map.flyTo([${safeLat}, ${safeLng}], 16, { animate: true, duration: 0.7 });
        }
      };
      window.panMap = function(dx, dy) {
        if (window.map) {
          window.map.panBy([dx, dy], { animate: true, duration: 0.35 });
        }
      };
    } catch (e) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MAP_LOAD_ERROR' }));
      }
    }
  </script>
</body>
</html>`;
}

export function generateHospitalPickerMapHtml(
  hospitals: ReadonlyArray<HospitalLocationItem>,
  initialLat: number,
  initialLng: number,
  initialName: string,
): string {
  const safeLat = toSafeCoord(initialLat, -90, 90, DEFAULT_DHAKA_LAT);
  const safeLng = toSafeCoord(initialLng, -180, 180, DEFAULT_DHAKA_LNG);
  const hospitalsJson = serializeJsonForScript(hospitals);
  const safeInitialName = serializeJsonForScript(
    String(initialName || "Hospital").slice(0, 150),
  );

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body, #map { width: 100%; height: 100%; background: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    .custom-hospital-pin {
      display: flex; align-items: center; justify-content: center;
      width: 34px; height: 34px; background: #be123c; color: #ffffff;
      border-radius: 50% 50% 50% 0; transform: rotate(-45deg);
      box-shadow: 0 4px 12px rgba(190, 18, 60, 0.4); border: 2.5px solid #ffffff;
    }
    .custom-hospital-pin svg { transform: rotate(45deg); width: 17px; height: 17px; fill: #ffffff; }
    .selected-pin {
      background: #131b2e !important;
      box-shadow: 0 6px 16px rgba(19, 27, 46, 0.5) !important;
      animation: pulse 1.5s infinite;
    }
    @keyframes pulse {
      0% { transform: rotate(-45deg) scale(1); }
      50% { transform: rotate(-45deg) scale(1.18); }
      100% { transform: rotate(-45deg) scale(1); }
    }
    .leaflet-popup-content-wrapper { border-radius: 14px; padding: 4px; box-shadow: 0 8px 24px rgba(0,0,0,0.18); }
    .leaflet-popup-content { font-size: 13px; font-weight: 700; color: #131b2e; line-height: 1.35; margin: 8px 10px; }
    .popup-sub { font-size: 11px; color: #64748b; font-weight: 500; margin-top: 3px; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    try {
      if (typeof L === 'undefined') {
        throw new Error('Leaflet failed to load');
      }
      var hospitals = ${hospitalsJson};
      var currentLat = ${safeLat};
      var currentLng = ${safeLng};
      var currentName = ${safeInitialName};

      var map = L.map('map', {
        center: [currentLat, currentLng],
        zoom: 15,
        zoomControl: false
      });

      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap'
      }).addTo(map);

      function buildPopupEl(title, subtitle) {
        var wrapper = document.createElement('div');
        var titleEl = document.createElement('div');
        titleEl.style.fontWeight = '700';
        titleEl.textContent = title ? String(title) : 'Hospital';
        wrapper.appendChild(titleEl);
        if (subtitle) {
          var subEl = document.createElement('div');
          subEl.className = 'popup-sub';
          subEl.textContent = String(subtitle);
          wrapper.appendChild(subEl);
        }
        return wrapper;
      }

      function createPinIcon(isSelected) {
        var pinClass = isSelected ? 'custom-hospital-pin selected-pin' : 'custom-hospital-pin';
        return L.divIcon({
          className: 'custom-pin-container',
          html: '<div class="' + pinClass + '"><svg viewBox="0 0 24 24"><path d="M19 10.5V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v4.5A5.5 5.5 0 0 0 10.5 16h3A5.5 5.5 0 0 0 19 10.5zM11 6h2v3h3v2h-3v3h-2v-3H8V9h3V6z"/></svg></div>',
          iconSize: [34, 34],
          iconAnchor: [17, 34],
          popupAnchor: [0, -32]
        });
      }

      var activeMarker = null;

      hospitals.forEach(function(h) {
        var isInitial = h.name === currentName || (Math.abs(h.latitude - currentLat) < 0.0001 && Math.abs(h.longitude - currentLng) < 0.0001);
        var marker = L.marker([h.latitude, h.longitude], { icon: createPinIcon(isInitial) }).addTo(map);
        marker.bindPopup(buildPopupEl(h.name, h.area));

        if (isInitial) {
          activeMarker = marker;
          marker.openPopup();
        }

        marker.on('click', function() {
          if (activeMarker && activeMarker !== marker) {
            activeMarker.setIcon(createPinIcon(false));
          }
          marker.setIcon(createPinIcon(true));
          activeMarker = marker;
          map.flyTo([h.latitude, h.longitude], 16, { duration: 0.8 });

          if (window.ReactNativeWebView) {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'SELECT_HOSPITAL',
              name: h.name,
              area: h.area,
              address: h.address,
              latitude: h.latitude,
              longitude: h.longitude
            }));
          }
        });
      });

      if (!activeMarker) {
        activeMarker = L.marker([currentLat, currentLng], { icon: createPinIcon(true) }).addTo(map);
        activeMarker.bindPopup(buildPopupEl(currentName, 'Selected location')).openPopup();
      }

      map.on('click', function(e) {
        var lat = e.latlng.lat;
        var lng = e.latlng.lng;

        if (activeMarker) {
          activeMarker.setLatLng([lat, lng]);
          activeMarker.setIcon(createPinIcon(true));
        } else {
          activeMarker = L.marker([lat, lng], { icon: createPinIcon(true) }).addTo(map);
        }

        activeMarker.bindPopup(buildPopupEl('Finding location name...', 'Please wait')).openPopup();

        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'MAP_TAP',
            latitude: lat,
            longitude: lng
          }));
        }
      });

      window.panToHospital = function(name, lat, lng, area) {
        if (activeMarker) {
          activeMarker.setLatLng([lat, lng]);
          activeMarker.setIcon(createPinIcon(true));
        } else {
          activeMarker = L.marker([lat, lng], { icon: createPinIcon(true) }).addTo(map);
        }
        activeMarker.bindPopup(buildPopupEl(name, area || '')).openPopup();
        map.flyTo([lat, lng], 16, { duration: 0.8 });
      };

      window.updateMarkerLocationName = function(name, area) {
        if (activeMarker) {
          activeMarker.bindPopup(buildPopupEl(name, area || '')).openPopup();
        }
      };

      window.zoomIn = function() { map.zoomIn(); };
      window.zoomOut = function() { map.zoomOut(); };

      setTimeout(function() { map.invalidateSize(); }, 300);
    } catch (e) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MAP_LOAD_ERROR' }));
      }
    }
  </script>
</body>
</html>`;
}

export function parseNominatimSearchResults(data: unknown): MapSearchResultItem[] {
  if (!Array.isArray(data)) return [];
  const results: MapSearchResultItem[] = [];
  for (const raw of data) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as {
      name?: unknown;
      display_name?: unknown;
      category?: unknown;
      type?: unknown;
      lat?: unknown;
      lon?: unknown;
    };
    const lat = Number(item.lat);
    const lng = Number(item.lon);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      continue;
    }

    const displayName =
      typeof item.display_name === "string" ? item.display_name : "";
    const parts = displayName
      .split(",")
      .map((s) => s.trim())
      .filter(
        (s) =>
          s.length > 0 &&
          !["Bangladesh", "Dhaka Division", "Dhaka District"].includes(s),
      );

    const primaryName =
      typeof item.name === "string" && item.name.trim()
        ? item.name.trim()
        : parts[0] || "Location";
    const area = parts.length > 1 ? parts.slice(1, 3).join(", ") : "Dhaka";
    const isHospital =
      item.category === "amenity" ||
      item.type === "hospital" ||
      item.type === "clinic" ||
      primaryName.toLowerCase().includes("hospital") ||
      primaryName.toLowerCase().includes("medical") ||
      primaryName.toLowerCase().includes("clinic");

    results.push({
      name: primaryName,
      area,
      address: parts.join(", "),
      latitude: lat,
      longitude: lng,
      isHospital,
    });
  }
  return results;
}

export function parseNominatimReverseGeocode(
  data: unknown,
  lat: number,
  lng: number,
): { name: string; area: string; address: string } | null {
  if (!data || typeof data !== "object") return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const record = data as {
    name?: unknown;
    display_name?: unknown;
    address?: Record<string, unknown>;
  };
  const addr = record.address && typeof record.address === "object" ? record.address : {};

  const pickStr = (val: unknown) =>
    typeof val === "string" && val.trim() ? val.trim() : "";

  const specificPlace =
    pickStr(record.name) ||
    pickStr(addr.hospital) ||
    pickStr(addr.clinic) ||
    pickStr(addr.doctors) ||
    pickStr(addr.health_post) ||
    pickStr(addr.pharmacy) ||
    pickStr(addr.amenity) ||
    pickStr(addr.building) ||
    pickStr(addr.office) ||
    pickStr(addr.school) ||
    pickStr(addr.college) ||
    pickStr(addr.university);

  const road = pickStr(addr.road) || pickStr(addr.pedestrian) || pickStr(addr.footway);
  const houseNumber = pickStr(addr.house_number);
  const quarter =
    pickStr(addr.quarter) ||
    pickStr(addr.suburb) ||
    pickStr(addr.neighbourhood) ||
    pickStr(addr.city_district);
  const city = pickStr(addr.city) || pickStr(addr.town) || pickStr(addr.county) || "Dhaka";

  let exactLocationName = "";
  if (specificPlace && specificPlace !== road) {
    exactLocationName = quarter ? `${specificPlace}, ${quarter}` : specificPlace;
  } else if (houseNumber && road && quarter) {
    exactLocationName = `${houseNumber}, ${road}, ${quarter}`;
  } else if (road && quarter) {
    exactLocationName = `${road}, ${quarter}`;
  } else if (road) {
    exactLocationName = `${road}, ${city}`;
  } else if (quarter) {
    exactLocationName = `${quarter}, ${city}`;
  } else {
    const displayName = pickStr(record.display_name);
    const segments = displayName
      .split(",")
      .map((s) => s.trim())
      .filter(
        (s) =>
          s.length > 0 &&
          ![
            "Bangladesh",
            "Dhaka Division",
            "Dhaka District",
            "Dhaka Metropolitan",
          ].includes(s),
      );
    exactLocationName = segments.slice(0, 2).join(", ") || `Location in ${city}`;
  }

  const suburb = pickStr(addr.suburb);
  const cleanAddress = [
    houseNumber,
    road,
    quarter,
    suburb && suburb !== quarter ? suburb : "",
    city,
    pickStr(addr.postcode),
  ]
    .filter(Boolean)
    .join(", ");

  const resolvedArea = quarter || city;
  const fallbackDisplay = pickStr(record.display_name);

  return {
    name: exactLocationName,
    area: resolvedArea,
    address: cleanAddress || fallbackDisplay || "Location confirmed on map",
  };
}

export function buildCompiledLocation(
  hospitalName?: string,
  floor?: string,
  ward?: string,
  bed?: string,
  notes?: string,
  address?: string,
): string {
  const parts: string[] = [];
  if (hospitalName?.trim()) {
    parts.push(hospitalName.trim());
  }
  if (
    address?.trim() &&
    !hospitalName?.trim().toLowerCase().includes(address.trim().toLowerCase())
  ) {
    parts.push(address.trim());
  }
  if (floor?.trim()) {
    const f = floor.trim();
    parts.push(
      f.toLowerCase().includes("floor") || f.toLowerCase().includes("level")
        ? f
        : `${f} Floor`,
    );
  }
  if (ward?.trim()) {
    const w = ward.trim();
    parts.push(
      w.toLowerCase().includes("ward") ||
        w.toLowerCase().includes("icu") ||
        w.toLowerCase().includes("ccu") ||
        w.toLowerCase().includes("cabin") ||
        w.toLowerCase().includes("unit")
        ? w
        : `Ward ${w}`,
    );
  }
  if (bed?.trim()) {
    const b = bed.trim();
    parts.push(b.toLowerCase().includes("bed") ? b : `Bed ${b}`);
  }
  if (notes?.trim()) {
    parts.push(`(${notes.trim()})`);
  }
  return parts.join(", ");
}

export async function fetchJsonWithTimeout(
  url: string,
  headers: Record<string, string>,
  timeoutMs: number,
  externalSignal?: AbortSignal,
): Promise<unknown> {
  const controller = new AbortController();
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers,
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}
