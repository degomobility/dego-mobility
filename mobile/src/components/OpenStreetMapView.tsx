import React, { useEffect, useRef, useState } from "react";
import {
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import WebView, { WebViewMessageEvent } from "react-native-webview";
import { MapCoordinate } from "../api";

export interface OSMMapMarker {
  id: string;
  coordinate: MapCoordinate;
  title: string;
  description?: string;
  color?: string;
  icon?: "car";
}

interface OpenStreetMapViewProps {
  center: MapCoordinate;
  markers: OSMMapMarker[];
  route: MapCoordinate[];
  theme: "dark" | "light";
  onPress?: (coordinate: MapCoordinate) => void;
  recenterKey?: number;
  style?: StyleProp<ViewStyle>;
}

type MapMessage =
  | { type: "ready" }
  | { type: "press"; latitude: number; longitude: number }
  | { type: "error"; message?: string };

const MAP_HTML = `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
  <style>
    html, body, #map { width: 100%; height: 100%; margin: 0; padding: 0; }
    body { font-family: sans-serif; background: #e8eef0; }
    .leaflet-container { background: #e8eef0; }
    .dark-mode .leaflet-container { background: #172127; }
    .dark-mode .leaflet-tile { filter: brightness(.72) invert(1) hue-rotate(180deg) saturate(.55) contrast(1.05); }
    .dark-mode .leaflet-control-zoom a,
    .dark-mode .leaflet-popup-content-wrapper,
    .dark-mode .leaflet-popup-tip { color: #eaf2f4; background: #171e22; }
    .dego-marker-wrap { background: transparent; border: 0; }
    .dego-marker {
      display: flex; width: 34px; height: 34px; align-items: center;
      justify-content: center; border: 3px solid white; border-radius: 50%;
      box-shadow: 0 2px 6px #0008; color: white; font-size: 17px;
    }
    .leaflet-popup-content { margin: 9px 12px; }
    .leaflet-control-attribution { font-size: 10px !important; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    (function () {
      function send(message) {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify(message));
        }
      }

      var leafletScript = document.createElement("script");
      leafletScript.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      leafletScript.onload = function () {
        var map = L.map("map", { zoomControl: true, attributionControl: true })
          .setView([-1.6585, 29.2205], 14);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
        }).addTo(map);
        var markersLayer = L.layerGroup().addTo(map);
        var routeLayer = L.layerGroup().addTo(map);
        var lastCenter = null;
        var lastRecenterKey = null;

        map.on("click", function (event) {
          send({
            type: "press",
            latitude: event.latlng.lat,
            longitude: event.latlng.lng
          });
        });

        window.updateMap = function (data) {
          document.documentElement.classList.toggle("dark-mode", data.theme === "dark");

          var centerChanged = !lastCenter ||
            lastCenter.latitude !== data.center.latitude ||
            lastCenter.longitude !== data.center.longitude;
          var recenterRequested = lastRecenterKey !== data.recenterKey;
          if (centerChanged || recenterRequested) {
            map.setView([data.center.latitude, data.center.longitude], 14);
            lastCenter = data.center;
            lastRecenterKey = data.recenterKey;
          }

          markersLayer.clearLayers();
          data.markers.forEach(function (item) {
            var color = /^#[0-9a-f]{6}$/i.test(item.color || "")
              ? item.color
              : "#00a8c4";
            var iconContent = item.icon === "car" ? "🚗" : "";
            var icon = L.divIcon({
              className: "dego-marker-wrap",
              html: '<span class="dego-marker" style="background-color:' +
                color + '">' + iconContent + '</span>',
              iconSize: [34, 34],
              iconAnchor: [17, 17]
            });
            var marker = L.marker(
              [item.coordinate.latitude, item.coordinate.longitude],
              { icon: icon }
            ).addTo(markersLayer);
            if (item.title || item.description) {
              var popup = document.createElement("div");
              var title = document.createElement("strong");
              title.textContent = item.title || "";
              popup.appendChild(title);
              if (item.description) {
                var description = document.createElement("div");
                description.textContent = item.description;
                popup.appendChild(description);
              }
              marker.bindPopup(popup);
            }
          });

          routeLayer.clearLayers();
          if (data.route.length > 1) {
            L.polyline(data.route.map(function (point) {
              return [point.latitude, point.longitude];
            }), { color: "#00bcd4", weight: 5, opacity: 0.9 }).addTo(routeLayer);
          }
          setTimeout(function () { map.invalidateSize(); }, 50);
        };

        send({ type: "ready" });
      };
      leafletScript.onerror = function () {
        send({ type: "error", message: "Map library could not be loaded." });
      };
      document.head.appendChild(leafletScript);
    })();
  </script>
</body>
</html>`;

function isMapMessage(value: unknown): value is MapMessage {
  if (typeof value !== "object" || value === null || !("type" in value)) {
    return false;
  }
  if (value.type === "ready") {
    return true;
  }
  if (value.type === "error") {
    return !("message" in value) || typeof value.message === "string";
  }
  return (
    value.type === "press" &&
    "latitude" in value &&
    typeof value.latitude === "number" &&
    Number.isFinite(value.latitude) &&
    "longitude" in value &&
    typeof value.longitude === "number" &&
    Number.isFinite(value.longitude)
  );
}

export function OpenStreetMapView({
  center,
  markers,
  route,
  theme,
  onPress,
  recenterKey = 0,
  style,
}: OpenStreetMapViewProps) {
  const webViewRef = useRef<WebView<{}>>(null);
  const isReady = useRef(false);
  const latestPayload = useRef("");
  const onPressRef = useRef(onPress);
  const [error, setError] = useState("");

  const payload = JSON.stringify({
    center,
    markers,
    route,
    theme,
    recenterKey,
  }).replace(/</g, "\\u003c");
  latestPayload.current = payload;

  useEffect(() => {
    onPressRef.current = onPress;
  }, [onPress]);

  useEffect(() => {
    if (isReady.current) {
      webViewRef.current?.injectJavaScript(
        `window.updateMap(${payload}); true;`,
      );
    }
  }, [payload]);

  function handleMessage(event: WebViewMessageEvent) {
    let message: unknown;
    try {
      message = JSON.parse(event.nativeEvent.data);
    } catch {
      setError("The map returned an invalid response.");
      return;
    }

    if (!isMapMessage(message)) {
      setError("The map returned an invalid response.");
      return;
    }
    if (message.type === "ready") {
      isReady.current = true;
      webViewRef.current?.injectJavaScript(
        `window.updateMap(${latestPayload.current}); true;`,
      );
      setError("");
    } else if (message.type === "error") {
      setError(message.message || "The map could not be loaded.");
    } else {
      onPressRef.current?.({
        latitude: message.latitude,
        longitude: message.longitude,
      });
    }
  }

  return (
    <View style={[styles.container, style]}>
      <WebView<{}>
        ref={webViewRef}
        source={{ html: MAP_HTML, baseUrl: "https://dego-map.local/" }}
        originWhitelist={["*"]}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        userAgent="DEGO-Mobility/1.0 (contact: degomobility@gmail.com)"
        style={styles.webView}
        onMessage={handleMessage}
        onError={(event) =>
          setError(event.nativeEvent.description || "The map could not be loaded.")
        }
      />
      {!!error && (
        <View
          pointerEvents="none"
          style={[
            styles.errorOverlay,
            theme === "dark" && styles.errorOverlayDark,
          ]}
        >
          <Text
            style={[
              styles.errorText,
              theme === "dark" && styles.errorTextDark,
            ]}
          >
            {error}
          </Text>
          <Text
            style={[
              styles.errorHint,
              theme === "dark" && styles.errorHintDark,
            ]}
          >
            Check your internet connection.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: "hidden",
  },
  webView: {
    flex: 1,
    backgroundColor: "transparent",
  },
  errorOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#e8eef0",
  },
  errorOverlayDark: {
    backgroundColor: "#172127",
  },
  errorText: {
    color: "#263238",
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center",
  },
  errorTextDark: {
    color: "#eaf2f4",
  },
  errorHint: {
    color: "#52616a",
    fontSize: 12,
    marginTop: 6,
    textAlign: "center",
  },
  errorHintDark: {
    color: "#b7cbd0",
  },
});
