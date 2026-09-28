import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "./api-client";

// ---------- Endereços ----------
export function useEnderecos() {
  return useQuery({
    queryKey: ["enderecos"],
    queryFn: async () => (await apiClient.get("/enderecos")).data,
  });
}

export function useCreateEndereco() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: unknown) => (await apiClient.post("/enderecos", payload)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["enderecos"] }),
  });
}

export function useRemoverEndereco() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await apiClient.delete(`/enderecos/${id}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["enderecos"] }),
  });
}

// ---------- Pedidos ----------
export function usePedidos() {
  return useQuery({
    queryKey: ["pedidos"],
    queryFn: async () => (await apiClient.get("/pedidos")).data,
    refetchInterval: 15000,
  });
}

export function usePedido(id: string | undefined) {
  return useQuery({
    queryKey: ["pedidos", id],
    queryFn: async () => (await apiClient.get(`/pedidos/${id}`)).data,
    enabled: Boolean(id),
    refetchInterval: 10000,
  });
}

export function useCreatePedido() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: unknown) => (await apiClient.post("/pedidos", payload)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["pedidos"] }),
  });
}

export function useCancelarPedido() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await apiClient.post(`/pedidos/${id}/cancelar`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["pedidos"] }),
  });
}

// ---------- Cotações ----------
export function useCotacoes(pedidoId: string | undefined) {
  return useQuery({
    queryKey: ["cotacoes", pedidoId],
    queryFn: async () => (await apiClient.get(`/pedidos/${pedidoId}/cotacoes`)).data,
    enabled: Boolean(pedidoId),
    refetchInterval: 10000,
  });
}

export function useSelecionarCotacao(pedidoId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (cotacaoId: string) =>
      (await apiClient.post(`/pedidos/${pedidoId}/cotacoes/${cotacaoId}/selecionar`)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cotacoes", pedidoId] });
      qc.invalidateQueries({ queryKey: ["pedidos", pedidoId] });
    },
  });
}

// ---------- Entrega / rastreamento ----------
export function useEntregaPorPedido(pedidoId: string | undefined) {
  return useQuery({
    queryKey: ["entrega-por-pedido", pedidoId],
    queryFn: async () => {
      try {
        return (await apiClient.get(`/pedidos/${pedidoId}/entrega`)).data;
      } catch {
        return null;
      }
    },
    enabled: Boolean(pedidoId),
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

export function useUltimaPosicao(entregaId: string | undefined, habilitado: boolean) {
  return useQuery({
    queryKey: ["rastreamento-ultima", entregaId],
    queryFn: async () => (await apiClient.get(`/entregas/${entregaId}/rastreamento/ultima`)).data,
    enabled: Boolean(entregaId) && habilitado,
    refetchInterval: 8000,
  });
}

export function useResumoEntrega(entregaId: string | undefined, habilitado: boolean) {
  return useQuery({
    queryKey: ["entrega-resumo", entregaId],
    queryFn: async () => (await apiClient.get(`/entregas/${entregaId}/resumo`)).data,
    enabled: Boolean(entregaId) && habilitado,
  });
}

export function useEta(driverId: string | undefined, habilitado: boolean) {
  return useQuery({
    queryKey: ["tracking-eta", driverId],
    queryFn: async () => (await apiClient.get(`/tracking/drivers/${driverId}/eta`)).data,
    enabled: Boolean(driverId) && habilitado,
    refetchInterval: 15000,
    retry: false,
  });
}

// ---------- Comprovante / avaliação ----------
export function useComprovante(entregaId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ["comprovante", entregaId],
    queryFn: async () => (await apiClient.get(`/entregas/${entregaId}/comprovante`)).data,
    enabled: Boolean(entregaId) && enabled,
  });
}

export function useAvaliacao(entregaId: string | undefined) {
  return useQuery({
    queryKey: ["avaliacao", entregaId],
    queryFn: async () => {
      try {
        return (await apiClient.get(`/entregas/${entregaId}/avaliacao`)).data;
      } catch {
        return null;
      }
    },
    enabled: Boolean(entregaId),
  });
}

export function useAvaliarEntrega(entregaId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { nota: number; comentario?: string }) =>
      (await apiClient.post(`/entregas/${entregaId}/avaliacao`, payload)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["avaliacao", entregaId] }),
  });
}

// ---------- Notificações ----------
export function useNotificacoes() {
  return useQuery({
    queryKey: ["notificacoes"],
    queryFn: async () => (await apiClient.get("/notificacoes")).data,
    refetchInterval: 15000,
  });
}

export function useMarcarNotificacaoLida() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await apiClient.patch(`/notificacoes/${id}/lida`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notificacoes"] }),
  });
}

// ---------- Perfil ----------
export function useClientePerfil() {
  return useQuery({
    queryKey: ["clientes", "me"],
    queryFn: async () => (await apiClient.get("/clientes/me")).data,
  });
}
