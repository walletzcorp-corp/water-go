import { ConflictException, Injectable } from "@nestjs/common";
import { ComprovanteDto, EntregaStatus } from "@watergo/contracts";
import { EntregasService } from "./entregas.service";
import { PedidosService } from "../pedidos/pedidos.service";
import { ClientesService } from "../clientes/clientes.service";
import { FornecedoresService } from "../fornecedores/fornecedores.service";
import { MotoristasService } from "../motoristas/motoristas.service";
import { CaminhoesService } from "../caminhoes/caminhoes.service";
import { EnderecosService } from "../enderecos/enderecos.service";
import { FotosService } from "../fotos/fotos.service";
import { AssinaturasService } from "../assinaturas/assinaturas.service";
import { OcorrenciasService } from "../ocorrencias/ocorrencias.service";
import { UsersService } from "../users/users.service";

@Injectable()
export class ComprovanteService {
  constructor(
    private readonly entregasService: EntregasService,
    private readonly pedidosService: PedidosService,
    private readonly clientesService: ClientesService,
    private readonly fornecedoresService: FornecedoresService,
    private readonly motoristasService: MotoristasService,
    private readonly caminhoesService: CaminhoesService,
    private readonly enderecosService: EnderecosService,
    private readonly fotosService: FotosService,
    private readonly assinaturasService: AssinaturasService,
    private readonly ocorrenciasService: OcorrenciasService,
    private readonly usersService: UsersService,
  ) {}

  async gerar(entregaId: string): Promise<ComprovanteDto> {
    const entrega = await this.entregasService.findById(entregaId);
    if (entrega.status !== EntregaStatus.FINALIZADO) {
      throw new ConflictException("Comprovante só está disponível após a finalização da entrega");
    }

    const [pedido, fornecedor, motorista, caminhao, endereco, fotos, assinatura, ocorrencias] = await Promise.all([
      this.pedidosService.findById(entrega.pedidoId),
      this.fornecedoresService.findById(entrega.fornecedorId),
      this.motoristasService.findById(entrega.motoristaId),
      this.caminhoesService.findById(entrega.caminhaoId),
      this.enderecosService.findById(entrega.enderecoId),
      this.fotosService.listByEntrega(entregaId),
      this.assinaturasService.findByEntrega(entregaId),
      this.ocorrenciasService.listByEntrega(entregaId),
    ]);

    const [cliente, motoristaUser] = await Promise.all([
      this.clientesService.findById(pedido.clienteId),
      this.usersService.findById(motorista.userId),
    ]);
    const clienteUser = cliente ? await this.usersService.findById(cliente.userId) : null;

    return {
      entregaId,
      numero: `WG-${entrega._id.toString().slice(-8).toUpperCase()}`,
      pedido: {
        id: pedido._id.toString(),
        tipoAgua: pedido.tipoAgua,
        quantidadeLitros: pedido.quantidadeLitros,
      },
      cliente: {
        nome: clienteUser?.nome ?? "Cliente",
        endereco: this.enderecosService.formatarResumo(endereco),
      },
      fornecedor: { nome: fornecedor.razaoSocial },
      motorista: { nome: motoristaUser.nome },
      caminhao: { placa: caminhao.placa, modelo: caminhao.modelo },
      chegadaEm: entrega.chegadaEm?.toISOString(),
      finalizadaEm: entrega.finalizadaEm?.toISOString(),
      fotos: fotos.map((f) => ({
        id: f._id.toString(),
        entregaId,
        tipo: f.tipo,
        url: f.url,
        createdAt: (f as any).createdAt,
      })),
      assinatura: assinatura
        ? {
            id: assinatura._id.toString(),
            entregaId,
            clienteNome: assinatura.clienteNome,
            arquivoUrl: assinatura.arquivoUrl,
            ip: assinatura.ip ?? undefined,
            latitude: assinatura.latitude ?? undefined,
            longitude: assinatura.longitude ?? undefined,
            createdAt: (assinatura as any).createdAt,
          }
        : undefined,
      ocorrencias: ocorrencias.map((o) => ({
        id: o._id.toString(),
        entregaId,
        tipo: o.tipo,
        descricao: o.descricao ?? undefined,
        fotoUrl: o.fotoUrl ?? undefined,
        latitude: o.latitude ?? undefined,
        longitude: o.longitude ?? undefined,
        createdAt: (o as any).createdAt,
      })),
    };
  }

  /**
   * Resumo leve da entrega para acompanhamento em tempo real (ao contrário
   * de `gerar`, disponível em qualquer status — o comprovante completo só
   * existe após FINALIZADO). Usado pelo app cliente para mostrar motorista
   * e veículo durante o deslocamento, sem expor dados sensíveis além do
   * necessário (sem telefone do motorista aqui — não solicitado pela UI).
   */
  async resumo(entregaId: string): Promise<{
    motorista: { nome: string };
    caminhao: { placa: string; modelo: string };
  }> {
    const entrega = await this.entregasService.findById(entregaId);
    const [motorista, caminhao] = await Promise.all([
      this.motoristasService.findById(entrega.motoristaId),
      this.caminhoesService.findById(entrega.caminhaoId),
    ]);
    const motoristaUser = await this.usersService.findById(motorista.userId);
    return {
      motorista: { nome: motoristaUser.nome },
      caminhao: { placa: caminhao.placa, modelo: caminhao.modelo },
    };
  }
}
