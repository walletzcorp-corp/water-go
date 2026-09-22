export enum SocketEvent {
  PEDIDO_CRIADO = "pedido.criado",
  COTACAO_CRIADA = "cotacao.criada",
  COTACAO_SELECIONADA = "cotacao.selecionada",
  ENTREGA_CRIADA = "entrega.criada",
  ENTREGA_STATUS = "entrega.status",
  MOTORISTA_LOCATION = "motorista.location",
  ENTREGA_FINALIZADA = "entrega.finalizada",
  NOTIFICACAO_NOVA = "notificacao.nova",
}

export function roomUsuario(userId: string): string {
  return `usuario:${userId}`;
}
export function roomPedido(pedidoId: string): string {
  return `pedido:${pedidoId}`;
}
export function roomEntrega(entregaId: string): string {
  return `entrega:${entregaId}`;
}
export function roomFornecedor(fornecedorId: string): string {
  return `fornecedor:${fornecedorId}`;
}
