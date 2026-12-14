import { Decimal } from './decimal';
import type { AnexoSimples } from './types';

/**
 * Tabelas dos Anexos I a V da LC 123/2006 (redação da LC 155/2016):
 * alíquota nominal, parcela a deduzir e percentual de repartição dos
 * tributos em cada faixa.
 *
 * ATENÇÃO: estes números NÃO vêm de uma base oficial em formato de dados.
 * O motor oficial do Simples Nacional (ReceitaFederal/calculadora-rtc-simples-nacional)
 * não calcula a partir destas faixas: ele recebe as alíquotas efetivas de
 * CBS e IBS (pCBSSN e pIBSSN) publicadas pelo PGDAS-D. As tabelas abaixo
 * foram transcritas do texto da lei e servem só para ESTIMATIVAS.
 *
 * Conferência (2026-12-14): todas as células (limites, alíquotas nominais,
 * parcelas a deduzir e percentuais de repartição dos 5 anexos, 300 valores)
 * conferem com o texto compilado da LC 123/2006 publicado no Planalto
 * (www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm, arquivo HTML enviado
 * pelo responsável pelo projeto), na redação da LC 155/2016.
 *
 * Teto do ISS (nota (*) dos Anexos III e IV): aplicado por
 * `reparticaoAplicavel`. Não aplicado: a transferência da "diferença
 * centesimal" ao tributo de maior percentual (art. 18, § 1º-B, II), que
 * afeta só o arredondamento de cada percentual efetivo.
 */

export const FONTE_TABELAS_LC123 =
  'LC 123/2006, Anexos I a V (redação da LC 155/2016), conferidos com o texto compilado do Planalto em 14/12/2026';

export interface ReparticaoFaixa {
  irpj: number;
  csll: number;
  cofins: number;
  pis: number;
  cpp: number;
  ipi: number;
  /** ICMS (Anexos I e II) ou ISS (Anexos III, IV e V). */
  icmsIss: number;
}

export interface SimplesBracket {
  faixa: number;
  limiteInferior: number;
  limiteSuperior: number;
  /** Alíquota nominal em % */
  aliquotaNominalPct: number;
  parcelaDeduzir: number;
  /** Percentuais de repartição (somam 100). */
  reparticao: ReparticaoFaixa;
}

export interface SimplesAnexoInfo {
  anexo: AnexoSimples;
  titulo: string;
  descricao: string;
  /** Nome do tributo local substituído pelo IBS. */
  tributoLocal: 'ICMS' | 'ISS';
  faixas: SimplesBracket[];
}

const LIMITES: Array<[number, number]> = [
  [0, 180000],
  [180000.01, 360000],
  [360000.01, 720000],
  [720000.01, 1800000],
  [1800000.01, 3600000],
  [3600000.01, 4800000],
];

type Linha = [aliquota: number, deduzir: number, irpj: number, csll: number, cofins: number, pis: number, cpp: number, ipi: number, icmsIss: number];

function montar(linhas: Linha[]): SimplesBracket[] {
  return linhas.map(([aliquota, deduzir, irpj, csll, cofins, pis, cpp, ipi, icmsIss], i) => ({
    faixa: i + 1,
    limiteInferior: LIMITES[i][0],
    limiteSuperior: LIMITES[i][1],
    aliquotaNominalPct: aliquota,
    parcelaDeduzir: deduzir,
    reparticao: { irpj, csll, cofins, pis, cpp, ipi, icmsIss },
  }));
}

export const SIMPLES_ANEXOS: Record<AnexoSimples, SimplesAnexoInfo> = {
  I: {
    anexo: 'I',
    titulo: 'Anexo I — Comércio',
    descricao: 'Revenda de mercadorias',
    tributoLocal: 'ICMS',
    faixas: montar([
      [4, 0, 5.5, 3.5, 12.74, 2.76, 41.5, 0, 34],
      [7.3, 5940, 5.5, 3.5, 12.74, 2.76, 41.5, 0, 34],
      [9.5, 13860, 5.5, 3.5, 12.74, 2.76, 42, 0, 33.5],
      [10.7, 22500, 5.5, 3.5, 12.74, 2.76, 42, 0, 33.5],
      [14.3, 87300, 5.5, 3.5, 12.74, 2.76, 42, 0, 33.5],
      [19, 378000, 13.5, 10, 28.27, 6.13, 42.1, 0, 0],
    ]),
  },
  II: {
    anexo: 'II',
    titulo: 'Anexo II — Indústria',
    descricao: 'Fabricação de produtos',
    tributoLocal: 'ICMS',
    faixas: montar([
      [4.5, 0, 5.5, 3.5, 11.51, 2.49, 37.5, 7.5, 32],
      [7.8, 5940, 5.5, 3.5, 11.51, 2.49, 37.5, 7.5, 32],
      [10, 13860, 5.5, 3.5, 11.51, 2.49, 37.5, 7.5, 32],
      [11.2, 22500, 5.5, 3.5, 11.51, 2.49, 37.5, 7.5, 32],
      [14.7, 85500, 5.5, 3.5, 11.51, 2.49, 37.5, 7.5, 32],
      [30, 720000, 8.5, 7.5, 20.96, 4.54, 23.5, 35, 0],
    ]),
  },
  III: {
    anexo: 'III',
    titulo: 'Anexo III — Serviços',
    descricao: 'Serviços em geral (e atividades do Anexo V com Fator R ≥ 28%)',
    tributoLocal: 'ISS',
    faixas: montar([
      [6, 0, 4, 3.5, 12.82, 2.78, 43.4, 0, 33.5],
      [11.2, 9360, 4, 3.5, 14.05, 3.05, 43.4, 0, 32],
      [13.5, 17640, 4, 3.5, 13.64, 2.96, 43.4, 0, 32.5],
      [16, 35640, 4, 3.5, 13.64, 2.96, 43.4, 0, 32.5],
      [21, 125640, 4, 3.5, 12.82, 2.78, 43.4, 0, 33.5],
      [33, 648000, 35, 15, 16.03, 3.47, 30.5, 0, 0],
    ]),
  },
  IV: {
    anexo: 'IV',
    titulo: 'Anexo IV — Serviços (CPP fora do DAS)',
    descricao: 'Construção, vigilância, limpeza e advocacia, entre outros',
    tributoLocal: 'ISS',
    faixas: montar([
      [4.5, 0, 18.8, 15.2, 17.67, 3.83, 0, 0, 44.5],
      [9, 8100, 19.8, 15.2, 20.55, 4.45, 0, 0, 40],
      [10.2, 12420, 20.8, 15.2, 19.73, 4.27, 0, 0, 40],
      [14, 39780, 17.8, 19.2, 18.9, 4.1, 0, 0, 40],
      [22, 183780, 18.8, 19.2, 18.08, 3.92, 0, 0, 40],
      [33, 828000, 53.5, 21.5, 20.55, 4.45, 0, 0, 0],
    ]),
  },
  V: {
    anexo: 'V',
    titulo: 'Anexo V — Serviços (Fator R < 28%)',
    descricao: 'Serviços intelectuais, técnicos e de consultoria, entre outros',
    tributoLocal: 'ISS',
    faixas: montar([
      [15.5, 0, 25, 15, 14.1, 3.05, 28.85, 0, 14],
      [18, 4500, 23, 15, 14.1, 3.05, 27.85, 0, 17],
      [19.5, 9900, 24, 15, 14.92, 3.23, 23.85, 0, 19],
      [20.5, 17100, 21, 15, 15.74, 3.41, 23.85, 0, 21],
      [23, 62100, 23, 12.5, 14.1, 3.05, 23.85, 0, 23.5],
      [30.5, 540000, 35, 15.5, 16.44, 3.56, 29.5, 0, 0],
    ]),
  },
};

export function encontrarFaixa(anexo: AnexoSimples, rbt12: number): SimplesBracket {
  const faixas = SIMPLES_ANEXOS[anexo].faixas;
  return faixas.find((f) => rbt12 <= f.limiteSuperior) ?? faixas[faixas.length - 1];
}

/**
 * Nota (*) dos Anexos III e IV da LC 123/2006: "O percentual efetivo máximo
 * devido ao ISS será de 5%, transferindo-se a diferença, de forma
 * proporcional, aos tributos federais da mesma faixa". Na 5ª faixa, acima do
 * limiar, cada tributo federal = (alíquota efetiva − 5%) × coeficiente, e o
 * ISS fica fixo em 5%.
 */
const TETO_ISS: Partial<Record<AnexoSimples, { limiarPct: string; coeficientes: Partial<ReparticaoFaixa> }>> = {
  III: { limiarPct: '14.92537', coeficientes: { irpj: 6.02, csll: 5.26, cofins: 19.28, pis: 4.18, cpp: 65.26 } },
  IV: { limiarPct: '12.5', coeficientes: { irpj: 31.33, csll: 32, cofins: 30.13, pis: 6.54 } },
};

const PERCENTUAL_MAXIMO_ISS = 5;

export interface ReparticaoAplicavel {
  /** Participação de cada tributo no DAS, em % da alíquota efetiva. */
  reparticao: Record<keyof ReparticaoFaixa, Decimal>;
  tetoIssAplicado: boolean;
  /** Texto para a memória de cálculo quando o teto é aplicado. */
  descricaoTeto?: string;
}

/** Repartição a usar na faixa, já com o teto do ISS quando ele se aplica. */
export function reparticaoAplicavel(
  anexo: AnexoSimples,
  faixa: SimplesBracket,
  aliquotaEfetivaPct: Decimal
): ReparticaoAplicavel {
  const tabela = Object.fromEntries(
    Object.entries(faixa.reparticao).map(([k, v]) => [k, Decimal.of(v)])
  ) as Record<keyof ReparticaoFaixa, Decimal>;
  const teto = TETO_ISS[anexo];
  if (!teto || faixa.faixa !== 5 || aliquotaEfetivaPct.compare(teto.limiarPct) <= 0) {
    return { reparticao: tabela, tetoIssAplicado: false };
  }
  const efetiva = aliquotaEfetivaPct;
  const excedente = efetiva.minus(PERCENTUAL_MAXIMO_ISS);
  const parte = (coef: number | undefined) =>
    coef ? excedente.times(coef).dividedBy(efetiva) : Decimal.ZERO;
  const c = teto.coeficientes;
  return {
    reparticao: {
      irpj: parte(c.irpj),
      csll: parte(c.csll),
      cofins: parte(c.cofins),
      pis: parte(c.pis),
      cpp: parte(c.cpp),
      ipi: Decimal.ZERO,
      icmsIss: Decimal.of(PERCENTUAL_MAXIMO_ISS).times(100).dividedBy(efetiva),
    },
    tetoIssAplicado: true,
    descricaoTeto: `Teto do ISS (LC 123/2006, Anexo ${anexo}, nota (*)): alíquota efetiva acima de ${teto.limiarPct.replace('.', ',')}% na 5ª faixa, ISS fixo em 5% e o excedente (alíquota efetiva − 5%) repartido entre os tributos federais.`,
  };
}
