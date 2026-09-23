import { z } from "zod";
import { TipoAgua, OcorrenciaTipo, PagamentoMetodo } from "../../contracts/src";

export const loginSchema = z.object({
  email: z.string().email("E-mail inválido"),
  senha: z.string().min(6, "Senha deve ter ao menos 6 caracteres"),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const enderecoSchema = z.object({
  label: z.string().min(2, "Informe um nome para o endereço"),
  logradouro: z.string().min(3, "Informe o logradouro"),
  numero: z.string().min(1, "Informe o número"),
  complemento: z.string().optional(),
  bairro: z.string().min(2, "Informe o bairro"),
  cidade: z.string().min(2, "Informe a cidade"),
  estado: z.string().length(2, "UF deve ter 2 letras"),
  cep: z.string().regex(/^\d{5}-?\d{3}$/, "CEP inválido"),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
});
export type EnderecoInput = z.infer<typeof enderecoSchema>;

export const novoPedidoSchema = z.object({
  enderecoId: z.string().min(1, "Selecione um endereço"),
  tipoAgua: z.nativeEnum(TipoAgua),
  quantidadeLitros: z.coerce.number().int().positive("Quantidade deve ser maior que zero"),
  dataEntrega: z.string().min(1, "Informe a data de entrega"),
  observacoes: z.string().max(500).optional(),
});
export type NovoPedidoInput = z.infer<typeof novoPedidoSchema>;

export const novaCotacaoSchema = z.object({
  preco: z.coerce.number().positive("Preço deve ser maior que zero"),
  previsaoEntrega: z.string().min(1, "Informe a previsão de entrega"),
  mensagem: z.string().max(500).optional(),
});
export type NovaCotacaoInput = z.infer<typeof novaCotacaoSchema>;

export const cadastroCaminhaoSchema = z.object({
  placa: z
    .string()
    .regex(/^[A-Z]{3}-?\d[A-Z0-9]\d{2}$/i, "Placa inválida"),
  modelo: z.string().min(2, "Informe o modelo do caminhão"),
  capacidadeLitros: z.coerce.number().int().positive("Capacidade deve ser maior que zero"),
  tiposAgua: z.array(z.nativeEnum(TipoAgua)).min(1, "Selecione ao menos um tipo de água"),
});
export type CadastroCaminhaoInput = z.infer<typeof cadastroCaminhaoSchema>;

export const cadastroMotoristaSchema = z.object({
  nome: z.string().min(3, "Nome deve ter ao menos 3 caracteres"),
  email: z.string().email("E-mail inválido"),
  telefone: z.string().min(8, "Telefone inválido"),
  cnh: z.string().min(5, "CNH inválida"),
  senha: z.string().min(6, "Senha deve ter ao menos 6 caracteres"),
});
export type CadastroMotoristaInput = z.infer<typeof cadastroMotoristaSchema>;

export const ocorrenciaSchema = z.object({
  tipo: z.nativeEnum(OcorrenciaTipo),
  descricao: z.string().max(500).optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
});
export type OcorrenciaInput = z.infer<typeof ocorrenciaSchema>;

export const pagamentoSchema = z.object({
  metodo: z.nativeEnum(PagamentoMetodo),
});
export type PagamentoInput = z.infer<typeof pagamentoSchema>;

export const avaliacaoSchema = z.object({
  nota: z.coerce.number().int().min(1, "Nota mínima é 1").max(5, "Nota máxima é 5"),
  comentario: z.string().max(500).optional(),
});
export type AvaliacaoInput = z.infer<typeof avaliacaoSchema>;
