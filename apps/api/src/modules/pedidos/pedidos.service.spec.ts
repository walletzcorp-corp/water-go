import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose, { Connection } from "mongoose";
import { PedidoStatus, TipoAgua } from "@watergo/contracts";
import { Pedido, PedidoSchema } from "./schemas/pedido.schema";
import { PedidosService } from "./pedidos.service";

describe("PedidosService (integração - mongodb-memory-server)", () => {
  let mongod: MongoMemoryServer;
  let connection: Connection;
  let service: PedidosService;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    connection = mongoose.createConnection(mongod.getUri());
    const PedidoModel = connection.model(Pedido.name, PedidoSchema);
    service = new PedidosService(PedidoModel as any);
  }, 60000);

  afterAll(async () => {
    await connection.close();
    await mongod.stop();
  });

  afterEach(async () => {
    await connection.collection("pedidos").deleteMany({});
  });

  it("cria pedido com status ABERTO", async () => {
    const pedido = await service.create("cliente-1", {
      enderecoId: "endereco-1",
      tipoAgua: TipoAgua.POTAVEL,
      quantidadeLitros: 5000,
      dataEntrega: new Date().toISOString(),
    });
    expect(pedido.status).toBe(PedidoStatus.ABERTO);
  });

  it("impede seleção concorrente de duas cotações no mesmo pedido (race condition)", async () => {
    const pedido = await service.create("cliente-1", {
      enderecoId: "endereco-1",
      tipoAgua: TipoAgua.POTAVEL,
      quantidadeLitros: 5000,
      dataEntrega: new Date().toISOString(),
    });

    const pedidoId = pedido._id.toString();

    const resultados = await Promise.allSettled([
      service.marcarCotacaoSelecionada(pedidoId, "cotacao-A", "fornecedor-A", 100),
      service.marcarCotacaoSelecionada(pedidoId, "cotacao-B", "fornecedor-B", 200),
    ]);

    const sucesso = resultados.filter((r) => r.status === "fulfilled");
    const falha = resultados.filter((r) => r.status === "rejected");

    // Exatamente uma das duas seleções concorrentes deve ter sucesso.
    expect(sucesso).toHaveLength(1);
    expect(falha).toHaveLength(1);

    const pedidoFinal = await service.findById(pedidoId);
    expect(pedidoFinal.status).toBe(PedidoStatus.COTACAO_SELECIONADA);
    // O vencedor deve ser consistente com a cotação que teve sucesso.
    const vencedora = sucesso[0].status === "fulfilled" ? (sucesso[0] as any).value : null;
    expect(pedidoFinal.cotacaoSelecionadaId).toBe(vencedora.cotacaoSelecionadaId);
  });

  it("não permite selecionar cotação em pedido já confirmado", async () => {
    const pedido = await service.create("cliente-1", {
      enderecoId: "endereco-1",
      tipoAgua: TipoAgua.POTAVEL,
      quantidadeLitros: 5000,
      dataEntrega: new Date().toISOString(),
    });
    const pedidoId = pedido._id.toString();
    await service.marcarCotacaoSelecionada(pedidoId, "cotacao-A", "fornecedor-A", 100);

    await expect(
      service.marcarCotacaoSelecionada(pedidoId, "cotacao-C", "fornecedor-C", 300),
    ).rejects.toThrow();
  });
});
