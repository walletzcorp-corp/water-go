export enum SocketEvent {
  PEDIDO_CRIADO = "pedido.criado",
  COTACAO_CRIADA = "cotacao.criada",
  COTACAO_SELECIONADA = "cotacao.selecionada",
  ENTREGA_CRIADA = "entrega.criada",
  ENTREGA_STATUS = "entrega.status",
  MOTORISTA_LOCATION = "motorista.location",
  ENTREGA_FINALIZADA = "entrega.finalizada",
  NOTIFICACAO_NOVA = "notificacao.nova",
  // Tracking / frota (Central de Operações)
  DRIVER_LOCATION_UPDATED = "driver.location.updated",
  DRIVER_ONLINE = "driver.online",
  DRIVER_OFFLINE = "driver.offline",
  DRIVER_TRACKING_STARTED = "driver.tracking.started",
  DRIVER_TRACKING_STOPPED = "driver.tracking.stopped",
  DELIVERY_DRIVER_ASSIGNED = "delivery.driver.assigned",
  DELIVERY_STARTED = "delivery.started",
  DELIVERY_ARRIVED = "delivery.arrived",
  DELIVERY_UNLOADING = "delivery.unloading",
  DELIVERY_COMPLETED = "delivery.completed",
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
