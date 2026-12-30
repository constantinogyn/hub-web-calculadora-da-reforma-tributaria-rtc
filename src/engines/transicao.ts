import catalogo from './data/cclasstrib-oficial.json';
import { ErroValidacaoCalculo } from './classificacao';
import { FONTE_ALIQUOTA_2027 } from './cobranca2027';
import type { CompetencyYear } from './types';

/**
 * Alíquotas nominais em PONTOS PERCENTUAIS (0.9 = 0,9%).
 */
export interface AliquotasNominais {
  cbs: number;
  ibsEstadual: number;
  ibsMunicipal: number;
}

export type OrigemAliquotas = 'oficial' | 'fixada' | 'estimativa' | 'informada';

export interface FaseTransicao {
  ano: CompetencyYear;
  fase: string;
  resumo: string;
  /** Redução das alíquotas de ICMS e ISS no ano (ADCT, art. 128, incluído pela EC 132/2023). */
  reducaoIcmsIssPercentual: number;
  impostoSeletivoVigente: boolean;
}

export const TRANSITION_YEARS: CompetencyYear[] = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033];

const FONTE_TRANSICAO = 'ADCT, arts. 125 a 133 (incluídos pela EC 132/2023) e LC 214/2025';

/**
 * Linha do tempo da transição. Os textos descrevem marcos gerais; não
 * trazem alíquotas. As alíquotas estão em ALIQUOTAS_OFICIAIS (2026) e
 * ALIQUOTAS_ESTIMADAS (2027 em diante).
 */
export const TRANSITION_SCHEDULE: Record<CompetencyYear, FaseTransicao> = {
  2026: {
    ano: 2026,
    fase: 'Ano de teste',
    resumo:
      'CBS e IBS destacados com alíquotas de teste, previstas na base oficial (CBS 0,9%, IBS estadual 0,1%, IBS municipal 0,0%). Sem Imposto Seletivo.',
    reducaoIcmsIssPercentual: 0,
    impostoSeletivoVigente: false,
  },
  2027: {
    ano: 2027,
    fase: 'Início da CBS e do Imposto Seletivo',
    resumo: 'A partir de 1º de março (decisão do STF, ainda sujeita ao plenário), cobrança da CBS e do Imposto Seletivo e fim de PIS e Cofins. Até 28 de fevereiro, CBS e IBS só aparecem na nota.',
    reducaoIcmsIssPercentual: 0,
    impostoSeletivoVigente: true,
  },
  2028: {
    ano: 2028,
    fase: 'CBS e Imposto Seletivo',
    resumo: 'Mesmo modelo de 2027. A base oficial não traz alíquotas para este ano.',
    reducaoIcmsIssPercentual: 0,
    impostoSeletivoVigente: true,
  },
  2029: {
    ano: 2029,
    fase: 'Transição ICMS/ISS → IBS',
    resumo: 'ICMS e ISS reduzidos em 10%, com aumento gradual do IBS. A base oficial não traz alíquotas para este ano.',
    reducaoIcmsIssPercentual: 10,
    impostoSeletivoVigente: true,
  },
  2030: {
    ano: 2030,
    fase: 'Transição ICMS/ISS → IBS',
    resumo: 'ICMS e ISS reduzidos em 20%. A base oficial não traz alíquotas para este ano.',
    reducaoIcmsIssPercentual: 20,
    impostoSeletivoVigente: true,
  },
  2031: {
    ano: 2031,
    fase: 'Transição ICMS/ISS → IBS',
    resumo: 'ICMS e ISS reduzidos em 30%. A base oficial não traz alíquotas para este ano.',
    reducaoIcmsIssPercentual: 30,
    impostoSeletivoVigente: true,
  },
  2032: {
    ano: 2032,
    fase: 'Transição ICMS/ISS → IBS',
    resumo: 'ICMS e ISS reduzidos em 40%. A base oficial não traz alíquotas para este ano.',
    reducaoIcmsIssPercentual: 40,
    impostoSeletivoVigente: true,
  },
  2033: {
    ano: 2033,
    fase: 'Vigência plena de CBS e IBS',
    resumo: 'Extinção de ICMS e ISS. A base oficial não traz alíquotas para este ano.',
    reducaoIcmsIssPercentual: 100,
    impostoSeletivoVigente: true,
  },
};

export const FONTE_CRONOGRAMA = FONTE_TRANSICAO;

function aliquotaReferencia(tributo: 'CBS' | 'IBSUF' | 'IBSMun', ano: number): number | null {
  const data = `${ano}-01-01`;
  const linha = catalogo.aliquotasReferencia.find(
    (a) => a.tributo === tributo && a.inicio <= data && (!a.fim || a.fim >= data)
  );
  return linha ? linha.percentual : null;
}

/** Alíquotas de referência publicadas na base oficial (hoje, só 2026). */
export function aliquotasOficiais(ano: number): AliquotasNominais | null {
  const cbs = aliquotaReferencia('CBS', ano);
  const ibsEstadual = aliquotaReferencia('IBSUF', ano);
  const ibsMunicipal = aliquotaReferencia('IBSMun', ano);
  if (cbs === null || ibsEstadual === null || ibsMunicipal === null) return null;
  return { cbs, ibsEstadual, ibsMunicipal };
}

/**
 * ESTIMATIVAS deste app para 2027 a 2033 — não são valores oficiais.
 *
 * As migrações V0053 e V0056 do repositório oficial removeram as alíquotas
 * de CBS e IBS posteriores a 31/12/2026, e o motor oficial passou a exigir
 * que o usuário informe as alíquotas nominais a partir de 2027 (o resultado
 * sai como "cálculo simulado"). Os números abaixo são os que o app já usava:
 * CBS de 8,8% e IBS de 17,7% em 2033 (soma de 26,5%), com o IBS crescendo
 * em proporção à redução de ICMS/ISS. Servem só como ponto de partida e
 * podem ser substituídos pelo usuário na tela.
 *
 * Exceção: 2027 usa a CBS fixada pelo Senado (ver cobranca2027.ts), que a
 * base oficial ainda não traz. A de 2028 será recalculada em 2027.
 */
export const ALIQUOTAS_ESTIMADAS: Record<Exclude<CompetencyYear, 2026>, AliquotasNominais> = {
  2027: { cbs: 10.4, ibsEstadual: 0.05, ibsMunicipal: 0.05 },
  2028: { cbs: 8.8, ibsEstadual: 0.05, ibsMunicipal: 0.05 },
  2029: { cbs: 8.8, ibsEstadual: 1.42, ibsMunicipal: 0.35 },
  2030: { cbs: 8.8, ibsEstadual: 2.84, ibsMunicipal: 0.7 },
  2031: { cbs: 8.8, ibsEstadual: 4.26, ibsMunicipal: 1.05 },
  2032: { cbs: 8.8, ibsEstadual: 5.68, ibsMunicipal: 1.4 },
  2033: { cbs: 8.8, ibsEstadual: 14.2, ibsMunicipal: 3.5 },
};

export const FONTE_ESTIMATIVA =
  'Estimativa do app, sem fonte oficial: a base da Receita Federal (migrações V0053 e V0056) só traz alíquotas de CBS/IBS até 31/12/2026.';

export function fonteAliquotas(ano: number): string {
  return ano === 2027 ? FONTE_ALIQUOTA_2027 : FONTE_ESTIMATIVA;
}

export interface AliquotasResolvidas {
  aliquotas: AliquotasNominais;
  origem: OrigemAliquotas;
  fonte: string;
}

/**
 * Decide quais alíquotas nominais usar no ano:
 * - com valor oficial (2026): usa o oficial; informar outro valor é erro,
 *   como no motor oficial ("antes de 2027, é proibido");
 * - sem valor oficial: usa o informado pelo usuário ou, na falta dele, a
 *   estimativa do app — sempre sinalizada.
 */
export function resolverAliquotasNominais(
  ano: number,
  informadas?: AliquotasNominais | null
): AliquotasResolvidas {
  const oficiais = aliquotasOficiais(ano);
  if (oficiais) {
    if (informadas) {
      throw new ErroValidacaoCalculo(
        'ALIQUOTA_INFORMADA_PROIBIDA',
        `Em ${ano} a base oficial define as alíquotas de referência (CBS ${oficiais.cbs}%, IBS estadual ${oficiais.ibsEstadual}%, IBS municipal ${oficiais.ibsMunicipal}%); não informe alíquotas nominais para este ano.`,
        'aliquotasNominais'
      );
    }
    return {
      aliquotas: oficiais,
      origem: 'oficial',
      fonte: `Alíquotas de referência da base oficial (${catalogo.fonte.repositorio}, tag ${catalogo.fonte.tag}, tabela ALIQUOTA_REFERENCIA)`,
    };
  }
  if (informadas) {
    return {
      aliquotas: informadas,
      origem: 'informada',
      fonte: 'Alíquotas informadas pelo usuário (cálculo simulado; não há alíquota oficial para o ano).',
    };
  }
  const estimada = ALIQUOTAS_ESTIMADAS[ano as Exclude<CompetencyYear, 2026>];
  if (!estimada) {
    throw new ErroValidacaoCalculo('ANO_FORA_DO_PERIODO', `Ano fora do período suportado (2026 a 2033): ${ano}`, 'anoCompetencia');
  }
  return { aliquotas: estimada, origem: ano === 2027 ? 'fixada' : 'estimativa', fonte: fonteAliquotas(ano) };
}

/** Ano em que o app abre: o atual, dentro do período da transição. */
export function anoInicial(hoje: Date = new Date()): CompetencyYear {
  return Math.min(2033, Math.max(2026, hoje.getFullYear())) as CompetencyYear;
}
