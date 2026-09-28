import { useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, Text, View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import * as Location from "expo-location";
import { EntregaStatus, FotoTipo } from "@watergo/contracts";
import {
  useAssinatura,
  useEnderecoEntrega,
  useEntrega,
  useFotosEntrega,
  useTransicionarEntrega,
  useUploadFoto,
} from "@/lib/api-hooks";
import { useLocationTracking } from "@/hooks/useLocationTracking";
import { usePhotoCapture } from "@/hooks/usePhotoCapture";
import { abrirGoogleMaps, abrirWaze } from "@/lib/navigation";
import { apiErrorMessage, apiFileUrl } from "@/lib/api-client";
import { Card, EmptyState, ErrorBanner, PrimaryButton, Screen, SectionTitle, StatusBadge } from "@/components/ui";
import { colors } from "@/theme/colors";

export default function EntregaDetalheScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: entrega, isLoading } = useEntrega(id);
  const { data: endereco } = useEnderecoEntrega(id);
  const { data: fotos } = useFotosEntrega(id);
  const { data: assinatura } = useAssinatura(id);
  const transicionar = useTransicionarEntrega(id!);
  const [error, setError] = useState<string | null>(null);
  const [checklistCarregado, setChecklistCarregado] = useState(false);

  const tracking = useLocationTracking(id, entrega?.status === EntregaStatus.EM_DESLOCAMENTO);

  if (isLoading || !entrega) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} />
      </Screen>
    );
  }

  async function transicionarStatus(status: EntregaStatus, extra?: { latitude?: number; longitude?: number }) {
    setError(null);
    try {
      await transicionar.mutateAsync({ status, ...extra });
    } catch (err) {
      setError(apiErrorMessage(err, "Não foi possível atualizar o status"));
    }
  }

  async function onChegar() {
    setError(null);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        setError("Permissão de localização necessária para registrar a chegada");
        return;
      }
      const position = await Location.getCurrentPositionAsync({});
      await transicionarStatus(EntregaStatus.CHEGUEI, {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
    } catch {
      setError("Não foi possível obter sua localização atual");
    }
  }

  function onFinalizarSemAssinatura() {
    Alert.alert(
      "Assinatura necessária",
      "Colete a assinatura do cliente antes de finalizar a entrega.",
      [{ text: "OK" }],
    );
  }

  const enderecoTexto = endereco
    ? `${endereco.logradouro}, ${endereco.numero} - ${endereco.bairro}, ${endereco.cidade}/${endereco.estado}`
    : "";

  const podeReportarOcorrencia = ![
    EntregaStatus.AGUARDANDO,
    EntregaStatus.FINALIZADO,
    EntregaStatus.CANCELADO,
    EntregaStatus.RECUSADO,
  ].includes(entrega.status);

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: true, title: `Entrega #${entrega.id.slice(-6).toUpperCase()}` }} />
      <ScrollView showsVerticalScrollIndicator={false}>
        {error && <ErrorBanner message={error} />}

        <Card>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontWeight: "700", fontSize: 16 }}>Status atual</Text>
            <StatusBadge status={entrega.status} />
          </View>
          {enderecoTexto ? <Text style={{ color: colors.textMuted, marginTop: 8 }}>{enderecoTexto}</Text> : null}
        </Card>

        {entrega.status === EntregaStatus.AGUARDANDO && (
          <Card>
            <SectionTitle>Nova solicitação de entrega</SectionTitle>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  label="Aceitar"
                  onPress={() => transicionarStatus(EntregaStatus.ACEITO)}
                  loading={transicionar.isPending}
                />
              </View>
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  label="Recusar"
                  variant="danger"
                  onPress={() => transicionarStatus(EntregaStatus.RECUSADO)}
                  loading={transicionar.isPending}
                />
              </View>
            </View>
          </Card>
        )}

        {entrega.status === EntregaStatus.ACEITO && (
          <Card>
            <SectionTitle>Preparação</SectionTitle>
            <ChecklistItem
              label="Fui até a base e carreguei o caminhão com água"
              checked={checklistCarregado}
              onToggle={() => setChecklistCarregado((c) => !c)}
            />
            <View style={{ marginTop: 12 }}>
              <PrimaryButton
                label="Iniciar viagem"
                onPress={() => transicionarStatus(EntregaStatus.EM_DESLOCAMENTO)}
                loading={transicionar.isPending}
                disabled={!checklistCarregado}
              />
            </View>
          </Card>
        )}

        {entrega.status === EntregaStatus.EM_DESLOCAMENTO && (
          <Card>
            <SectionTitle>Em deslocamento</SectionTitle>

            <View style={{ flexDirection: "row", gap: 16, marginBottom: 12 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: tracking.permission === "granted" ? colors.success : colors.danger,
                  }}
                />
                <Text style={{ fontSize: 12, fontWeight: "700", color: colors.text }}>
                  GPS {tracking.permission === "granted" ? "ATIVO" : "INATIVO"}
                </Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor:
                      tracking.syncState === "online"
                        ? colors.success
                        : tracking.syncState === "queued"
                          ? colors.warning
                          : colors.danger,
                  }}
                />
                <Text style={{ fontSize: 12, fontWeight: "700", color: colors.text }}>
                  {tracking.syncState === "online"
                    ? "Sincronização ONLINE"
                    : tracking.syncState === "queued"
                      ? `${tracking.queueSize} ponto(s) na fila`
                      : "Sincronização OFFLINE"}
                </Text>
              </View>
            </View>

            {tracking.errorMsg && <ErrorBanner message={tracking.errorMsg} />}

            <Text style={{ color: colors.textMuted, marginBottom: 12 }}>
              Sua localização está sendo compartilhada em tempo real com o cliente.
            </Text>
            <View style={{ flexDirection: "row", gap: 10, marginBottom: 10 }}>
              <View style={{ flex: 1 }}>
                <PrimaryButton label="Google Maps" variant="secondary" onPress={() => abrirGoogleMaps({ enderecoTexto })} />
              </View>
              <View style={{ flex: 1 }}>
                <PrimaryButton label="Waze" variant="secondary" onPress={() => abrirWaze({ enderecoTexto })} />
              </View>
            </View>
            <PrimaryButton label="Cheguei ao destino" onPress={onChegar} loading={transicionar.isPending} />
          </Card>
        )}

        {entrega.status === EntregaStatus.CHEGUEI && (
          <Card>
            <SectionTitle>Chegada registrada</SectionTitle>
            <PrimaryButton
              label="Iniciar descarga"
              onPress={() => transicionarStatus(EntregaStatus.DESCARREGANDO)}
              loading={transicionar.isPending}
            />
          </Card>
        )}

        {(entrega.status === EntregaStatus.DESCARREGANDO || entrega.status === EntregaStatus.ENTREGUE) && (
          <FotosSection entregaId={entrega.id} fotos={fotos ?? []} />
        )}

        {entrega.status === EntregaStatus.DESCARREGANDO && (
          <Card>
            <PrimaryButton
              label="Finalizar descarga"
              onPress={() => transicionarStatus(EntregaStatus.ENTREGUE)}
              loading={transicionar.isPending}
            />
          </Card>
        )}

        {entrega.status === EntregaStatus.ENTREGUE && (
          <Card>
            <SectionTitle>Assinatura do cliente</SectionTitle>
            {assinatura ? (
              <View>
                <Text style={{ color: colors.success, marginBottom: 12, fontWeight: "600" }}>
                  ✓ Assinatura coletada de {assinatura.clienteNome}
                </Text>
                <PrimaryButton
                  label="Finalizar entrega"
                  onPress={() => transicionarStatus(EntregaStatus.FINALIZADO)}
                  loading={transicionar.isPending}
                />
              </View>
            ) : (
              <View>
                <Text style={{ color: colors.textMuted, marginBottom: 12 }}>
                  Colete a assinatura do cliente para concluir a entrega.
                </Text>
                <PrimaryButton
                  label="Coletar assinatura"
                  onPress={() => router.push(`/entrega/${entrega.id}/assinatura`)}
                />
                <View style={{ marginTop: 10 }}>
                  <PrimaryButton label="Finalizar entrega" variant="secondary" onPress={onFinalizarSemAssinatura} />
                </View>
              </View>
            )}
          </Card>
        )}

        {entrega.status === EntregaStatus.FINALIZADO && (
          <Card>
            <SectionTitle>Entrega finalizada</SectionTitle>
            <Text style={{ color: colors.success, fontWeight: "600" }}>
              ✓ Concluída em {entrega.finalizadaEm ? new Date(entrega.finalizadaEm).toLocaleString("pt-BR") : "-"}
            </Text>
          </Card>
        )}

        {podeReportarOcorrencia && (
          <Card>
            <PrimaryButton
              label="Reportar ocorrência"
              variant="secondary"
              onPress={() => router.push(`/entrega/${entrega.id}/ocorrencia`)}
            />
          </Card>
        )}
      </ScrollView>
    </Screen>
  );
}

function ChecklistItem({ label, checked, onToggle }: { label: string; checked: boolean; onToggle: () => void }) {
  return (
    <Pressable style={{ flexDirection: "row", alignItems: "center", paddingVertical: 6 }} onPress={onToggle}>
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: 4,
          borderWidth: 2,
          borderColor: checked ? colors.primary : colors.border,
          backgroundColor: checked ? colors.primary : "transparent",
          marginRight: 10,
        }}
      />
      <Text>{label}</Text>
    </Pressable>
  );
}

function FotosSection({ entregaId, fotos }: { entregaId: string; fotos: any[] }) {
  const { capture, error: cameraError } = usePhotoCapture();
  const uploadFoto = useUploadFoto(entregaId);
  const [enviando, setEnviando] = useState<FotoTipo | null>(null);

  const temDepois = fotos.some((f) => f.tipo === FotoTipo.DEPOIS);

  async function onCapturar(tipo: FotoTipo) {
    const uri = await capture();
    if (!uri) return;
    setEnviando(tipo);
    try {
      await uploadFoto.mutateAsync({ tipo, uri });
    } finally {
      setEnviando(null);
    }
  }

  return (
    <Card>
      <SectionTitle>Fotos da entrega</SectionTitle>
      {cameraError && <ErrorBanner message={cameraError} />}

      <View style={{ flexDirection: "row", gap: 10, marginBottom: 12 }}>
        <View style={{ flex: 1 }}>
          <PrimaryButton
            label="Foto antes"
            variant="secondary"
            onPress={() => onCapturar(FotoTipo.ANTES)}
            loading={enviando === FotoTipo.ANTES}
          />
        </View>
        <View style={{ flex: 1 }}>
          <PrimaryButton
            label="Foto depois"
            variant="secondary"
            onPress={() => onCapturar(FotoTipo.DEPOIS)}
            loading={enviando === FotoTipo.DEPOIS}
          />
        </View>
      </View>

      {fotos.length === 0 ? (
        <EmptyState title="Nenhuma foto registrada ainda" />
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {fotos.map((f) => (
            <Image
              key={f.id}
              source={{ uri: apiFileUrl(f.url) }}
              style={{ width: 80, height: 80, borderRadius: 8 }}
            />
          ))}
        </View>
      )}
      {!temDepois && <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 8 }}>Recomendado: registre ao menos uma foto do "depois".</Text>}
    </Card>
  );
}
