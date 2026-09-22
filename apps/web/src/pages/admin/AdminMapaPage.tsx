import { useEffect, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import { SocketEvent } from "@watergo/contracts";
import { PageHeader } from "@/components/PageHeader";
import { LoadingState, EmptyState } from "@/components/Feedback";
import { getSocket } from "@/lib/socket";
import { useEntregasAdmin } from "@/lib/api-hooks";

interface Posicao {
  entregaId: string;
  lat: number;
  lng: number;
}

export default function AdminMapaPage() {
  const { data: entregas, isLoading } = useEntregasAdmin();
  const [posicoes, setPosicoes] = useState<Record<string, Posicao>>({});

  const ativas = entregas?.filter((e: any) => e.status === "EM_DESLOCAMENTO") ?? [];

  useEffect(() => {
    const socket = getSocket();
    if (!socket.connected) socket.connect();
    ativas.forEach((e: any) => socket.emit("entrega.subscribe", e.id));

    function onLocation(payload: any) {
      setPosicoes((prev) => ({
        ...prev,
        [payload.entregaId]: { entregaId: payload.entregaId, lat: payload.latitude, lng: payload.longitude },
      }));
    }

    socket.on(SocketEvent.MOTORISTA_LOCATION, onLocation);
    return () => {
      socket.off(SocketEvent.MOTORISTA_LOCATION, onLocation);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entregas]);

  if (isLoading) return <LoadingState />;

  const pontos = Object.values(posicoes);
  const centro = pontos[0] ?? { lat: -23.5505, lng: -46.6333 };

  return (
    <div>
      <PageHeader title="Mapa operacional" subtitle={`${ativas.length} entrega(s) em deslocamento`} />
      {ativas.length === 0 ? (
        <EmptyState title="Nenhuma entrega em deslocamento no momento" />
      ) : (
        <div className="map-container" style={{ height: 500 }}>
          <MapContainer center={[centro.lat, centro.lng]} zoom={12} style={{ height: "100%", width: "100%" }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {pontos.map((p) => (
              <Marker key={p.entregaId} position={[p.lat, p.lng]}>
                <Popup>Entrega {p.entregaId.slice(-6)}</Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      )}
    </div>
  );
}
