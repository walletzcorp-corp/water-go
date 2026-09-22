import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EntregaStatus } from "@watergo/contracts";
import { apiClient } from "./api-client";

export function useMinhasEntregas() {
  return useQuery({
    queryKey: ["entregas", "minhas"],
    queryFn: async () => (await apiClient.get("/entregas/minhas")).data,
    refetchInterval: 15000,
  });
}

export function useEntrega(id: string | undefined) {
  return useQuery({
    queryKey: ["entregas", id],
    queryFn: async () => (await apiClient.get(`/entregas/${id}`)).data,
    enabled: Boolean(id),
    refetchInterval: 10000,
  });
}

export function useEnderecoEntrega(entregaId: string | undefined) {
  return useQuery({
    queryKey: ["endereco-entrega", entregaId],
    queryFn: async () => (await apiClient.get(`/entregas/${entregaId}/endereco`)).data,
    enabled: Boolean(entregaId),
  });
}

export function useTransicionarEntrega(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { status: EntregaStatus; latitude?: number; longitude?: number }) =>
      (await apiClient.patch(`/entregas/${id}/status`, payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["entregas", id] });
      qc.invalidateQueries({ queryKey: ["entregas", "minhas"] });
    },
  });
}

export function useFotosEntrega(entregaId: string | undefined) {
  return useQuery({
    queryKey: ["fotos", entregaId],
    queryFn: async () => (await apiClient.get(`/entregas/${entregaId}/fotos`)).data,
    enabled: Boolean(entregaId),
  });
}

export function useUploadFoto(entregaId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ tipo, uri }: { tipo: string; uri: string }) => {
      const formData = new FormData();
      formData.append("tipo", tipo);
      formData.append("file", {
        uri,
        name: `foto-${Date.now()}.jpg`,
        type: "image/jpeg",
      } as unknown as Blob);
      return (
        await apiClient.post(`/entregas/${entregaId}/fotos`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        })
      ).data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["fotos", entregaId] }),
  });
}

export function useAssinatura(entregaId: string | undefined) {
  return useQuery({
    queryKey: ["assinatura", entregaId],
    queryFn: async () => (await apiClient.get(`/entregas/${entregaId}/assinatura`)).data,
    enabled: Boolean(entregaId),
  });
}

export function useEnviarAssinatura(entregaId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      clienteNome: string;
      imagemBase64: string;
      latitude?: number;
      longitude?: number;
    }) => (await apiClient.post(`/entregas/${entregaId}/assinatura`, payload)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["assinatura", entregaId] }),
  });
}

export function useCriarOcorrencia(entregaId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      tipo: string;
      descricao?: string;
      latitude?: number;
      longitude?: number;
      fotoUri?: string;
    }) => {
      const formData = new FormData();
      formData.append("tipo", payload.tipo);
      if (payload.descricao) formData.append("descricao", payload.descricao);
      if (payload.latitude !== undefined) formData.append("latitude", String(payload.latitude));
      if (payload.longitude !== undefined) formData.append("longitude", String(payload.longitude));
      if (payload.fotoUri) {
        formData.append("file", {
          uri: payload.fotoUri,
          name: `ocorrencia-${Date.now()}.jpg`,
          type: "image/jpeg",
        } as unknown as Blob);
      }
      return (
        await apiClient.post(`/entregas/${entregaId}/ocorrencias`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        })
      ).data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ocorrencias", entregaId] }),
  });
}

export function useOcorrencias(entregaId: string | undefined) {
  return useQuery({
    queryKey: ["ocorrencias", entregaId],
    queryFn: async () => (await apiClient.get(`/entregas/${entregaId}/ocorrencias`)).data,
    enabled: Boolean(entregaId),
  });
}

export function useNotificacoes() {
  return useQuery({
    queryKey: ["notificacoes"],
    queryFn: async () => (await apiClient.get("/notificacoes")).data,
    refetchInterval: 20000,
  });
}
