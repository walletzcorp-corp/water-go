import { useEffect, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import { SocketEvent } from "@watergo/contracts";
import { getSocket } from "@/lib/socket";

// Ícones default do Leaflet não carregam via bundler sem esta correção.
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

function Recenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng]);
  }, [lat, lng, map]);
  return null;
}

export function LiveTrackingMap({
  entregaId,
  initialLat,
  initialLng,
}: {
  entregaId: string;
  initialLat?: number;
  initialLng?: number;
}) {
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(
    initialLat && initialLng ? { lat: initialLat, lng: initialLng } : null,
  );

  useEffect(() => {
    if (initialLat && initialLng) {
      setPosition({ lat: initialLat, lng: initialLng });
    }
  }, [initialLat, initialLng]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket.connected) socket.connect();
    socket.emit("entrega.subscribe", entregaId);

    function onLocation(payload: any) {
      if (payload.entregaId === entregaId) {
        setPosition({ lat: payload.latitude, lng: payload.longitude });
      }
    }

    socket.on(SocketEvent.MOTORISTA_LOCATION, onLocation);
    return () => {
      socket.off(SocketEvent.MOTORISTA_LOCATION, onLocation);
    };
  }, [entregaId]);

  if (!position) {
    return (
      <div className="map-container flex items-center justify-center text-muted">
        Aguardando o motorista iniciar o deslocamento...
      </div>
    );
  }

  return (
    <div className="map-container">
      <MapContainer center={[position.lat, position.lng]} zoom={14} style={{ height: "100%", width: "100%" }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={[position.lat, position.lng]}>
          <Popup>Caminhão a caminho</Popup>
        </Marker>
        <Recenter lat={position.lat} lng={position.lng} />
      </MapContainer>
    </div>
  );
}
