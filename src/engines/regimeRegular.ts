import { CLASS_TRIB_CATALOG, CST_OPTIONS, TRANSITION_SCHEDULE, findClassTrib } from './catalog';
import {
  regimeRegularRequestSchema,
  type CompetencyYear,
  type MemoriaCalculoPasso,
  type RegimeRegularItemResultado,
  type RegimeRegularRequest,
  type RegimeRegularResponse,
} from './types';

/**
 * Arredondamento bancário (Half-Even / ABNT NBR 5891) em 2 casas decimais,
 * alinhado à política oficial do motor ReceitaFederal/calculadora-rtc-regime-regular.
 */
export function roundHalfEven(value: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  const scaled = value * factor;
  const floored = Math.floor(scaled);
  const diff = scaled - floored;
  const eps = 1e-10;

  if (Math.abs(diff - 0.5) < eps) {
    return (floored % 2 === 0 ? floored : floored + 1) / factor;
  }
  return Math.round(scaled) / factor;
}

export function roundRate(value: number): number {
  return Math.round(value * 1000000) / 1000000;
}

export function calcularRegimeRegular(input: RegimeRegularRequest): RegimeRegularResponse {
  const parsed = regimeRegularRequestSchema.parse(input);
  const yearKey = parsed.anoCompetencia as CompetencyYear;
  const yearRule = TRANSITION_SCHEDULE[yearKey];

  let valorBrutoTotal = 0;
  let totalDescontos = 0;
  let valorOperacaoTotal = 0;

  let somaCbs = 0;
  let somaIbsUf = 0;
  let somaIbsMun = 0;
  let somaIs = 0;

  const itensResultado: RegimeRegularItemResultado[] = [];
  const memoriaCalculo: MemoriaCalculoPasso[] = [];

  for (const item of parsed.itens) {
    const valorBrutoItem = roundHalfEven(item.quantidade * item.valorUnitario);
    const descontoItem = roundHalfEven(Math.min(item.desconto, valorBrutoItem));
    const baseCalculo = roundHalfEven(Math.max(0, valorBrutoItem - descontoItem));

    valorBrutoTotal = roundHalfEven(valorBrutoTotal + valorBrutoItem);
    totalDescontos = roundHalfEven(totalDescontos + descontoItem);
    valorOperacaoTotal = roundHalfEven(valorOperacaoTotal + baseCalculo);

    const classTrib = findClassTrib(item.cClassTrib);
    const cstMeta = CST_OPTIONS.find((c) => c.codigo === item.cst) ?? CST_OPTIONS[0];
    const fatorCst = cstMeta.fatorTributacao;

    // CST 410 (Imunidade/Não incidência) ou 510 (Diferimento) zera o recolhimento na operação
    const reducaoCbsEfetiva = fatorCst === 0 ? 1 : classTrib.reducaoCbs;
    const reducaoIbsEfetiva = fatorCst === 0 ? 1 : classTrib.reducaoIbs;

    const aliqCbsNominal = yearRule.aliquotaCbsReferencia;
    const aliqIbsUfNominal = yearRule.aliquotaIbsEstadualReferencia;
    const aliqIbsMunNominal = yearRule.aliquotaIbsMunicipalReferencia;
    const aliqIsNominal = yearRule.impostoSeletivoAtivo ? classTrib.aliquotaIsReferencia : 0;

    const aliqCbsEfetiva = roundRate(aliqCbsNominal * (1 - reducaoCbsEfetiva));
    const aliqIbsUfEfetiva = roundRate(aliqIbsUfNominal * (1 - reducaoIbsEfetiva));
    const aliqIbsMunEfetiva = roundRate(aliqIbsMunNominal * (1 - reducaoIbsEfetiva));
    const aliqIsEfetiva = roundRate(fatorCst === 0 ? 0 : aliqIsNominal);

    // Imposto Seletivo (IS) compõe a base da CBS e do IBS quando vigente (LC 214/2025 Art. 12, § 1º, II)
    const valorIs = roundHalfEven(baseCalculo * aliqIsEfetiva);
    const baseCbsIbs = roundHalfEven(baseCalculo + valorIs);

    const valorCbs = roundHalfEven(baseCbsIbs * aliqCbsEfetiva);
    const valorIbsUf = roundHalfEven(baseCbsIbs * aliqIbsUfEfetiva);
    const valorIbsMun = roundHalfEven(baseCbsIbs * aliqIbsMunEfetiva);

    somaIs = roundHalfEven(somaIs + valorIs);
    somaCbs = roundHalfEven(somaCbs + valorCbs);
    somaIbsUf = roundHalfEven(somaIbsUf + valorIbsUf);
    somaIbsMun = roundHalfEven(somaIbsMun + valorIbsMun);

    const totalTributosItem = roundHalfEven(valorCbs + valorIbsUf + valorIbsMun + valorIs);

    itensResultado.push({
      id: item.id,
      descricao: item.descricao,
      ncmNbs: item.ncmNbs,
      cst: item.cst,
      cClassTrib: classTrib.codigo,
      baseCalculo,
      cbs: {
        aliquotaNominal: aliqCbsNominal,
        reducaoAplicada: reducaoCbsEfetiva,
        aliquota: aliqCbsEfetiva,
        valor: valorCbs,
      },
      ibsEstadual: {
        aliquotaNominal: aliqIbsUfNominal,
        reducaoAplicada: reducaoIbsEfetiva,
        aliquota: aliqIbsUfEfetiva,
        valor: valorIbsUf,
      },
      ibsMunicipal: {
        aliquotaNominal: aliqIbsMunNominal,
        reducaoAplicada: reducaoIbsEfetiva,
        aliquota: aliqIbsMunEfetiva,
        valor: valorIbsMun,
      },
      impostoSeletivo: {
        aliquotaNominal: aliqIsNominal,
        reducaoAplicada: fatorCst === 0 ? 1 : 0,
        aliquota: aliqIsEfetiva,
        valor: valorIs,
      },
      totalTributos: totalTributosItem,
    });

    if (valorIs > 0) {
      memoriaCalculo.push({
        itemDescricao: item.descricao,
        tributo: 'Imposto Seletivo',
        baseCalculo,
        aliquotaEfetiva: aliqIsEfetiva,
        valor: valorIs,
        formula: `R$ ${baseCalculo.toFixed(2)} × ${(aliqIsEfetiva * 100).toFixed(2)}% (compõe base CBS/IBS)`,
        fundamentacaoLegal: `${classTrib.fundamentacaoLegal} · LC 214/2025 Art. 12, § 1º, II`,
      });
    }

    memoriaCalculo.push({
      itemDescricao: item.descricao,
      tributo: 'CBS',
      baseCalculo: baseCbsIbs,
      aliquotaEfetiva: aliqCbsEfetiva,
      valor: valorCbs,
      formula:
        reducaoCbsEfetiva > 0
          ? `R$ ${baseCbsIbs.toFixed(2)} × ${(aliqCbsNominal * 100).toFixed(2)}% × (1 − ${(reducaoCbsEfetiva * 100).toFixed(0)}%)`
          : `R$ ${baseCbsIbs.toFixed(2)} × ${(aliqCbsEfetiva * 100).toFixed(2)}%`,
      fundamentacaoLegal: `${classTrib.fundamentacaoLegal} · ${yearRule.marcosLegais}`,
    });

    memoriaCalculo.push({
      itemDescricao: item.descricao,
      tributo: 'IBS Estadual',
      baseCalculo: baseCbsIbs,
      aliquotaEfetiva: aliqIbsUfEfetiva,
      valor: valorIbsUf,
      formula:
        reducaoIbsEfetiva > 0
          ? `R$ ${baseCbsIbs.toFixed(2)} × ${(aliqIbsUfNominal * 100).toFixed(2)}% × (1 − ${(reducaoIbsEfetiva * 100).toFixed(0)}%) [Destino: ${parsed.ufDestino}]`
          : `R$ ${baseCbsIbs.toFixed(2)} × ${(aliqIbsUfEfetiva * 100).toFixed(2)}% [Destino: ${parsed.ufDestino}]`,
      fundamentacaoLegal: `LC 214/2025 Art. 11 (Princípio do Destino) · ${classTrib.fundamentacaoLegal}`,
    });

    memoriaCalculo.push({
      itemDescricao: item.descricao,
      tributo: 'IBS Municipal',
      baseCalculo: baseCbsIbs,
      aliquotaEfetiva: aliqIbsMunEfetiva,
      valor: valorIbsMun,
      formula:
        reducaoIbsEfetiva > 0
          ? `R$ ${baseCbsIbs.toFixed(2)} × ${(aliqIbsMunNominal * 100).toFixed(2)}% × (1 − ${(reducaoIbsEfetiva * 100).toFixed(0)}%) [Mun.: ${parsed.municipioDestino}]`
          : `R$ ${baseCbsIbs.toFixed(2)} × ${(aliqIbsMunEfetiva * 100).toFixed(2)}% [Mun.: ${parsed.municipioDestino}]`,
      fundamentacaoLegal: `LC 214/2025 Art. 11 (IBS Municipal) · ${yearRule.marcosLegais}`,
    });
  }

  const totalTributos = roundHalfEven(somaCbs + somaIbsUf + somaIbsMun + somaIs);
  const valorTotalComTributos = roundHalfEven(valorOperacaoTotal + totalTributos);
  const cargaEfetivaPercentual =
    valorOperacaoTotal > 0 ? roundHalfEven((totalTributos / valorOperacaoTotal) * 100, 2) : 0;

  const aliqEfetivaCbsTotal =
    valorOperacaoTotal > 0 ? roundRate(somaCbs / valorOperacaoTotal) : 0;
  const aliqEfetivaIbsUfTotal =
    valorOperacaoTotal > 0 ? roundRate(somaIbsUf / valorOperacaoTotal) : 0;
  const aliqEfetivaIbsMunTotal =
    valorOperacaoTotal > 0 ? roundRate(somaIbsMun / valorOperacaoTotal) : 0;
  const aliqEfetivaIsTotal =
    valorOperacaoTotal > 0 ? roundRate(somaIs / valorOperacaoTotal) : 0;

  return {
    meta: {
      engine: 'calculadora-rtc-regime-regular',
      commitSha: 'f1eebd7',
      versao: 'v1.4.2-rtc2026',
      timestamp: new Date().toISOString(),
      anoCompetencia: parsed.anoCompetencia,
      politicaArredondamento: 'ABNT NBR 5891 (Half-Even · 2 casas decimais)',
    },
    resumo: {
      valorBruto: valorBrutoTotal,
      totalDescontos,
      valorOperacao: valorOperacaoTotal,
      cbs: {
        aliquotaNominal: yearRule.aliquotaCbsReferencia,
        reducaoAplicada:
          yearRule.aliquotaCbsReferencia > 0
            ? roundRate(1 - aliqEfetivaCbsTotal / yearRule.aliquotaCbsReferencia)
            : 0,
        aliquota: aliqEfetivaCbsTotal,
        valor: somaCbs,
      },
      ibsEstadual: {
        aliquotaNominal: yearRule.aliquotaIbsEstadualReferencia,
        reducaoAplicada:
          yearRule.aliquotaIbsEstadualReferencia > 0
            ? roundRate(1 - aliqEfetivaIbsUfTotal / yearRule.aliquotaIbsEstadualReferencia)
            : 0,
        aliquota: aliqEfetivaIbsUfTotal,
        valor: somaIbsUf,
      },
      ibsMunicipal: {
        aliquotaNominal: yearRule.aliquotaIbsMunicipalReferencia,
        reducaoAplicada:
          yearRule.aliquotaIbsMunicipalReferencia > 0
            ? roundRate(1 - aliqEfetivaIbsMunTotal / yearRule.aliquotaIbsMunicipalReferencia)
            : 0,
        aliquota: aliqEfetivaIbsMunTotal,
        valor: somaIbsMun,
      },
      impostoSeletivo: {
        aliquotaNominal: aliqEfetivaIsTotal,
        reducaoAplicada: 0,
        aliquota: aliqEfetivaIsTotal,
        valor: somaIs,
      },
      totalTributos,
      valorTotalComTributos,
      cargaEfetivaPercentual,
    },
    itens: itensResultado,
    memoriaCalculo,
  };
}

export function searchClassTrib(query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return CLASS_TRIB_CATALOG;
  return CLASS_TRIB_CATALOG.filter(
    (c) =>
      c.codigo.toLowerCase().includes(normalized) ||
      c.descricao.toLowerCase().includes(normalized) ||
      c.ncmNbsExemplo.toLowerCase().includes(normalized) ||
      c.categoria.toLowerCase().includes(normalized)
  );
}
