import { z } from 'zod';

export type CompetencyYear = 2026 | 2027 | 2028 | 2029 | 2030 | 2031 | 2032 | 2033;

export type OperacaoTipo = 'venda' | 'servico' | 'importacao';

export type CstCodigo = '000' | '200' | '410' | '510' | '620';

export type AnexoSimples = 'I' | 'II' | 'III' | 'IV' | 'V';

export type ModalidadeSimples = 'das' | 'por_fora';

export type ModuleRoute =
  | 'visao-geral'
  | 'regime-regular'
  | 'simples-nacional'
  | 'danfse'
  | 'validador-xml'
  | 'auditoria';

export interface ClassTribItem {
  codigo: string;
  descricao: string;
  cstPadrao: CstCodigo;
  ncmNbsExemplo: string;
  categoria: string;
  reducaoCbs: number; // 0 to 1 (e.g., 0.6 = 60% reduction)
  reducaoIbs: number; // 0 to 1
  aliquotaIsReferencia: number; // 0 to 1 (e.g., 0.14 = 14% IS from 2027+)
  fundamentacaoLegal: string;
}

export interface TransitionYearRule {
  ano: CompetencyYear;
  fase: string;
  resumo: string;
  aliquotaCbsReferencia: number; // decimal, e.g., 0.009 = 0.9%
  aliquotaIbsEstadualReferencia: number;
  aliquotaIbsMunicipalReferencia: number;
  impostoSeletivoAtivo: boolean;
  percentualExtincaoLegado: number; // 0 to 100
  marcosLegais: string;
}

export const regimeRegularItemSchema = z.object({
  id: z.string().min(1),
  descricao: z.string().trim().min(1, 'Informe a descrição do item'),
  ncmNbs: z.string().trim().min(4, 'Informe NCM (8 dígitos) ou NBS (9 dígitos)'),
  cst: z.enum(['000', '200', '410', '510', '620']),
  cClassTrib: z.string().trim().min(6, 'Selecione uma classificação tributária válida'),
  quantidade: z.number().positive('Quantidade deve ser maior que zero'),
  valorUnitario: z.number().nonnegative('Valor unitário não pode ser negativo'),
  desconto: z.number().nonnegative('Desconto não pode ser negativo').default(0),
});

export const regimeRegularRequestSchema = z.object({
  anoCompetencia: z.number().int().min(2026).max(2033),
  dataFatoGerador: z.string().min(10),
  tipoOperacao: z.enum(['venda', 'servico', 'importacao']),
  ufOrigem: z.string().length(2),
  ufDestino: z.string().length(2),
  municipioDestino: z.string().min(2),
  codigoIbgeDestino: z.string().min(7).max(7).optional(),
  itens: z.array(regimeRegularItemSchema).min(1, 'Adicione ao menos um item à operação'),
});

export type RegimeRegularItemInput = z.infer<typeof regimeRegularItemSchema>;
export type RegimeRegularRequest = z.infer<typeof regimeRegularRequestSchema>;

export interface TributoValor {
  aliquotaNominal: number;
  reducaoAplicada: number;
  aliquota: number;
  valor: number;
}

export interface MemoriaCalculoPasso {
  itemDescricao?: string;
  tributo: 'CBS' | 'IBS Estadual' | 'IBS Municipal' | 'Imposto Seletivo';
  baseCalculo: number;
  aliquotaEfetiva: number;
  valor: number;
  formula: string;
  fundamentacaoLegal: string;
}

export interface RegimeRegularItemResultado {
  id: string;
  descricao: string;
  ncmNbs: string;
  cst: CstCodigo;
  cClassTrib: string;
  baseCalculo: number;
  cbs: TributoValor;
  ibsEstadual: TributoValor;
  ibsMunicipal: TributoValor;
  impostoSeletivo: TributoValor;
  totalTributos: number;
}

export interface RegimeRegularResponse {
  meta: {
    engine: string;
    commitSha: string;
    versao: string;
    timestamp: string;
    anoCompetencia: number;
    politicaArredondamento: string;
  };
  resumo: {
    valorBruto: number;
    totalDescontos: number;
    valorOperacao: number;
    cbs: TributoValor;
    ibsEstadual: TributoValor;
    ibsMunicipal: TributoValor;
    impostoSeletivo: TributoValor;
    totalTributos: number;
    valorTotalComTributos: number;
    cargaEfetivaPercentual: number;
  };
  itens: RegimeRegularItemResultado[];
  memoriaCalculo: MemoriaCalculoPasso[];
}

export const simplesNacionalRequestSchema = z.object({
  anoCompetencia: z.number().int().min(2026).max(2033),
  anexo: z.enum(['I', 'II', 'III', 'IV', 'V']),
  rbt12: z
    .number()
    .positive('A Receita Bruta (RBT12) deve ser maior que zero')
    .max(4800000, 'Limite máximo do Simples Nacional é R$ 4.800.000,00'),
  valorOperacao: z.number().positive('O valor da operação deve ser maior que zero'),
  modalidade: z.enum(['das', 'por_fora']),
  ufDestino: z.string().length(2),
  cClassTrib: z.string().default('000001'),
});

export type SimplesNacionalRequest = z.infer<typeof simplesNacionalRequestSchema>;

export interface SimplesComparativoModalidade {
  modalidade: ModalidadeSimples;
  titulo: string;
  valorDasOutrosTributos: number;
  valorCbs: number;
  valorIbs: number;
  totalRecolher: number;
  aliquotaEfetivaTotal: number;
  creditoTransferivelAdquirente: number;
  aproveitaCreditoInsumos: boolean;
}

export interface SimplesNacionalResponse {
  meta: {
    engine: string;
    commitSha: string;
    versao: string;
    timestamp: string;
    politicaArredondamento: string;
  };
  enquadramento: {
    anexo: AnexoSimples;
    descricaoAnexo: string;
    faixa: number;
    limiteInferior: number;
    limiteSuperior: number;
    aliquotaNominalDas: number;
    parcelaDeduzir: number;
    aliquotaEfetivaDas: number;
    percentualReparticaoCbs: number;
    percentualReparticaoIbs: number;
  };
  selecionado: SimplesComparativoModalidade;
  comparativo: {
    das: SimplesComparativoModalidade;
    porFora: SimplesComparativoModalidade;
    diferencaCreditoB2B: number;
    diferencaCargaPropria: number;
  };
  memoriaCalculo: MemoriaCalculoPasso[];
}

export interface XmlValidationRuleResult {
  codigo: string;
  campo: string;
  status: 'conforme' | 'alerta' | 'erro';
  mensagem: string;
  valorEncontrado?: string;
  valorEsperado?: string;
  fundamentacaoLegal: string;
}

export interface XmlValidationResponse {
  meta: {
    engine: string;
    commitSha: string;
    timestamp: string;
  };
  valido: boolean;
  tipoDocumento: string;
  chaveAcesso?: string;
  resumoContagem: {
    conformes: number;
    alertas: number;
    erros: number;
  };
  regras: XmlValidationRuleResult[];
}

export interface DanfseMetadata {
  numeroNfse: string;
  codigoVerificacao: string;
  chaveAcesso: string;
  dataEmissao: string;
  competencia: string;
  municipioPrestacao: string;
  prestador: {
    razaoSocial: string;
    cnpj: string;
    inscricaoMunicipal: string;
    municipioUf: string;
  };
  tomador: {
    razaoSocial: string;
    cpfCnpj: string;
    municipioUf: string;
    email: string;
  };
  servico: {
    codigoTributacaoNacional: string;
    cClassTrib: string;
    discriminacao: string;
  };
  valores: {
    valorServicos: number;
    descontoIncondicionado: number;
    baseCalculo: number;
    aliquotaIss: number;
    valorIss: number;
    aliquotaCbs: number;
    valorCbs: number;
    aliquotaIbs: number;
    valorIbs: number;
    valorLiquido: number;
  };
}

export interface EngineHealthStatus {
  id: string;
  nome: string;
  repositorio: string;
  url: string;
  runtime: string;
  versao: string;
  commitSha: string;
  commitFull: string;
  sha256: string;
  status: 'up' | 'degraded';
  verificadoPortaria: boolean;
  endpointBff: string;
}

export interface HealthResponse {
  status: 'ok';
  timestamp: string;
  portaria: {
    numero: string;
    dataPublicacao: string;
    orgao: string;
    licenca: string;
    fundamentacao: string;
  };
  database: {
    arquivo: string;
    modo: string;
    flywayVersion: string;
    ultimaSincronizacao: string;
    totalRegrasClassTrib: number;
    totalMunicipiosIbge: number;
  };
  engines: EngineHealthStatus[];
}

export interface SavedSimulation {
  id: string;
  tipo: 'Regime Regular' | 'Simples Nacional';
  titulo: string;
  anoCompetencia: CompetencyYear;
  valorOperacao: number;
  totalTributos: number;
  cargaEfetivaPercentual: number;
  criadoEm: string;
  payload: RegimeRegularRequest | SimplesNacionalRequest;
}
