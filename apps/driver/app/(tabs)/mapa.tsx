import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import * as Location from "expo-location";
import { router } from "expo-router";
import { EntregaStatus } from "@watergo/contracts";
import { Card, EmptyState, ErrorBanner, LeafletMap, PrimaryButton, Screen, SectionTitle, colors } from "@watergo/mobile-ui";
import type { MapMarker } from "@watergo/mobile-ui";
import { StatusBadge } from "@/components/ui";
import { useEnderecoEntrega, useMinhasEntregas } from "@/lib/api-hooks";

const EM_ANDAMENTO = [EntregaStatus.EM_DESLOCAMENTO, EntregaStatus.CHEGUEI, EntregaStatus.DESCARREGANDO];

export default function MapaScreen() {
  const { data: entregas } = useMinhasEntregas();
  const entregaAtiva = entregas?.find((e: any) => EM_ANDAMENTO.includes(e.status));
  const { data: endereco } = useEnderecoEntrega(entregaAtiva?.id);
  const [minhaPosicao, setMinhaPosicao] = useState<Location.LocationObjectCoords | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!entregaAtiva) return;
    let subscription: Location.LocationSubscription | null = null;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setError("Permissão de localização negada.");
        return;
      }
      subscription = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, timeInterval: 5000, distanceInterval: 15 },
        (position) => setMinhaPosicao(position.coords),
      );
    })();

    return () => subscription?.remove();
    // depende apenas do id: `entregas` é repolado periodicamente e criaria
    // um novo objeto a cada refetch, reiniciando o watcher sem necessidade
  }, [entregaAtiva?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!entregaAtiva) {
    return (
      <Screen>
        <SectionTitle>Mapa</SectionTitle>
        <Card>
          <EmptyState
            title="Nenhuma entrega em andamento"
            description="Quando você iniciar um deslocamento, sua posição e o destino aparecerão aqui."
          />
        </Card>
      </Screen>
    );
  }

  const markers: MapMarker[] = [];
  if (minhaPosicao) {
    markers.push({ id: "motorista", latitude: minhaPosicao.latitude, longitude: minhaPosicao.longitude, label: "Você" });
  }
  if (endereco?.latitude != null && endereco?.longitude != null) {
    markers.push({ id: "destino", latitude: endereco.latitude, longitude: endereco.longitude, label: "Destino" });
  }

  return (
    <Screen>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <SectionTitle>Mapa</SectionTitle>
        <StatusBadge status={entregaAtiva.status} />
      </View>

      {error && <ErrorBanner message={error} />}

      {markers.length === 0 ? (
        <Card>
          <Text style={{ color: colors.textMuted }}>Obtendo sua localização...</Text>
        </Card>
      ) : (
        <Card style={{ padding: 0, overflow: "hidden" }}>
          <LeafletMap markers={markers} height={360} />
        </Card>
      )}

      {endereco && (
        <Card>
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>
            {endereco.logradouro}, {endereco.numero} - {endereco.bairro}, {endereco.cidade}/{endereco.estado}
          </Text>
        </Card>
      )}

      <PrimaryButton label="Ver detalhes da entrega" variant="secondary" onPress={() => router.push(`/entrega/${entregaAtiva.id}`)} />
    </Screen>
  );
}
