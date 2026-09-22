import {
  CaminhaoStatus,
  CotacaoStatus,
  EntregaStatus,
  FotoTipo,
  OcorrenciaTipo,
  PagamentoMetodo,
  PagamentoStatus,
  PedidoStatus,
  Role,
  TipoAgua,
} from "./enums";

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
  fornecedorId?: string;
}

export interface AuthTokensDto {
  accessToken: string;
  refreshToken: string;
}

export interface EnderecoDto {
  id: string;
  clienteId: string;
  label: string;
  logradouro: string;
  numero: string;
  complemento?: string;
  bairro: string;
  cidade: string;
  estado: string;
  cep: string;
  latitude?: number;
  longitude?: number;
}

export interface PedidoDto {
  id: string;
  clienteId: string;
  enderecoId: string;
  tipoAgua: TipoAgua;
  quantidadeLitros: number;
  dataEntrega: string;
  observacoes?: string;
  status: PedidoStatus;
  fornecedorSelecionadoId?: string;
  cotacaoSelecionadaId?: string;
  valor?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CotacaoDto {
  id: string;
  pedidoId: string;
  fornecedorId: string;
  preco: number;
  previsaoEntrega: string;
  mensagem?: string;
  status: CotacaoStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CaminhaoDto {
  id: string;
  empresaId: string;
  placa: string;
  modelo: string;
  capacidadeLitros: number;
  tiposAgua: TipoAgua[];
  status: CaminhaoStatus;
  motoristaId?: string;
}

export interface EntregaDto {
  id: string;
  pedidoId: string;
  fornecedorId: string;
  motoristaId: string;
  caminhaoId: string;
  status: EntregaStatus;
  enderecoId: string;
  chegadaLatitude?: number;
  chegadaLongitude?: number;
  chegadaEm?: string;
  finalizadaEm?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RastreamentoPontoDto {
  entregaId: string;
  motoristaId: string;
  latitude: number;
  longitude: number;
  velocidade?: number;
  timestamp: string;
}

export interface FotoDto {
  id: string;
  entregaId: string;
  tipo: FotoTipo;
  url: string;
  createdAt: string;
}

export interface AssinaturaDto {
  id: string;
  entregaId: string;
  clienteNome: string;
  arquivoUrl: string;
  ip?: string;
  latitude?: number;
  longitude?: number;
  createdAt: string;
}

export interface OcorrenciaDto {
  id: string;
  entregaId: string;
  tipo: OcorrenciaTipo;
  descricao?: string;
  fotoUrl?: string;
  latitude?: number;
  longitude?: number;
  createdAt: string;
}

export interface PagamentoDto {
  id: string;
  pedidoId: string;
  metodo: PagamentoMetodo;
  status: PagamentoStatus;
  valor: number;
  createdAt: string;
}

export interface ComprovanteDto {
  entregaId: string;
  numero: string;
  pedido: {
    id: string;
    tipoAgua: TipoAgua;
    quantidadeLitros: number;
  };
  cliente: { nome: string; endereco: string };
  fornecedor: { nome: string };
  motorista: { nome: string };
  caminhao: { placa: string; modelo: string };
  chegadaEm?: string;
  finalizadaEm?: string;
  fotos: FotoDto[];
  assinatura?: AssinaturaDto;
  ocorrencias: OcorrenciaDto[];
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
