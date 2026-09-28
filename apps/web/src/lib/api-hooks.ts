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

export function useConfirmarPedido() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => (await apiClient.post(`/pedidos/${id}/confirmar`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["pedidos"] }),
  });
}

export function useMeusAtendimentos() {
  return useQuery({
    queryKey: ["pedidos", "meus-atendimentos"],
    queryFn: async () => (await apiClient.get("/pedidos/meus-atendimentos")).data,
    refetchInterval: 15000,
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

export function useMinhasCotacoes() {
  return useQuery({
    queryKey: ["cotacoes", "minhas"],
    queryFn: async () => (await apiClient.get("/cotacoes/minhas")).data,
  });
}

export function useCriarCotacao(pedidoId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: unknown) => (await apiClient.post(`/pedidos/${pedidoId}/cotacoes`, payload)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["cotacoes"] }),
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

// ---------- Fornecedores ----------
export function useFornecedores() {
  return useQuery({
    queryKey: ["fornecedores"],
    queryFn: async () => (await apiClient.get("/fornecedores")).data,
  });
}

export function useMeuFornecedor() {
  return useQuery({
    queryKey: ["fornecedores", "me"],
    queryFn: async () => (await apiClient.get("/fornecedores/me")).data,
  });
}

export function useCriarFornecedor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: unknown) => (await apiClient.post("/fornecedores", payload)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["fornecedores"] }),
  });
}

// ---------- Motoristas ----------
export function useMotoristas() {
  return useQuery({
    queryKey: ["motoristas"],
    queryFn: async () => (await apiClient.get("/motoristas")).data,
  });
}

export function useCriarMotorista() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: unknown) => (await apiClient.post("/motoristas", payload)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["motoristas"] }),
  });
}

// ---------- Caminhões ----------
export function useCaminhoes() {
  return useQuery({
    queryKey: ["caminhoes"],
    queryFn: async () => (await apiClient.get("/caminhoes")).data,
  });
}

export function useCriarCaminhao() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: unknown) => (await apiClient.post("/caminhoes", payload)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["caminhoes"] }),
  });
}

// ---------- Entregas ----------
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
    refetchInterval: 8000,
  });
}

export function useEntrega(id: string | undefined) {
  return useQuery({
    queryKey: ["entregas", id],
    queryFn: async () => (await apiClient.get(`/entregas/${id}`)).data,
    enabled: Boolean(id),
    refetchInterval: 8000,
  });
}

export function useEntregasFornecedor() {
  return useQuery({
    queryKey: ["entregas", "fornecedor"],
    queryFn: async () => (await apiClient.get("/entregas/fornecedor")).data,
    refetchInterval: 15000,
  });
}

export function useEntregasAdmin() {
  return useQuery({
    queryKey: ["entregas", "admin"],
    queryFn: async () => (await apiClient.get("/entregas")).data,
    refetchInterval: 20000,
  });
}

export function useAtribuirEntrega(pedidoId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { motoristaId: string; caminhaoId: string }) =>
      (await apiClient.post(`/pedidos/${pedidoId}/entregas`, payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["entrega-por-pedido", pedidoId] });
      qc.invalidateQueries({ queryKey: ["pedidos"] });
    },
  });
}

export function useRastreamento(entregaId: string | undefined) {
  return useQuery({
    queryKey: ["rastreamento", entregaId],
    queryFn: async () => (await apiClient.get(`/entregas/${entregaId}/rastreamento/ultima`)).data,
    enabled: Boolean(entregaId),
    refetchInterval: 6000,
  });
}

export function useComprovante(entregaId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ["comprovante", entregaId],
    queryFn: async () => (await apiClient.get(`/entregas/${entregaId}/comprovante`)).data,
    enabled: Boolean(entregaId) && enabled,
  });
}

// ---------- Avaliações ----------
export function useAvaliarEntrega(entregaId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { nota: number; comentario?: string }) =>
      (await apiClient.post(`/entregas/${entregaId}/avaliacao`, payload)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["avaliacao", entregaId] }),
  });
}

export function useAvaliacao(entregaId: string | undefined) {
  return useQuery({
    queryKey: ["avaliacao", entregaId],
    queryFn: async () => (await apiClient.get(`/entregas/${entregaId}/avaliacao`)).data,
    enabled: Boolean(entregaId),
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

// ---------- Dashboard / Financeiro ----------
export function useDashboardAdmin() {
  return useQuery({
    queryKey: ["dashboard", "admin"],
    queryFn: async () => (await apiClient.get("/dashboard/admin")).data,
    refetchInterval: 20000,
  });
}

export function useDashboardFornecedor() {
  return useQuery({
    queryKey: ["dashboard", "fornecedor"],
    queryFn: async () => (await apiClient.get("/dashboard/fornecedor")).data,
    refetchInterval: 20000,
  });
}

export function useFinanceiroAdmin() {
  return useQuery({
    queryKey: ["financeiro", "admin"],
    queryFn: async () => (await apiClient.get("/financeiro/admin")).data,
  });
}

export function useFinanceiroFornecedor() {
  return useQuery({
    queryKey: ["financeiro", "fornecedor"],
    queryFn: async () => (await apiClient.get("/financeiro/fornecedor")).data,
  });
}

// ---------- Admin: usuários / auditoria ----------
export function useUsuarios() {
  return useQuery({
    queryKey: ["usuarios"],
    queryFn: async () => (await apiClient.get("/users")).data,
  });
}

export function useToggleUsuario() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ativar }: { id: string; ativar: boolean }) =>
      (await apiClient.patch(`/users/${id}/${ativar ? "ativar" : "desativar"}`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["usuarios"] }),
  });
}

export function useAuditLog() {
  return useQuery({
    queryKey: ["audit"],
    queryFn: async () => (await apiClient.get("/audit")).data,
  });
}

export function useAvaliacoesPorFornecedor(fornecedorId: string) {
  return useQuery({
    queryKey: ["avaliacoes-fornecedor", fornecedorId],
    queryFn: async () => (await apiClient.get(`/fornecedores/${fornecedorId}/avaliacoes`)).data,
    enabled: Boolean(fornecedorId),
  });
}

export function useClientes() {
  return useQuery({
    queryKey: ["clientes"],
    queryFn: async () => (await apiClient.get("/clientes")).data,
  });
}

// ---------- Tracking / Central de Operações ----------
// Snapshot inicial via REST; atualização em tempo real via Socket.IO
// (driver.location.updated) — o refetchInterval aqui é só uma rede de
// segurança caso o socket perca algum evento, não a fonte principal.
export function useTrackingDrivers() {
  return useQuery({
    queryKey: ["tracking", "drivers"],
    queryFn: async () => (await apiClient.get("/tracking/drivers")).data,
    refetchInterval: 30000,
  });
}
