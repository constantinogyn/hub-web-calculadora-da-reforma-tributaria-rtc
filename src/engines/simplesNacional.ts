import { SIMPLES_ANEXOS, TRANSITION_SCHEDULE, findClassTrib } from './catalog';
import { roundHalfEven, roundRate } from './regimeRegular';
import {
  simplesNacionalRequestSchema,
  type CompetencyYear,
  type MemoriaCalculoPasso,
  type SimplesComparativoModalidade,
  type SimplesNacionalRequest,
  type SimplesNacionalResponse,
} from './types';

export function calcularSimplesNacional(input: SimplesNacionalRequest): SimplesNacionalResponse {
  const parsed = simplesNacionalRequestSchema.parse(input);
  const anexoInfo = SIMPLES_ANEXOS[parsed.anexo];
  const yearRule = TRANSITION_SCHEDULE[parsed.anoCompetencia as CompetencyYear];
  const classTrib = findClassTrib(parsed.cClassTrib);

  const faixa =
    anexoInfo.faixas.find(
      (f) => parsed.rbt12 >= f.limiteInferior && parsed.rbt12 <= f.limiteSuperior
    ) ?? anexoInfo.faixas[anexoInfo.faixas.length - 1];

  const aliquotaEfetivaDas = roundRate(
    Math.max(0, (parsed.rbt12 * faixa.aliquotaNominal - faixa.parcelaDeduzir) / parsed.rbt12)
  );

  // Fração do DAS correspondente aos demais tributos (IRPJ, CSLL, CPP) que permanecem no DAS
  const fracaoOutrosTributos = roundRate(
    Math.max(0, 1 - faixa.reparticaoCbs - faixa.reparticaoIbs)
  );
  const valorDasOutrosTributos = roundHalfEven(
    parsed.valorOperacao * aliquotaEfetivaDas * fracaoOutrosTributos
  );

  // 1) Modalidade "Por dentro do DAS" (Art. 41, caput, LC 214/2025)
  // Em 2026 (ano-teste), o Simples Nacional é dispensado do recolhimento adicional;
  // a partir de 2027, a parcela de CBS/IBS é apurada dentro da alíquota efetiva do DAS
  // (proporcional à transição do IBS até 2033).
  const fatorTransicaoCbs = parsed.anoCompetencia === 2026 ? 0.1 : 1;
  const fatorTransicaoIbs =
    parsed.anoCompetencia <= 2028
      ? 0.05
      : Math.min(1, (parsed.anoCompetencia - 2028) * 0.15 + 0.1);
  const fatorIbsPleno = parsed.anoCompetencia === 2033 ? 1 : fatorTransicaoIbs;

  const aliqCbsNoDas = roundRate(
    aliquotaEfetivaDas * faixa.reparticaoCbs * (1 - classTrib.reducaoCbs) * fatorTransicaoCbs
  );
  const aliqIbsNoDas = roundRate(
    aliquotaEfetivaDas * faixa.reparticaoIbs * (1 - classTrib.reducaoIbs) * fatorIbsPleno
  );

  const valorCbsDas = roundHalfEven(parsed.valorOperacao * aliqCbsNoDas);
  const valorIbsDas = roundHalfEven(parsed.valorOperacao * aliqIbsNoDas);
  const totalRecolherDas = roundHalfEven(valorDasOutrosTributos + valorCbsDas + valorIbsDas);
  const creditoAdquirenteDas = roundHalfEven(valorCbsDas + valorIbsDas);

  const modalidadeDas: SimplesComparativoModalidade = {
    modalidade: 'das',
    titulo: 'Por dentro do DAS (Regime Unificado)',
    valorDasOutrosTributos,
    valorCbs: valorCbsDas,
    valorIbs: valorIbsDas,
    totalRecolher: totalRecolherDas,
    aliquotaEfetivaTotal: roundHalfEven((totalRecolherDas / parsed.valorOperacao) * 100, 2),
    creditoTransferivelAdquirente: creditoAdquirenteDas,
    aproveitaCreditoInsumos: false,
  };

  // 2) Modalidade "Recolhimento Regular por Fora" (Regime Híbrido — LC 214/2025, Art. 41, § 1º)
  // Recolhe IRPJ/CSLL/CPP no DAS (excluindo CBS/IBS do DAS) e recolhe CBS e IBS pelas regras regulares,
  // transferindo crédito integral ao adquirente B2B e podendo aproveitar créditos sobre insumos.
  const aliqCbsRegular = roundRate(yearRule.aliquotaCbsReferencia * (1 - classTrib.reducaoCbs));
  const aliqIbsRegular = roundRate(
    (yearRule.aliquotaIbsEstadualReferencia + yearRule.aliquotaIbsMunicipalReferencia) *
      (1 - classTrib.reducaoIbs)
  );

  const valorCbsPorFora = roundHalfEven(parsed.valorOperacao * aliqCbsRegular);
  const valorIbsPorFora = roundHalfEven(parsed.valorOperacao * aliqIbsRegular);
  const totalRecolherPorFora = roundHalfEven(
    valorDasOutrosTributos + valorCbsPorFora + valorIbsPorFora
  );
  const creditoAdquirentePorFora = roundHalfEven(valorCbsPorFora + valorIbsPorFora);

  const modalidadePorFora: SimplesComparativoModalidade = {
    modalidade: 'por_fora',
    titulo: 'Recolhimento Regular por Fora (Híbrido)',
    valorDasOutrosTributos,
    valorCbs: valorCbsPorFora,
    valorIbs: valorIbsPorFora,
    totalRecolher: totalRecolherPorFora,
    aliquotaEfetivaTotal: roundHalfEven((totalRecolherPorFora / parsed.valorOperacao) * 100, 2),
    creditoTransferivelAdquirente: creditoAdquirentePorFora,
    aproveitaCreditoInsumos: true,
  };

  const selecionado = parsed.modalidade === 'das' ? modalidadeDas : modalidadePorFora;
  const diferencaCreditoB2B = roundHalfEven(
    modalidadePorFora.creditoTransferivelAdquirente - modalidadeDas.creditoTransferivelAdquirente
  );
  const diferencaCargaPropria = roundHalfEven(
    modalidadePorFora.totalRecolher - modalidadeDas.totalRecolher
  );

  const memoriaCalculo: MemoriaCalculoPasso[] = [
    {
      tributo: 'CBS',
      baseCalculo: parsed.valorOperacao,
      aliquotaEfetiva: parsed.modalidade === 'das' ? aliqCbsNoDas : aliqCbsRegular,
      valor: selecionado.valorCbs,
      formula:
        parsed.modalidade === 'das'
          ? `Alíq. Efetiva DAS (${(aliquotaEfetivaDas * 100).toFixed(2)}%) × Repartição CBS (${(faixa.reparticaoCbs * 100).toFixed(1)}%) × Fator ${parsed.anoCompetencia}`
          : `Base R$ ${parsed.valorOperacao.toFixed(2)} × Alíq. Regular CBS (${(aliqCbsRegular * 100).toFixed(2)}%)`,
      fundamentacaoLegal:
        parsed.modalidade === 'das'
          ? 'LC 123/2006 Art. 18 · LC 214/2025 Art. 41, caput (Recolhimento no DAS)'
          : 'LC 214/2025 Art. 41, § 1º (Opção pelo Regime Regular — Crédito Integral)',
    },
    {
      tributo: 'IBS Estadual',
      baseCalculo: parsed.valorOperacao,
      aliquotaEfetiva: parsed.modalidade === 'das' ? aliqIbsNoDas : aliqIbsRegular,
      valor: selecionado.valorIbs,
      formula:
        parsed.modalidade === 'das'
          ? `Alíq. Efetiva DAS (${(aliquotaEfetivaDas * 100).toFixed(2)}%) × Repartição IBS (${(faixa.reparticaoIbs * 100).toFixed(1)}%) × Fator ${parsed.anoCompetencia}`
          : `Base R$ ${parsed.valorOperacao.toFixed(2)} × Alíq. Regular IBS UF+Mun (${(aliqIbsRegular * 100).toFixed(2)}%) [${parsed.ufDestino}]`,
      fundamentacaoLegal:
        parsed.modalidade === 'das'
          ? 'LC 214/2025 Art. 41, § 3º (Transferência de crédito limitada ao efetivamente recolhido no DAS)'
          : 'LC 214/2025 Art. 41, § 2º (Apropriação e transferência plena de créditos de IBS)',
    },
  ];

  return {
    meta: {
      engine: 'calculadora-rtc-simples-nacional',
      commitSha: '8a4c21e',
      versao: 'v1.2.0-rtc2026',
      timestamp: new Date().toISOString(),
      politicaArredondamento: 'ABNT NBR 5891 (Half-Even · 2 casas decimais)',
    },
    enquadramento: {
      anexo: parsed.anexo,
      descricaoAnexo: anexoInfo.titulo,
      faixa: faixa.faixa,
      limiteInferior: faixa.limiteInferior,
      limiteSuperior: faixa.limiteSuperior,
      aliquotaNominalDas: faixa.aliquotaNominal,
      parcelaDeduzir: faixa.parcelaDeduzir,
      aliquotaEfetivaDas,
      percentualReparticaoCbs: faixa.reparticaoCbs,
      percentualReparticaoIbs: faixa.reparticaoIbs,
    },
    selecionado,
    comparativo: {
      das: modalidadeDas,
      porFora: modalidadePorFora,
      diferencaCreditoB2B,
      diferencaCargaPropria,
    },
    memoriaCalculo,
  };
}
