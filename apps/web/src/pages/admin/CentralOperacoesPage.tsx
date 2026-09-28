import { useEffect, useMemo, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import { useNavigate } from "react-router-dom";
import { SocketEvent } from "@watergo/contracts";
import { PageHeader, StatCard } from "@/components/PageHeader";
import { LoadingState, EmptyState } from "@/components/Feedback";
import { getSocket } from "@/lib/socket";
import { useTrackingDrivers } from "@/lib/api-hooks";

// Ícones default do Leaflet não carregam via bundler sem esta correção
// (mesmo ajuste já usado em LiveTrackingMap.tsx).
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

interface FleetDriver {
  driverId: string;
  driverName: string;
  connectionStatus: "ONLINE" | "STALE";
  operationalStatus: string;
  lat: number;
  lng: number;
  speed?: number;
  heading?: number;
  lastUpdatedAt: string;
  vehicle: { id: string; placa: string; modelo: string } | null;
  delivery: {
    id: string;
    clienteNome: string;
    tipoAgua: string;
    quantidadeLitros: number;
    destino: { lat: number; lng: number } | null;
  } | null;
}

const OPERATIONAL_LABELS: Record<string, string> = {
  EM_DESLOCAMENTO: "Em rota",
  CHEGUEI: "Chegou",
  DESCARREGANDO: "Descarregando",
  AGUARDANDO: "Aguardando",
};

const FILTERS = [
  { key: "todos", label: "Todos" },
  { key: "online", label: "Online" },
  { key: "EM_DESLOCAMENTO", label: "Em rota" },
  { key: "CHEGUEI", label: "Chegou" },
  { key: "DESCARREGANDO", label: "Descarregando" },
  { key: "STALE", label: "Instável" },
] as const;

function Recenter({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], map.getZoom());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng]);
  return null;
}

function statusTone(driver: FleetDriver): "success" | "warning" | "danger" | "neutral" {
  if (driver.connectionStatus === "STALE") return "danger";
  if (driver.operationalStatus === "DESCARREGANDO" || driver.operationalStatus === "CHEGUEI") return "warning";
  return "success";
}

export default function CentralOperacoesPage() {
  const navigate = useNavigate();
  const { data, isLoading, refetch } = useTrackingDrivers();
  const [drivers, setDrivers] = useState<FleetDriver[]>([]);
  const [filtro, setFiltro] = useState<(typeof FILTERS)[number]["key"]>("todos");
  const [busca, setBusca] = useState("");
  const [selecionadoId, setSelecionadoId] = useState<string | null>(null);

  useEffect(() => {
    if (Array.isArray(data)) setDrivers(data);
  }, [data]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket.connected) socket.connect();

    function onLocation(payload: any) {
      setDrivers((prev) => {
        const idx = prev.findIndex((d) => d.driverId === payload.driverId);
        if (idx === -1) {
          // motorista novo em campo: busca snapshot completo em vez de
          // montar um registro incompleto a partir do evento de posição
          refetch();
          return prev;
        }
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          lat: payload.latitude,
          lng: payload.longitude,
          speed: payload.velocidade ?? next[idx].speed,
          heading: payload.heading ?? next[idx].heading,
          lastUpdatedAt: payload.timestamp,
          connectionStatus: "ONLINE",
        };
        return next;
      });
    }

    function onTrackingChange() {
      refetch();
    }

    socket.on(SocketEvent.DRIVER_LOCATION_UPDATED, onLocation);
    socket.on(SocketEvent.DRIVER_TRACKING_STARTED, onTrackingChange);
    socket.on(SocketEvent.DRIVER_TRACKING_STOPPED, onTrackingChange);
    return () => {
      socket.off(SocketEvent.DRIVER_LOCATION_UPDATED, onLocation);
      socket.off(SocketEvent.DRIVER_TRACKING_STARTED, onTrackingChange);
      socket.off(SocketEvent.DRIVER_TRACKING_STOPPED, onTrackingChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtrados = useMemo(() => {
    return drivers.filter((d) => {
      if (filtro === "online" && d.connectionStatus !== "ONLINE") return false;
      if (filtro !== "todos" && filtro !== "online") {
        if (filtro === "STALE" && d.connectionStatus !== "STALE") return false;
        if (filtro !== "STALE" && d.operationalStatus !== filtro) return false;
      }
      if (busca.trim()) {
        const alvo = busca.toLowerCase();
        const campos = [
          d.driverName,
          d.vehicle?.placa,
          d.delivery?.id,
          d.delivery?.clienteNome,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!campos.includes(alvo)) return false;
      }
      return true;
    });
  }, [drivers, filtro, busca]);

  const selecionado = drivers.find((d) => d.driverId === selecionadoId) ?? null;

  const kpiOnline = drivers.filter((d) => d.connectionStatus === "ONLINE").length;
  const kpiEmRota = drivers.filter((d) => d.operationalStatus === "EM_DESLOCAMENTO").length;
  const kpiDescarga = drivers.filter((d) => d.operationalStatus === "DESCARREGANDO").length;

  if (isLoading) return <LoadingState label="Carregando central de operações..." />;

  const centro = selecionado ?? filtrados[0] ?? drivers[0];

  return (
    <div>
      <PageHeader
        title="Central de Operações"
        subtitle="Rastreamento da frota em tempo real"
        action={
          <span className="badge badge-success">
            <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: 4, background: "currentColor", marginRight: 6 }} />
            TEMPO REAL
          </span>
        }
      />

      <div className="grid grid-cols-4 mt-4" style={{ marginBottom: 16 }}>
        <StatCard label="Online" value={kpiOnline} />
        <StatCard label="Em rota" value={kpiEmRota} />
        <StatCard label="Descarregando" value={kpiDescarga} />
        <StatCard label="Total ativos" value={drivers.length} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "340px 1fr", gap: 16, alignItems: "start" }}>
        <div className="card" style={{ maxHeight: 620, display: "flex", flexDirection: "column" }}>
          <input
            className="form-input"
            placeholder="Buscar motorista, placa, pedido..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            style={{ marginBottom: 10 }}
          />
          <div className="flex gap-2" style={{ flexWrap: "wrap", marginBottom: 12 }}>
            {FILTERS.map((f) => (
              <button
                key={f.key}
                className={`btn btn-sm ${filtro === f.key ? "btn-primary" : "btn-secondary"}`}
                onClick={() => setFiltro(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div style={{ overflowY: "auto", flex: 1 }}>
            {filtrados.length === 0 && <EmptyState title="Nenhum motorista ativo" description="Assim que uma entrega entrar em deslocamento, ela aparece aqui." />}
            {filtrados.map((d) => (
              <div
                key={d.driverId}
                onClick={() => setSelecionadoId(d.driverId)}
                style={{
                  padding: "10px 8px",
                  borderRadius: 8,
                  cursor: "pointer",
                  marginBottom: 4,
                  background: selecionadoId === d.driverId ? "var(--color-primary-soft)" : "transparent",
                }}
              >
                <div className="flex justify-between items-center">
                  <strong style={{ fontSize: 14 }}>{d.driverName}</strong>
                  <span className={`badge badge-${statusTone(d)}`}>
                    {d.connectionStatus === "STALE" ? "Instável" : OPERATIONAL_LABELS[d.operationalStatus] ?? d.operationalStatus}
                  </span>
                </div>
                <div className="text-sm text-muted">
                  {d.vehicle?.placa ?? "-"} · {d.delivery?.clienteNome ?? "-"}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          {drivers.length === 0 ? (
            <div className="card" style={{ height: 560 }}>
              <EmptyState
                title="Nenhuma entrega em deslocamento no momento"
                description="O mapa é preenchido automaticamente assim que um motorista iniciar uma viagem."
              />
            </div>
          ) : (
            <div className="map-container" style={{ height: 560 }}>
              <MapContainer center={centro ? [centro.lat, centro.lng] : [-23.5505, -46.6333]} zoom={12} style={{ height: "100%", width: "100%" }}>
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {filtrados.map((d) => (
                  <Marker key={d.driverId} position={[d.lat, d.lng]} eventHandlers={{ click: () => setSelecionadoId(d.driverId) }}>
                    <Popup>
                      <strong>{d.driverName}</strong>
                      <br />
                      {OPERATIONAL_LABELS[d.operationalStatus] ?? d.operationalStatus}
                      <br />
                      {d.vehicle?.placa}
                    </Popup>
                  </Marker>
                ))}
                {selecionado && <Recenter lat={selecionado.lat} lng={selecionado.lng} />}
              </MapContainer>
            </div>
          )}
        </div>
      </div>

      {selecionado && (
        <div className="card mt-4">
          <div className="flex justify-between items-center" style={{ marginBottom: 12 }}>
            <h3 style={{ margin: 0 }}>{selecionado.driverName}</h3>
            <button className="btn btn-secondary btn-sm" onClick={() => setSelecionadoId(null)}>
              Fechar
            </button>
          </div>
          <div className="grid grid-cols-3 text-sm">
            <div>
              <strong>Status:</strong> {OPERATIONAL_LABELS[selecionado.operationalStatus] ?? selecionado.operationalStatus}
              {selecionado.connectionStatus === "STALE" && " (conexão instável)"}
            </div>
            <div>
              <strong>Veículo:</strong> {selecionado.vehicle ? `${selecionado.vehicle.placa} (${selecionado.vehicle.modelo})` : "-"}
            </div>
            <div>
              <strong>Velocidade:</strong> {selecionado.speed != null ? `${Math.round(selecionado.speed * 3.6)} km/h` : "-"}
            </div>
            <div>
              <strong>Cliente:</strong> {selecionado.delivery?.clienteNome ?? "-"}
            </div>
            <div>
              <strong>Pedido:</strong> {selecionado.delivery ? `${selecionado.delivery.tipoAgua} · ${selecionado.delivery.quantidadeLitros}L` : "-"}
            </div>
            <div>
              <strong>Última atualização:</strong> {new Date(selecionado.lastUpdatedAt).toLocaleTimeString("pt-BR")}
            </div>
          </div>
          <div className="flex gap-2 mt-4">
            {selecionado.delivery && (
              <button className="btn btn-primary btn-sm" onClick={() => navigate(`/admin/entregas`)}>
                Ver entrega
              </button>
            )}
            <button className="btn btn-secondary btn-sm" onClick={() => setSelecionadoId(selecionado.driverId)}>
              Centralizar no mapa
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
