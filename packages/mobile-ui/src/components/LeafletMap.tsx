import { useEffect, useMemo, useRef } from "react";
import { StyleSheet, View } from "react-native";
import WebView from "react-native-webview";

export interface MapMarker {
  id: string;
  latitude: number;
  longitude: number;
  label: string;
  color?: string;
}

interface LeafletMapProps {
  markers: MapMarker[];
  zoom?: number;
  height?: number;
}

function buildHtml(markers: MapMarker[], zoom: number): string {
  const center = markers[0] ?? { latitude: -23.5505, longitude: -46.6333 };
  const markersJson = JSON.stringify(markers);
  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { height: 100%; margin: 0; padding: 0; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    var map = L.map('map', { zoomControl: true }).setView([${center.latitude}, ${center.longitude}], ${zoom});
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    var markers = {};

    function upsertMarker(m) {
      if (markers[m.id]) {
        markers[m.id].setLatLng([m.latitude, m.longitude]);
      } else {
        markers[m.id] = L.marker([m.latitude, m.longitude], {
          title: m.label
        }).addTo(map).bindPopup(m.label);
      }
    }

    function setMarkers(list) {
      list.forEach(upsertMarker);
    }

    function recenter(lat, lng) {
      map.setView([lat, lng], map.getZoom());
    }

    setMarkers(${markersJson});

    document.addEventListener('message', function (event) {
      handleMessage(event.data);
    });
    window.addEventListener('message', function (event) {
      handleMessage(event.data);
    });

    function handleMessage(raw) {
      try {
        var msg = JSON.parse(raw);
        if (msg.type === 'setMarkers') {
          setMarkers(msg.markers);
          if (msg.recenter && msg.markers[0]) {
            recenter(msg.markers[0].latitude, msg.markers[0].longitude);
          }
        }
      } catch (e) {}
    }
  </script>
</body>
</html>`;
}

export function LeafletMap({ markers, zoom = 14, height = 260 }: LeafletMapProps) {
  const webviewRef = useRef<WebView>(null);
  const initialHtml = useMemo(() => buildHtml(markers, zoom), []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!webviewRef.current) return;
    const payload = JSON.stringify({ type: "setMarkers", markers, recenter: true });
    webviewRef.current.postMessage(payload);
  }, [markers]);

  return (
    <View style={[styles.container, { height }]}>
      <WebView
        ref={webviewRef}
        originWhitelist={["*"]}
        source={{ html: initialHtml }}
        style={styles.webview}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { borderRadius: 12, overflow: "hidden" },
  webview: { flex: 1, backgroundColor: "transparent" },
});
