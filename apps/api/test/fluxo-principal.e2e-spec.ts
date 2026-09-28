import request from "supertest";
import { INestApplication } from "@nestjs/common";
import { TipoAgua } from "@watergo/contracts";
import { UsersService } from "../src/modules/users/users.service";
import { Role } from "@watergo/contracts";
import { bootstrapTestApp, shutdownTestApp, TestAppContext } from "./utils/bootstrap-test-app";

describe("Fluxo principal WaterGo (E2E)", () => {
  let ctx: TestAppContext;
  let app: INestApplication;
  let server: any;

  let clienteToken: string;
  let fornecedorToken: string;
  let motoristaToken: string;
  let adminToken: string;

  let enderecoId: string;
  let pedidoId: string;
  let cotacaoId: string;
  let motoristaId: string;
  let caminhaoId: string;
  let entregaId: string;

  beforeAll(async () => {
    ctx = await bootstrapTestApp();
    app = ctx.app;
    server = app.getHttpServer();

    // admin provisionado diretamente (não há registro público de admin)
    const usersService = app.get(UsersService);
    await usersService.create({
      email: "admin.e2e@watergo.dev",
      senha: "Admin@123",
      nome: "Admin E2E",
      role: Role.ADMIN,
    });
    const adminLogin = await request(server)
      .post("/api/v1/auth/login")
      .send({ email: "admin.e2e@watergo.dev", senha: "Admin@123" })
      .expect(200);
    adminToken = adminLogin.body.accessToken;
  }, 60000);

  afterAll(async () => {
    await shutdownTestApp(ctx);
  });

  it("1. cliente se registra e faz login", async () => {
    const register = await request(server)
      .post("/api/v1/auth/register")
      .send({
        email: "cliente.e2e@watergo.dev",
        senha: "Cliente@123",
        nome: "Cliente E2E",
        telefone: "11988887777",
      })
      .expect(201);
    expect(register.body.accessToken).toBeDefined();
    clienteToken = register.body.accessToken;
  });

  it("2. cliente cadastra endereço", async () => {
    const res = await request(server)
      .post("/api/v1/enderecos")
      .set("Authorization", `Bearer ${clienteToken}`)
      .send({
        label: "Casa",
        logradouro: "Rua das Flores",
        numero: "100",
        bairro: "Centro",
        cidade: "São Paulo",
        estado: "SP",
        cep: "01000-000",
      })
      .expect(201);
    enderecoId = res.body.id;
    expect(enderecoId).toBeDefined();
  });

  it("3. cliente cria pedido", async () => {
    const res = await request(server)
      .post("/api/v1/pedidos")
      .set("Authorization", `Bearer ${clienteToken}`)
      .send({
        enderecoId,
        tipoAgua: TipoAgua.POTAVEL,
        quantidadeLitros: 5000,
        dataEntrega: new Date(Date.now() + 86400000).toISOString(),
      })
      .expect(201);
    pedidoId = res.body.id;
    expect(res.body.status).toBe("ABERTO");
  });

  it("4. admin cria fornecedor e faz login como fornecedor", async () => {
    await request(server)
      .post("/api/v1/fornecedores")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        email: "fornecedor.e2e@watergo.dev",
        senha: "Fornecedor@123",
        razaoSocial: "Água Boa Ltda",
        cnpj: "11222333000144",
        telefone: "11977776666",
      })
      .expect(201);

    const login = await request(server)
      .post("/api/v1/auth/login")
      .send({ email: "fornecedor.e2e@watergo.dev", senha: "Fornecedor@123" })
      .expect(200);
    fornecedorToken = login.body.accessToken;
  });

  it("5. fornecedor visualiza pedido aberto e envia cotação", async () => {
    const abertos = await request(server)
      .get("/api/v1/pedidos")
      .set("Authorization", `Bearer ${fornecedorToken}`)
      .expect(200);
    expect(abertos.body.some((p: any) => p.id === pedidoId)).toBe(true);

    const cotacao = await request(server)
      .post(`/api/v1/pedidos/${pedidoId}/cotacoes`)
      .set("Authorization", `Bearer ${fornecedorToken}`)
      .send({
        preco: 350.5,
        previsaoEntrega: new Date(Date.now() + 3600000).toISOString(),
        mensagem: "Entrega rápida",
      })
      .expect(201);
    cotacaoId = cotacao.body.id;
  });

  it("6. cliente visualiza e seleciona a cotação", async () => {
    const cotacoes = await request(server)
      .get(`/api/v1/pedidos/${pedidoId}/cotacoes`)
      .set("Authorization", `Bearer ${clienteToken}`)
      .expect(200);
    expect(cotacoes.body).toHaveLength(1);

    const res = await request(server)
      .post(`/api/v1/pedidos/${pedidoId}/cotacoes/${cotacaoId}/selecionar`)
      .set("Authorization", `Bearer ${clienteToken}`)
      .expect(201);
    expect(res.body.status).toBe("SELECIONADA");

    const pedido = await request(server)
      .get(`/api/v1/pedidos/${pedidoId}`)
      .set("Authorization", `Bearer ${clienteToken}`)
      .expect(200);
    expect(pedido.body.status).toBe("COTACAO_SELECIONADA");
  });

  it("7. fornecedor confirma o pedido", async () => {
    const res = await request(server)
      .post(`/api/v1/pedidos/${pedidoId}/confirmar`)
      .set("Authorization", `Bearer ${fornecedorToken}`)
      .expect(201);
    expect(res.body.status).toBe("CONFIRMADO");
  });

  it("8. fornecedor cadastra motorista e caminhão", async () => {
    const motorista = await request(server)
      .post("/api/v1/motoristas")
      .set("Authorization", `Bearer ${fornecedorToken}`)
      .send({
        email: "motorista.e2e@watergo.dev",
        senha: "Motorista@123",
        nome: "Motorista E2E",
        telefone: "11966665555",
        cnh: "98765432100",
      })
      .expect(201);
    motoristaId = motorista.body.id;

    const caminhao = await request(server)
      .post("/api/v1/caminhoes")
      .set("Authorization", `Bearer ${fornecedorToken}`)
      .send({
        placa: "TST1A23",
        modelo: "Caminhão Pipa",
        capacidadeLitros: 10000,
        tiposAgua: [TipoAgua.POTAVEL],
      })
      .expect(201);
    caminhaoId = caminhao.body.id;

    const loginMotorista = await request(server)
      .post("/api/v1/auth/login")
      .send({ email: "motorista.e2e@watergo.dev", senha: "Motorista@123" })
      .expect(200);
    motoristaToken = loginMotorista.body.accessToken;
  });

  it("9. fornecedor atribui motorista e caminhão à entrega", async () => {
    const res = await request(server)
      .post(`/api/v1/pedidos/${pedidoId}/entregas`)
      .set("Authorization", `Bearer ${fornecedorToken}`)
      .send({ motoristaId, caminhaoId })
      .expect(201);
    entregaId = res.body.id;
    expect(res.body.status).toBe("AGUARDANDO");
  });

  it("10. motorista aceita a entrega", async () => {
    const res = await request(server)
      .patch(`/api/v1/entregas/${entregaId}/status`)
      .set("Authorization", `Bearer ${motoristaToken}`)
      .send({ status: "ACEITO" })
      .expect(200);
    expect(res.body.status).toBe("ACEITO");
  });

  it("11. motorista inicia deslocamento e envia localização", async () => {
    await request(server)
      .patch(`/api/v1/entregas/${entregaId}/status`)
      .set("Authorization", `Bearer ${motoristaToken}`)
      .send({ status: "EM_DESLOCAMENTO" })
      .expect(200);

    const ponto = await request(server)
      .post(`/api/v1/entregas/${entregaId}/rastreamento`)
      .set("Authorization", `Bearer ${motoristaToken}`)
      .send({
        latitude: -23.55052,
        longitude: -46.633308,
        velocidade: 40,
        accuracy: 12,
        heading: 90,
        timestamp: new Date().toISOString(),
      })
      .expect(201);
    expect(ponto.body.persisted).toBe(true);
  });

  it("11a. tracking: admin vê o motorista na frota ativa (Redis)", async () => {
    const res = await request(server)
      .get("/api/v1/tracking/drivers")
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);
    const driver = res.body.find((d: any) => d.driverId === motoristaId);
    expect(driver).toBeDefined();
    expect(driver.delivery.id).toBe(entregaId);
    expect(driver.vehicle.id).toBe(caminhaoId);
  });

  it("11b. tracking: fornecedor da própria empresa também vê o motorista", async () => {
    const res = await request(server)
      .get("/api/v1/tracking/drivers")
      .set("Authorization", `Bearer ${fornecedorToken}`)
      .expect(200);
    expect(res.body.some((d: any) => d.driverId === motoristaId)).toBe(true);
  });

  it("11c. tracking: cliente não pode consultar a frota (RBAC)", async () => {
    await request(server)
      .get("/api/v1/tracking/drivers")
      .set("Authorization", `Bearer ${clienteToken}`)
      .expect(403);
  });

  it("11d. tracking: endpoint /tracking/location (alias) também registra e atualiza a frota", async () => {
    await request(server)
      .post("/api/v1/tracking/location")
      .set("Authorization", `Bearer ${motoristaToken}`)
      .send({
        entregaId,
        latitude: -23.551,
        longitude: -46.6335,
        speed: 35,
        timestamp: new Date().toISOString(),
      })
      .expect(201);

    // /tracking/drivers/:id lê do Redis (estado corrente, sempre fresco);
    // /tracking/deliveries/:id/current lê do Mongo (respeita a amostragem
    // de GPS_MIN_INTERVAL_MS) — aqui validamos o estado rápido via Redis.
    const driver = await request(server)
      .get(`/api/v1/tracking/drivers/${motoristaId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);
    expect(driver.body.lat).toBe(-23.551);
  });

  it("12. motorista registra chegada", async () => {
    const res = await request(server)
      .patch(`/api/v1/entregas/${entregaId}/status`)
      .set("Authorization", `Bearer ${motoristaToken}`)
      .send({ status: "CHEGUEI", latitude: -23.55052, longitude: -46.633308 })
      .expect(200);
    expect(res.body.status).toBe("CHEGUEI");
    expect(res.body.chegadaEm).toBeDefined();
  });

  it("13. motorista inicia e finaliza descarga com fotos", async () => {
    await request(server)
      .patch(`/api/v1/entregas/${entregaId}/status`)
      .set("Authorization", `Bearer ${motoristaToken}`)
      .send({ status: "DESCARREGANDO" })
      .expect(200);

    const pngBase64 =
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
    const buffer = Buffer.from(pngBase64, "base64");

    await request(server)
      .post(`/api/v1/entregas/${entregaId}/fotos`)
      .set("Authorization", `Bearer ${motoristaToken}`)
      .field("tipo", "DEPOIS")
      .attach("file", buffer, { filename: "depois.png", contentType: "image/png" })
      .expect(201);

    const fotos = await request(server)
      .get(`/api/v1/entregas/${entregaId}/fotos`)
      .set("Authorization", `Bearer ${motoristaToken}`)
      .expect(200);
    expect(fotos.body).toHaveLength(1);
  });

  it("14. tentar finalizar sem assinatura deve falhar", async () => {
    await request(server)
      .patch(`/api/v1/entregas/${entregaId}/status`)
      .set("Authorization", `Bearer ${motoristaToken}`)
      .send({ status: "ENTREGUE" })
      .expect(200);

    await request(server)
      .patch(`/api/v1/entregas/${entregaId}/status`)
      .set("Authorization", `Bearer ${motoristaToken}`)
      .send({ status: "FINALIZADO" })
      .expect(409);
  });

  it("15. motorista coleta assinatura do cliente", async () => {
    const pngBase64 =
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
    const res = await request(server)
      .post(`/api/v1/entregas/${entregaId}/assinatura`)
      .set("Authorization", `Bearer ${motoristaToken}`)
      .send({
        clienteNome: "Cliente E2E",
        imagemBase64: `data:image/png;base64,${pngBase64}`,
        latitude: -23.55052,
        longitude: -46.633308,
      })
      .expect(201);
    expect(res.body.clienteNome).toBe("Cliente E2E");
  });

  it("16. motorista finaliza a entrega", async () => {
    const res = await request(server)
      .patch(`/api/v1/entregas/${entregaId}/status`)
      .set("Authorization", `Bearer ${motoristaToken}`)
      .send({ status: "FINALIZADO" })
      .expect(200);
    expect(res.body.status).toBe("FINALIZADO");
    expect(res.body.finalizadaEm).toBeDefined();
  });

  it("16a. tracking: motorista some da frota ativa após finalizar (Redis limpo)", async () => {
    const res = await request(server)
      .get("/api/v1/tracking/drivers")
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);
    expect(res.body.some((d: any) => d.driverId === motoristaId)).toBe(false);
  });

  it("17. pedido consta como CONCLUIDO", async () => {
    const pedido = await request(server)
      .get(`/api/v1/pedidos/${pedidoId}`)
      .set("Authorization", `Bearer ${clienteToken}`)
      .expect(200);
    expect(pedido.body.status).toBe("CONCLUIDO");
  });

  it("18. comprovante da entrega é gerado com todos os dados", async () => {
    const res = await request(server)
      .get(`/api/v1/entregas/${entregaId}/comprovante`)
      .set("Authorization", `Bearer ${clienteToken}`)
      .expect(200);

    expect(res.body.numero).toMatch(/^WG-/);
    expect(res.body.cliente.nome).toBe("Cliente E2E");
    expect(res.body.fornecedor.nome).toBe("Água Boa Ltda");
    expect(res.body.motorista.nome).toBe("Motorista E2E");
    expect(res.body.caminhao.placa).toBe("TST1A23");
    expect(res.body.fotos).toHaveLength(1);
    expect(res.body.assinatura).toBeDefined();
    expect(res.body.assinatura.clienteNome).toBe("Cliente E2E");
  });

  it("19. cliente avalia a entrega", async () => {
    const res = await request(server)
      .post(`/api/v1/entregas/${entregaId}/avaliacao`)
      .set("Authorization", `Bearer ${clienteToken}`)
      .send({ nota: 5, comentario: "Excelente atendimento" })
      .expect(201);
    expect(res.body.nota).toBe(5);
  });

  it("20. usuário não autenticado não acessa rotas protegidas", async () => {
    await request(server).get("/api/v1/pedidos").expect(401);
  });

  it("21. cliente não pode acessar rota exclusiva de fornecedor (RBAC)", async () => {
    await request(server)
      .post(`/api/v1/pedidos/${pedidoId}/cotacoes`)
      .set("Authorization", `Bearer ${clienteToken}`)
      .send({ preco: 100, previsaoEntrega: new Date().toISOString() })
      .expect(403);
  });

  it("21z. segurança: outro cliente não pode ler a entrega, comprovante, resumo ou rastreamento alheio", async () => {
    const outroCliente = await request(server)
      .post("/api/v1/auth/register")
      .send({
        email: "outro.cliente.e2e@watergo.dev",
        senha: "Cliente@123",
        nome: "Outro Cliente E2E",
        telefone: "11933332222",
      })
      .expect(201);
    const outroClienteToken = outroCliente.body.accessToken;

    await request(server)
      .get(`/api/v1/entregas/${entregaId}`)
      .set("Authorization", `Bearer ${outroClienteToken}`)
      .expect(403);
    await request(server)
      .get(`/api/v1/entregas/${entregaId}/comprovante`)
      .set("Authorization", `Bearer ${outroClienteToken}`)
      .expect(403);
    await request(server)
      .get(`/api/v1/entregas/${entregaId}/resumo`)
      .set("Authorization", `Bearer ${outroClienteToken}`)
      .expect(403);
    await request(server)
      .get(`/api/v1/entregas/${entregaId}/rastreamento`)
      .set("Authorization", `Bearer ${outroClienteToken}`)
      .expect(403);
    await request(server)
      .get(`/api/v1/entregas/${entregaId}/rastreamento/ultima`)
      .set("Authorization", `Bearer ${outroClienteToken}`)
      .expect(403);
    await request(server)
      .get(`/api/v1/pedidos/${pedidoId}/entrega`)
      .set("Authorization", `Bearer ${outroClienteToken}`)
      .expect(403);

    // o dono real continua acessando normalmente (a trava não é geral demais)
    await request(server)
      .get(`/api/v1/entregas/${entregaId}`)
      .set("Authorization", `Bearer ${clienteToken}`)
      .expect(200);
  });

  it("21a. tracking: motorista não pode enviar localização de uma entrega de outro motorista", async () => {
    await request(server)
      .post("/api/v1/fornecedores")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        email: "outro.fornecedor.e2e@watergo.dev",
        senha: "Fornecedor@123",
        razaoSocial: "Outra Distribuidora E2E",
        cnpj: "99988877000166",
        telefone: "11955554444",
      })
      .expect(201);

    const loginOutroFornecedor = await request(server)
      .post("/api/v1/auth/login")
      .send({ email: "outro.fornecedor.e2e@watergo.dev", senha: "Fornecedor@123" })
      .expect(200);

    await request(server)
      .post("/api/v1/motoristas")
      .set("Authorization", `Bearer ${loginOutroFornecedor.body.accessToken}`)
      .send({
        email: "outro.motorista.e2e@watergo.dev",
        senha: "Motorista@123",
        nome: "Outro Motorista E2E",
        telefone: "11944443333",
        cnh: "11122233344",
      })
      .expect(201);

    const loginOutroMotorista = await request(server)
      .post("/api/v1/auth/login")
      .send({ email: "outro.motorista.e2e@watergo.dev", senha: "Motorista@123" })
      .expect(200);

    // tenta enviar localização para a entrega que pertence ao motorista original
    await request(server)
      .post("/api/v1/tracking/location")
      .set("Authorization", `Bearer ${loginOutroMotorista.body.accessToken}`)
      .send({
        entregaId,
        latitude: -23.55,
        longitude: -46.63,
        timestamp: new Date().toISOString(),
      })
      .expect(403);
  });

  it("22. transição de status inválida é rejeitada pela state machine do backend", async () => {
    await request(server)
      .patch(`/api/v1/entregas/${entregaId}/status`)
      .set("Authorization", `Bearer ${motoristaToken}`)
      .send({ status: "EM_DESLOCAMENTO" })
      .expect(409);
  });

  it("23. health check responde ok", async () => {
    const res = await request(server).get("/api/v1/health").expect(200);
    expect(res.body.status).toBe("ok");
  });
});
