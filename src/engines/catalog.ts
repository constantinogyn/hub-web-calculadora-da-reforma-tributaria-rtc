import type { AnexoSimples, ClassTribItem, CompetencyYear, CstCodigo, TransitionYearRule } from './types';

export const TRANSITION_SCHEDULE: Record<CompetencyYear, TransitionYearRule> = {
  2026: {
    ano: 2026,
    fase: 'Ano-Teste (Alíquotas Experimentais)',
    resumo:
      'Início da escrituração de CBS (0,9%) e IBS (0,1%) com compensação integral contra PIS/Cofins. Sem cobrança de Imposto Seletivo.',
    aliquotaCbsReferencia: 0.009,
    aliquotaIbsEstadualReferencia: 0.0005,
    aliquotaIbsMunicipalReferencia: 0.0005,
    impostoSeletivoAtivo: false,
    percentualExtincaoLegado: 0,
    marcosLegais: 'EC 132/2023 Art. 125 · LC 214/2025 Art. 343–346',
  },
  2027: {
    ano: 2027,
    fase: 'CBS Plena + Início do Imposto Seletivo',
    resumo:
      'Extinção definitiva de PIS e Cofins; entrada em vigor da CBS plena (8,8%) e do Imposto Seletivo (IS). IBS permanece em 0,1%.',
    aliquotaCbsReferencia: 0.088,
    aliquotaIbsEstadualReferencia: 0.0005,
    aliquotaIbsMunicipalReferencia: 0.0005,
    impostoSeletivoAtivo: true,
    percentualExtincaoLegado: 25,
    marcosLegais: 'EC 132/2023 Art. 126 · Extinção PIS/Cofins e IPI (exceto ZFM)',
  },
  2028: {
    ano: 2028,
    fase: 'Consolidação Federal (CBS + IS)',
    resumo:
      'Segundo ano de CBS plena e Imposto Seletivo com manutenção das alíquotas de teste do IBS (0,05% Estadual + 0,05% Municipal).',
    aliquotaCbsReferencia: 0.088,
    aliquotaIbsEstadualReferencia: 0.0005,
    aliquotaIbsMunicipalReferencia: 0.0005,
    impostoSeletivoAtivo: true,
    percentualExtincaoLegado: 25,
    marcosLegais: 'EC 132/2023 Art. 126 · Avaliação da alíquota de referência',
  },
  2029: {
    ano: 2029,
    fase: 'Transição ICMS/ISS → IBS (10%)',
    resumo:
      'Redução de 10% das alíquotas de ICMS e ISS com entrada proporcional de 10% da alíquota de referência do IBS.',
    aliquotaCbsReferencia: 0.088,
    aliquotaIbsEstadualReferencia: 0.0142,
    aliquotaIbsMunicipalReferencia: 0.0035,
    impostoSeletivoAtivo: true,
    percentualExtincaoLegado: 40,
    marcosLegais: 'EC 132/2023 Art. 128 · Redução de 1/10 de ICMS e ISS',
  },
  2030: {
    ano: 2030,
    fase: 'Transição ICMS/ISS → IBS (20%)',
    resumo:
      'Redução acumulada de 20% em ICMS e ISS, elevando o IBS para 20% da alíquota cheia de referência.',
    aliquotaCbsReferencia: 0.088,
    aliquotaIbsEstadualReferencia: 0.0284,
    aliquotaIbsMunicipalReferencia: 0.007,
    impostoSeletivoAtivo: true,
    percentualExtincaoLegado: 55,
    marcosLegais: 'EC 132/2023 Art. 128 · Redução de 2/10 de ICMS e ISS',
  },
  2031: {
    ano: 2031,
    fase: 'Transição ICMS/ISS → IBS (30%)',
    resumo:
      'Redução acumulada de 30% em ICMS e ISS e ampliação gradual da cobrança no destino pelo IBS.',
    aliquotaCbsReferencia: 0.088,
    aliquotaIbsEstadualReferencia: 0.0426,
    aliquotaIbsMunicipalReferencia: 0.0105,
    impostoSeletivoAtivo: true,
    percentualExtincaoLegado: 70,
    marcosLegais: 'EC 132/2023 Art. 128 · Redução de 3/10 de ICMS e ISS',
  },
  2032: {
    ano: 2032,
    fase: 'Transição ICMS/ISS → IBS (40%)',
    resumo:
      'Último ano de convivência com ICMS e ISS (reduzidos em 40%) antes da migração integral para o IVA Dual.',
    aliquotaCbsReferencia: 0.088,
    aliquotaIbsEstadualReferencia: 0.0568,
    aliquotaIbsMunicipalReferencia: 0.014,
    impostoSeletivoAtivo: true,
    percentualExtincaoLegado: 85,
    marcosLegais: 'EC 132/2023 Art. 128 · Redução de 4/10 de ICMS e ISS',
  },
  2033: {
    ano: 2033,
    fase: 'Vigência Plena do IVA Dual',
    resumo:
      'Extinção completa de ICMS e ISS. Operação integral de CBS (8,8%) + IBS (17,7%) = 26,5% de referência + Imposto Seletivo.',
    aliquotaCbsReferencia: 0.088,
    aliquotaIbsEstadualReferencia: 0.142,
    aliquotaIbsMunicipalReferencia: 0.035,
    impostoSeletivoAtivo: true,
    percentualExtincaoLegado: 100,
    marcosLegais: 'EC 132/2023 Art. 129 · Vigência plena da LC 214/2025',
  },
};

export const TRANSITION_YEARS: CompetencyYear[] = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033];

export const CST_OPTIONS: Array<{ codigo: CstCodigo; descricao: string; fatorTributacao: number }> = [
  { codigo: '000', descricao: '000 — Tributação Integral', fatorTributacao: 1 },
  { codigo: '200', descricao: '200 — Alíquota Diferenciada / Reduzida', fatorTributacao: 1 },
  { codigo: '410', descricao: '410 — Imunidade ou Não Incidência', fatorTributacao: 0 },
  { codigo: '510', descricao: '510 — Diferimento', fatorTributacao: 0 },
  { codigo: '620', descricao: '620 — Tributação Monofásica', fatorTributacao: 1 },
];

/**
 * Tabela oficial simplificada baseada em calculadora-pro.db (cClassTrib / LC 214/2025)
 */
export const CLASS_TRIB_CATALOG: ClassTribItem[] = [
  {
    codigo: '000001',
    descricao: 'Tributação Integral Padrão — Bens e Serviços Gerais',
    cstPadrao: '000',
    ncmNbsExemplo: '8471.30.12',
    categoria: 'Regra Geral',
    reducaoCbs: 0,
    reducaoIbs: 0,
    aliquotaIsReferencia: 0,
    fundamentacaoLegal: 'LC 214/2025, Art. 4º e Art. 14 (Alíquota Padrão)',
  },
  {
    codigo: '000002',
    descricao: 'Serviços de Tecnologia, Software e Licenciamento',
    cstPadrao: '000',
    ncmNbsExemplo: '1.1502.10.00',
    categoria: 'Serviços TI',
    reducaoCbs: 0,
    reducaoIbs: 0,
    aliquotaIsReferencia: 0,
    fundamentacaoLegal: 'LC 214/2025, Art. 4º, § 1º (Operações Onerosas com Bens Imateriais)',
  },
  {
    codigo: '200003',
    descricao: 'Cesta Básica Nacional de Alimentos (Alíquota Zero)',
    cstPadrao: '200',
    ncmNbsExemplo: '1006.30.21',
    categoria: 'Alíquota Zero (100% Red.)',
    reducaoCbs: 1,
    reducaoIbs: 1,
    aliquotaIsReferencia: 0,
    fundamentacaoLegal: 'LC 214/2025, Art. 125 e Anexo I (Cesta Básica Nacional)',
  },
  {
    codigo: '200028',
    descricao: 'Serviços de Saúde e Dispositivos Médicos (Redução 60%)',
    cstPadrao: '200',
    ncmNbsExemplo: '1.2301.11.00',
    categoria: 'Redução 60%',
    reducaoCbs: 0.6,
    reducaoIbs: 0.6,
    aliquotaIsReferencia: 0,
    fundamentacaoLegal: 'LC 214/2025, Art. 130 e Anexo III (Serviços de Saúde)',
  },
  {
    codigo: '200029',
    descricao: 'Serviços de Educação e Ensino (Redução 60%)',
    cstPadrao: '200',
    ncmNbsExemplo: '1.2201.10.00',
    categoria: 'Redução 60%',
    reducaoCbs: 0.6,
    reducaoIbs: 0.6,
    aliquotaIsReferencia: 0,
    fundamentacaoLegal: 'LC 214/2025, Art. 129 e Anexo II (Serviços de Educação)',
  },
  {
    codigo: '200014',
    descricao: 'Insumos Agropecuários e Aquícolas (Redução 60%)',
    cstPadrao: '200',
    ncmNbsExemplo: '3105.20.00',
    categoria: 'Redução 60%',
    reducaoCbs: 0.6,
    reducaoIbs: 0.6,
    aliquotaIsReferencia: 0,
    fundamentacaoLegal: 'LC 214/2025, Art. 138 e Anexo IX (Insumos Agropecuários)',
  },
  {
    codigo: '200031',
    descricao: 'Medicamentos Registrados na Anvisa (Redução 60%)',
    cstPadrao: '200',
    ncmNbsExemplo: '3004.90.99',
    categoria: 'Redução 60%',
    reducaoCbs: 0.6,
    reducaoIbs: 0.6,
    aliquotaIsReferencia: 0,
    fundamentacaoLegal: 'LC 214/2025, Art. 133 e Anexo XIV (Medicamentos)',
  },
  {
    codigo: '200034',
    descricao: 'Serviços de Profissões Regulamentadas (Redução 30%)',
    cstPadrao: '200',
    ncmNbsExemplo: '1.1401.11.00',
    categoria: 'Redução 30%',
    reducaoCbs: 0.3,
    reducaoIbs: 0.3,
    aliquotaIsReferencia: 0,
    fundamentacaoLegal: 'LC 214/2025, Art. 127 (Profissões Intelectuais Regulamentadas)',
  },
  {
    codigo: '200038',
    descricao: 'Transporte Coletivo de Passageiros (Redução 60%)',
    cstPadrao: '200',
    ncmNbsExemplo: '1.0401.11.00',
    categoria: 'Redução 60%',
    reducaoCbs: 0.6,
    reducaoIbs: 0.6,
    aliquotaIsReferencia: 0,
    fundamentacaoLegal: 'LC 214/2025, Art. 135 (Transporte Coletivo)',
  },
  {
    codigo: '200041',
    descricao: 'Produções Culturais, Artísticas e Jornalísticas (Redução 60%)',
    cstPadrao: '200',
    ncmNbsExemplo: '1.2501.10.00',
    categoria: 'Redução 60%',
    reducaoCbs: 0.6,
    reducaoIbs: 0.6,
    aliquotaIsReferencia: 0,
    fundamentacaoLegal: 'LC 214/2025, Art. 139 (Atividades Culturais e Eventos)',
  },
  {
    codigo: '000091',
    descricao: 'Veículos Automotores — Incidência de Imposto Seletivo (IS 8%)',
    cstPadrao: '000',
    ncmNbsExemplo: '8703.23.10',
    categoria: 'Sujeito a IS',
    reducaoCbs: 0,
    reducaoIbs: 0,
    aliquotaIsReferencia: 0.08,
    fundamentacaoLegal: 'LC 214/2025, Art. 409 e Art. 418 (Imposto Seletivo — Veículos)',
  },
  {
    codigo: '000095',
    descricao: 'Bebidas Açucaradas / Alcoólicas — Incidência de Imposto Seletivo (IS 12%)',
    cstPadrao: '000',
    ncmNbsExemplo: '2202.10.00',
    categoria: 'Sujeito a IS',
    reducaoCbs: 0,
    reducaoIbs: 0,
    aliquotaIsReferencia: 0.12,
    fundamentacaoLegal: 'LC 214/2025, Art. 409, V e Art. 422 (Imposto Seletivo — Bebidas)',
  },
  {
    codigo: '410001',
    descricao: 'Exportação de Bens ou Serviços para o Exterior (Imunidade)',
    cstPadrao: '410',
    ncmNbsExemplo: '0901.11.10',
    categoria: 'Imunidade',
    reducaoCbs: 1,
    reducaoIbs: 1,
    aliquotaIsReferencia: 0,
    fundamentacaoLegal: 'CF/88 Art. 156-A, § 1º, III · LC 214/2025, Art. 79 (Imunidade Exportação)',
  },
  {
    codigo: '510001',
    descricao: 'Operação com Diferimento na Cadeia Produtiva',
    cstPadrao: '510',
    ncmNbsExemplo: '2710.19.21',
    categoria: 'Diferimento',
    reducaoCbs: 0,
    reducaoIbs: 0,
    aliquotaIsReferencia: 0,
    fundamentacaoLegal: 'LC 214/2025, Art. 28 (Diferimento do Recolhimento)',
  },
];

export interface UfOption {
  sigla: string;
  nome: string;
  capital: string;
  codigoIbgeCapital: string;
  municipios: Array<{ nome: string; ibge: string }>;
}

export const UF_LIST: UfOption[] = [
  {
    sigla: 'SP',
    nome: 'São Paulo',
    capital: 'São Paulo',
    codigoIbgeCapital: '3550308',
    municipios: [
      { nome: 'São Paulo', ibge: '3550308' },
      { nome: 'Campinas', ibge: '3509502' },
      { nome: 'Santos', ibge: '3548500' },
    ],
  },
  {
    sigla: 'RJ',
    nome: 'Rio de Janeiro',
    capital: 'Rio de Janeiro',
    codigoIbgeCapital: '3304557',
    municipios: [
      { nome: 'Rio de Janeiro', ibge: '3304557' },
      { nome: 'Niterói', ibge: '3303302' },
    ],
  },
  {
    sigla: 'MG',
    nome: 'Minas Gerais',
    capital: 'Belo Horizonte',
    codigoIbgeCapital: '3106200',
    municipios: [
      { nome: 'Belo Horizonte', ibge: '3106200' },
      { nome: 'Uberlândia', ibge: '3170206' },
    ],
  },
  {
    sigla: 'DF',
    nome: 'Distrito Federal',
    capital: 'Brasília',
    codigoIbgeCapital: '5300108',
    municipios: [{ nome: 'Brasília', ibge: '5300108' }],
  },
  {
    sigla: 'PR',
    nome: 'Paraná',
    capital: 'Curitiba',
    codigoIbgeCapital: '4106902',
    municipios: [
      { nome: 'Curitiba', ibge: '4106902' },
      { nome: 'Londrina', ibge: '4113700' },
    ],
  },
  {
    sigla: 'RS',
    nome: 'Rio Grande do Sul',
    capital: 'Porto Alegre',
    codigoIbgeCapital: '4314902',
    municipios: [
      { nome: 'Porto Alegre', ibge: '4314902' },
      { nome: 'Caxias do Sul', ibge: '4305108' },
    ],
  },
  {
    sigla: 'SC',
    nome: 'Santa Catarina',
    capital: 'Florianópolis',
    codigoIbgeCapital: '4205407',
    municipios: [
      { nome: 'Florianópolis', ibge: '4205407' },
      { nome: 'Joinville', ibge: '4209102' },
    ],
  },
  {
    sigla: 'BA',
    nome: 'Bahia',
    capital: 'Salvador',
    codigoIbgeCapital: '2927408',
    municipios: [{ nome: 'Salvador', ibge: '2927408' }],
  },
  {
    sigla: 'PE',
    nome: 'Pernambuco',
    capital: 'Recife',
    codigoIbgeCapital: '2611606',
    municipios: [{ nome: 'Recife', ibge: '2611606' }],
  },
  {
    sigla: 'CE',
    nome: 'Ceará',
    capital: 'Fortaleza',
    codigoIbgeCapital: '2304400',
    municipios: [{ nome: 'Fortaleza', ibge: '2304400' }],
  },
  {
    sigla: 'GO',
    nome: 'Goiás',
    capital: 'Goiânia',
    codigoIbgeCapital: '5208707',
    municipios: [{ nome: 'Goiânia', ibge: '5208707' }],
  },
  {
    sigla: 'AM',
    nome: 'Amazonas',
    capital: 'Manaus',
    codigoIbgeCapital: '1302603',
    municipios: [{ nome: 'Manaus', ibge: '1302603' }],
  },
];

export interface SimplesBracket {
  faixa: number;
  limiteInferior: number;
  limiteSuperior: number;
  aliquotaNominal: number;
  parcelaDeduzir: number;
  /** Participação percentual de PIS+Cofins -> CBS na repartição do DAS */
  reparticaoCbs: number;
  /** Participação percentual de ICMS/ISS -> IBS na repartição do DAS */
  reparticaoIbs: number;
}

export interface SimplesAnexoInfo {
  anexo: AnexoSimples;
  titulo: string;
  descricao: string;
  faixas: SimplesBracket[];
}

export const SIMPLES_ANEXOS: Record<AnexoSimples, SimplesAnexoInfo> = {
  I: {
    anexo: 'I',
    titulo: 'Anexo I — Comércio',
    descricao: 'Lojas, varejo, atacado e revenda de mercadorias',
    faixas: [
      { faixa: 1, limiteInferior: 0, limiteSuperior: 180000, aliquotaNominal: 0.04, parcelaDeduzir: 0, reparticaoCbs: 0.155, reparticaoIbs: 0.34 },
      { faixa: 2, limiteInferior: 180000.01, limiteSuperior: 360000, aliquotaNominal: 0.073, parcelaDeduzir: 5940, reparticaoCbs: 0.155, reparticaoIbs: 0.34 },
      { faixa: 3, limiteInferior: 360000.01, limiteSuperior: 720000, aliquotaNominal: 0.095, parcelaDeduzir: 13860, reparticaoCbs: 0.155, reparticaoIbs: 0.335 },
      { faixa: 4, limiteInferior: 720000.01, limiteSuperior: 1800000, aliquotaNominal: 0.107, parcelaDeduzir: 22500, reparticaoCbs: 0.155, reparticaoIbs: 0.335 },
      { faixa: 5, limiteInferior: 1800000.01, limiteSuperior: 3600000, aliquotaNominal: 0.143, parcelaDeduzir: 87300, reparticaoCbs: 0.155, reparticaoIbs: 0.335 },
      { faixa: 6, limiteInferior: 3600000.01, limiteSuperior: 4800000, aliquotaNominal: 0.19, parcelaDeduzir: 378000, reparticaoCbs: 0.225, reparticaoIbs: 0.0 },
    ],
  },
  II: {
    anexo: 'II',
    titulo: 'Anexo II — Indústria',
    descricao: 'Fábricas e estabelecimentos industriais',
    faixas: [
      { faixa: 1, limiteInferior: 0, limiteSuperior: 180000, aliquotaNominal: 0.045, parcelaDeduzir: 0, reparticaoCbs: 0.145, reparticaoIbs: 0.32 },
      { faixa: 2, limiteInferior: 180000.01, limiteSuperior: 360000, aliquotaNominal: 0.078, parcelaDeduzir: 5940, reparticaoCbs: 0.145, reparticaoIbs: 0.32 },
      { faixa: 3, limiteInferior: 360000.01, limiteSuperior: 720000, aliquotaNominal: 0.1, parcelaDeduzir: 13860, reparticaoCbs: 0.145, reparticaoIbs: 0.32 },
      { faixa: 4, limiteInferior: 720000.01, limiteSuperior: 1800000, aliquotaNominal: 0.112, parcelaDeduzir: 22500, reparticaoCbs: 0.145, reparticaoIbs: 0.32 },
      { faixa: 5, limiteInferior: 1800000.01, limiteSuperior: 3600000, aliquotaNominal: 0.147, parcelaDeduzir: 85500, reparticaoCbs: 0.145, reparticaoIbs: 0.32 },
      { faixa: 6, limiteInferior: 3600000.01, limiteSuperior: 4800000, aliquotaNominal: 0.3, parcelaDeduzir: 720000, reparticaoCbs: 0.21, reparticaoIbs: 0.0 },
    ],
  },
  III: {
    anexo: 'III',
    titulo: 'Anexo III — Serviços Gerais',
    descricao: 'Manutenção, TI (Fator R ≥ 28%), agências, contabilidade e clínicas',
    faixas: [
      { faixa: 1, limiteInferior: 0, limiteSuperior: 180000, aliquotaNominal: 0.06, parcelaDeduzir: 0, reparticaoCbs: 0.156, reparticaoIbs: 0.335 },
      { faixa: 2, limiteInferior: 180000.01, limiteSuperior: 360000, aliquotaNominal: 0.112, parcelaDeduzir: 9360, reparticaoCbs: 0.168, reparticaoIbs: 0.32 },
      { faixa: 3, limiteInferior: 360000.01, limiteSuperior: 720000, aliquotaNominal: 0.135, parcelaDeduzir: 17640, reparticaoCbs: 0.164, reparticaoIbs: 0.325 },
      { faixa: 4, limiteInferior: 720000.01, limiteSuperior: 1800000, aliquotaNominal: 0.16, parcelaDeduzir: 35640, reparticaoCbs: 0.164, reparticaoIbs: 0.325 },
      { faixa: 5, limiteInferior: 1800000.01, limiteSuperior: 3600000, aliquotaNominal: 0.21, parcelaDeduzir: 125640, reparticaoCbs: 0.155, reparticaoIbs: 0.335 },
      { faixa: 6, limiteInferior: 3600000.01, limiteSuperior: 4800000, aliquotaNominal: 0.33, parcelaDeduzir: 648000, reparticaoCbs: 0.215, reparticaoIbs: 0.0 },
    ],
  },
  IV: {
    anexo: 'IV',
    titulo: 'Anexo IV — Construção, Obras e Advocacia',
    descricao: 'Serviços com CPP recolhida separadamente',
    faixas: [
      { faixa: 1, limiteInferior: 0, limiteSuperior: 180000, aliquotaNominal: 0.045, parcelaDeduzir: 0, reparticaoCbs: 0.217, reparticaoIbs: 0.445 },
      { faixa: 2, limiteInferior: 180000.01, limiteSuperior: 360000, aliquotaNominal: 0.09, parcelaDeduzir: 8100, reparticaoCbs: 0.251, reparticaoIbs: 0.4 },
      { faixa: 3, limiteInferior: 360000.01, limiteSuperior: 720000, aliquotaNominal: 0.102, parcelaDeduzir: 12420, reparticaoCbs: 0.251, reparticaoIbs: 0.4 },
      { faixa: 4, limiteInferior: 720000.01, limiteSuperior: 1800000, aliquotaNominal: 0.14, parcelaDeduzir: 39780, reparticaoCbs: 0.251, reparticaoIbs: 0.4 },
      { faixa: 5, limiteInferior: 1800000.01, limiteSuperior: 3600000, aliquotaNominal: 0.22, parcelaDeduzir: 183780, reparticaoCbs: 0.251, reparticaoIbs: 0.4 },
      { faixa: 6, limiteInferior: 3600000.01, limiteSuperior: 4800000, aliquotaNominal: 0.33, parcelaDeduzir: 828000, reparticaoCbs: 0.31, reparticaoIbs: 0.0 },
    ],
  },
  V: {
    anexo: 'V',
    titulo: 'Anexo V — Serviços Intelectuais e Consultoria',
    descricao: 'Engenharia, auditoria, consultoria e tecnologia (Fator R < 28%)',
    faixas: [
      { faixa: 1, limiteInferior: 0, limiteSuperior: 180000, aliquotaNominal: 0.155, parcelaDeduzir: 0, reparticaoCbs: 0.172, reparticaoIbs: 0.14 },
      { faixa: 2, limiteInferior: 180000.01, limiteSuperior: 360000, aliquotaNominal: 0.18, parcelaDeduzir: 4500, reparticaoCbs: 0.172, reparticaoIbs: 0.17 },
      { faixa: 3, limiteInferior: 360000.01, limiteSuperior: 720000, aliquotaNominal: 0.195, parcelaDeduzir: 9900, reparticaoCbs: 0.181, reparticaoIbs: 0.19 },
      { faixa: 4, limiteInferior: 720000.01, limiteSuperior: 1800000, aliquotaNominal: 0.205, parcelaDeduzir: 17100, reparticaoCbs: 0.193, reparticaoIbs: 0.21 },
      { faixa: 5, limiteInferior: 1800000.01, limiteSuperior: 3600000, aliquotaNominal: 0.23, parcelaDeduzir: 62100, reparticaoCbs: 0.182, reparticaoIbs: 0.235 },
      { faixa: 6, limiteInferior: 3600000.01, limiteSuperior: 4800000, aliquotaNominal: 0.305, parcelaDeduzir: 540000, reparticaoCbs: 0.211, reparticaoIbs: 0.0 },
    ],
  },
};

export function findClassTrib(codigo: string): ClassTribItem {
  return CLASS_TRIB_CATALOG.find((item) => item.codigo === codigo) ?? CLASS_TRIB_CATALOG[0];
}
