import { z } from 'zod';

export type CompetencyYear = 2026 | 2027 | 2028 | 2029 | 2030 | 2031 | 2032 | 2033;

export type AnexoSimples = 'I' | 'II' | 'III' | 'IV' | 'V';

export type ModalidadeSimples = 'das' | 'por_fora';

/** De onde veio cada alíquota usada no cálculo. */
export type OrigemAliquotas = 'oficial' | 'fixada' | 'estimativa' | 'informada';

export type ModuleRoute =
  | 'visao-geral'
  | 'regime-regular'
  | 'simples-nacional'
  | 'danfse'
  | 'validador-xml'
  | 'auditoria';

/** Percentual em pontos percentuais (ex.: 8.8 = 8,8%). */
const percentual = z
  .number()
  .min(0, 'A alíquota não pode ser negativa')
  .max(100, 'A alíquota deve estar entre 0 e 100');

export const aliquotasNominaisSchema = z.object({
  cbs: percentual,
  ibsEstadual: percentual,
  ibsMunicipal: percentual,
});

export const regimeRegularItemSchema = z.object({
  id: z.string().min(1),
  descricao: z.string().trim().min(1, 'Informe a descrição do item'),
  ncmNbs: z.string().trim().min(4, 'Informe NCM (8 dígitos) ou NBS (9 dígitos)'),
  cst: z.string().trim().regex(/^\d{3}$/, 'O CST deve ter 3 dígitos'),
  cClassTrib: z.string().trim().regex(/^\d{6}$/, 'O cClassTrib deve ter 6 dígitos'),
  quantidade: z.number().positive('Quantidade deve ser maior que zero'),
  valorUnitario: z.number().nonnegative('Valor unitário não pode ser negativo'),
  desconto: z.number().nonnegative('Desconto não pode ser negativo').default(0),
  /**
   * Alíquota ad valorem do Imposto Seletivo, informada pelo usuário (em %).
   * Não existe alíquota oficial de IS publicada na base de referência.
   */
  aliquotaImpostoSeletivo: percentual.optional(),
});

export const regimeRegularRequestSchema = z.object({
  anoCompetencia: z.number().int().min(2026).max(2033),
  dataFatoGerador: z.string().min(10),
  tipoOperacao: z.enum(['venda', 'servico', 'importacao']),
  ufOrigem: z.string().length(2),
  ufDestino: z.string().length(2),
  municipioDestino: z.string().min(2),
  codigoIbgeDestino: z.string().min(7).max(7).optional(),
  /**
   * Alíquotas nominais de CBS/IBS informadas pelo usuário. Só valem a partir
   * de 2027 (em 2026 a base oficial define as alíquotas). Sem elas, o app usa
   * estimativas próprias e avisa no resultado.
   */
  aliquotasNominais: aliquotasNominaisSchema.optional(),
  itens: z.array(regimeRegularItemSchema).min(1, 'Adicione ao menos um item à operação'),
});

export type AliquotasNominaisInput = z.infer<typeof aliquotasNominaisSchema>;
export type RegimeRegularItemInput = z.input<typeof regimeRegularItemSchema>;
export type RegimeRegularRequest = z.input<typeof regimeRegularRequestSchema>;

/** Valores de um tributo. Alíquotas e reduções em pontos percentuais. */
export interface TributoValor {
  /** Alíquota nominal publicada (4 casas). */
  aliquotaPct: number;
  /** Percentual de redução aplicado (ex.: 60 = 60%). */
  reducaoPct: number;
  /** Alíquota efetiva publicada (4 casas): nominal × (1 − redução). */
  aliquotaEfetivaPct: number;
  /** Valor calculado (antes do diferimento). */
  valorCalculado: number;
  /** Valor diferido (CST 510). */
  valorDiferido: number;
  /** Valor devido = calculado − diferido. */
  valor: number;
}

export interface MemoriaCalculoPasso {
  itemDescricao?: string;
  tributo: string;
  baseCalculo: number;
  aliquotaEfetivaPct: number;
  valor: number;
  formula: string;
  fundamentacaoLegal: string;
}

export interface RegimeRegularItemResultado {
  id: string;
  descricao: string;
  ncmNbs: string;
  cst: string;
  cClassTrib: string;
  descricaoClassificacao: string;
  /** Valor da operação do item (quantidade × unitário − desconto). */
  valorItem: number;
  /** Base de CBS/IBS (inclui o IS calculado, quando houver). */
  baseCalculo: number;
  /** false quando o CST não gera grupo IBS/CBS no documento (ex.: 410). */
  possuiGrupoIbsCbs: boolean;
  cbs: TributoValor;
  ibsEstadual: TributoValor;
  ibsMunicipal: TributoValor;
  impostoSeletivo: TributoValor;
  totalTributos: number;
}

export interface AvisoCalculo {
  tipo: 'estimativa' | 'informada' | 'limitacao';
  mensagem: string;
}

export interface MetaCalculo {
  motor: string;
  aviso: string;
  referencia: { repositorio: string; tag: string; commit: string; conferidoEm: string };
  timestamp: string;
  politicaArredondamento: string;
}

export interface RegimeRegularResponse {
  meta: MetaCalculo & {
    anoCompetencia: number;
    origemAliquotas: OrigemAliquotas;
    fonteAliquotas: string;
    aliquotasNominais: AliquotasNominaisInput;
    avisos: AvisoCalculo[];
  };
  resumo: {
    valorBruto: number;
    totalDescontos: number;
    valorOperacao: number;
    cbs: number;
    ibsEstadual: number;
    ibsMunicipal: number;
    ibs: number;
    impostoSeletivo: number;
    totalTributos: number;
    valorTotalComTributos: number;
    /** Total de tributos ÷ valor da operação × 100 (2 casas). */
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
  cClassTrib: z.string().regex(/^\d{6}$/).default('000001'),
  /**
   * Alíquotas efetivas de CBS e IBS no Simples (pCBSSN e pIBSSN, em %),
   * como publicadas na tabela de alíquotas efetivas do PGDAS-D. Quando
   * informadas, o app usa a fórmula do motor oficial do Simples Nacional.
   */
  aliquotasSimplesInformadas: z.object({ cbs: percentual, ibs: percentual }).optional(),
  /** Para a opção "por fora", a partir de 2027 (mesma regra do Regime Regular). */
  aliquotasNominais: aliquotasNominaisSchema.optional(),
});

export type SimplesNacionalRequest = z.input<typeof simplesNacionalRequestSchema>;

export interface SimplesComparativoModalidade {
  modalidade: ModalidadeSimples;
  titulo: string;
  /** IRPJ, CSLL, CPP e IPI que continuam no DAS. */
  valorDasDemaisTributos: number;
  /** PIS/Cofins, ICMS e ISS que ainda existem no ano (dentro do DAS). */
  valorTributosAntigos: number;
  valorCbs: number;
  valorIbs: number;
  totalRecolher: number;
  /** totalRecolher ÷ valor da operação × 100 (2 casas). */
  aliquotaEfetivaTotalPct: number;
  creditoTransferivelAdquirente: number;
  aproveitaCreditoInsumos: boolean;
  origemCbsIbs: OrigemAliquotas;
}

export interface SimplesNacionalResponse {
  meta: MetaCalculo & { anoCompetencia: number; avisos: AvisoCalculo[] };
  enquadramento: {
    anexo: AnexoSimples;
    descricaoAnexo: string;
    faixa: number;
    limiteInferior: number;
    limiteSuperior: number;
    aliquotaNominalPct: number;
    parcelaDeduzir: number;
    /** Alíquota efetiva do DAS em % (4 casas). */
    aliquotaEfetivaDasPct: number;
    /** Participação de PIS+Cofins na repartição da faixa (%). */
    participacaoPisCofinsPct: number;
    /** Participação de ICMS ou ISS na repartição da faixa (%). */
    participacaoIcmsIssPct: number;
    fonteTabela: string;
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
    motor: string;
    aviso: string;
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

/** Texto usado quando o XML não traz o campo. */
export const NAO_INFORMADO = 'Não informado';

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
  /** Valores lidos do XML; null quando o campo não existe no XML. */
  valores: {
    valorServicos: number | null;
    descontoIncondicionado: number | null;
    baseCalculo: number | null;
    aliquotaIss: number | null;
    valorIss: number | null;
    aliquotaCbs: number | null;
    valorCbs: number | null;
    aliquotaIbs: number | null;
    valorIbs: number | null;
    valorLiquido: number | null;
  };
  /** Campos esperados que não foram encontrados no XML. */
  camposAusentes: string[];
}

export interface AutotesteMotor {
  id: 'regime-regular' | 'simples-nacional' | 'validador-xml' | 'danfse';
  nome: string;
  endpoint: string;
  /** Resultado de um cálculo de conferência executado agora no servidor. */
  status: 'ok' | 'falhou';
  detalhe: string;
}

export interface HealthResponse {
  status: 'ok' | 'falhou';
  timestamp: string;
  app: { nome: string; versao: string; aviso: string };
  /** Dados oficiais embutidos no app (extraídos das migrações SQL oficiais). */
  dadosOficiais: {
    repositorio: string;
    tag: string;
    commit: string;
    ultimaMigracao: string;
    dataUltimaMigracao: string;
    totalClassificacoes: number;
    licenca: string;
  };
  referencias: Array<{
    id: string;
    nome: string;
    repositorio: string;
    url: string;
    tag: string;
    commit: string;
    usoNoApp: string;
  }>;
  dataConferenciaReferencias: string;
  autotestes: AutotesteMotor[];
}

export interface SavedSimulation {
  id: string;
  tipo: 'Regime Regular' | 'Simples Nacional';
  titulo: string;
  anoCompetencia: CompetencyYear;
  valorOperacao: number;
  totalTributos: number;
  cargaEfetivaPercentual: number;
  /** Origem das alíquotas usadas no cálculo salvo. */
  origemAliquotas?: OrigemAliquotas;
  criadoEm: string;
  payload: RegimeRegularRequest | SimplesNacionalRequest;
}

/** Situação de um repositório oficial em relação à versão usada pelo app. */
export interface SituacaoRepositorio {
  id: string;
  nome: string;
  repositorio: string;
  /** Tag usada pelo app (src/engines/referencias.ts). */
  tagUsada: string;
  /** Maior tag numérica encontrada no GitHub; null se não foi possível consultar. */
  tagMaisRecente: string | null;
  situacao: 'atualizado' | 'nova_versao' | 'nao_verificado';
  detalhe: string;
}

/**
 * Resultado da consulta às tags dos repositórios oficiais no GitHub.
 * Só informa: os dados embutidos no app NUNCA mudam por causa desta consulta.
 */
export interface VerificacaoAtualizacoes {
  verificadoEm: string;
  repositorios: SituacaoRepositorio[];
}
