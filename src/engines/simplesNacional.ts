import { buscarClassificacao, ErroValidacaoCalculo } from './classificacao';
import { INICIO_COBRANCA } from './cobranca2027';
import { Decimal, arredondarAliquota, arredondarValor, somar } from './decimal';
import { FONTE_TABELAS_LC123, SIMPLES_ANEXOS, encontrarFaixa, reparticaoAplicavel } from './lc123';
import { calcularRegimeRegular } from './regimeRegular';
import {
  AVISO_NAO_OFICIAL,
  DATA_CONFERENCIA_REFERENCIAS,
  POLITICA_ARREDONDAMENTO,
  referencia,
} from './referencias';
import { TRANSITION_SCHEDULE } from './transicao';
import {
  simplesNacionalRequestSchema,
  type AvisoCalculo,
  type CompetencyYear,
  type MemoriaCalculoPasso,
  type OrigemAliquotas,
  type SimplesComparativoModalidade,
  type SimplesNacionalRequest,
  type SimplesNacionalResponse,
} from './types';

/**
 * Simples Nacional: comparação entre recolher CBS/IBS dentro do DAS e
 * optar pelo regime regular de CBS/IBS ("por fora").
 *
 * Dentro do DAS, o motor oficial (ReceitaFederal/calculadora-rtc-simples-nacional,
 * tag 1.0.2) calcula valor = arred2(base × pCBSSN ÷ 100) e
 * arred2(base × pIBSSN ÷ 100), com as alíquotas efetivas publicadas pelo
 * PGDAS-D, e não aplica reduções de cClassTrib. Quando o usuário informa
 * pCBSSN e pIBSSN, este app usa exatamente essa fórmula.
 *
 * Sem essas alíquotas, o app faz uma ESTIMATIVA, sempre sinalizada:
 * - parte da CBS no DAS = alíquota efetiva do DAS × participação de PIS+Cofins
 *   na faixa (a CBS substitui PIS/Cofins a partir de 2027);
 * - parte do IBS no DAS = alíquota efetiva do DAS × participação de ICMS/ISS ×
 *   percentual de redução de ICMS/ISS do ano (0% até 2028; 10%, 20%, 30%, 40%
 *   de 2029 a 2032; 100% em 2033);
 * - o restante de ICMS/ISS (e PIS/Cofins em 2026) continua no DAS.
 * Essa metodologia é do app e não tem fonte oficial.
 */

const FONTE_METODOLOGIA =
  'Estimativa do app: alíquota efetiva do DAS × participação de PIS+Cofins (CBS) e de ICMS/ISS (IBS) na faixa, com o cronograma de redução de ICMS/ISS do ADCT (arts. 125 a 133). Sem fonte oficial.';

function fmt(valor: Decimal | number, casas = 2): string {
  return Decimal.of(valor).toFixed(casas).replace('.', ',');
}

function fmtPct(valor: Decimal | number): string {
  return `${Decimal.of(valor).toString().replace('.', ',')}%`;
}

function parteDoValor(valor: Decimal, aliquotaDasPct: Decimal, participacaoPct: Decimal): Decimal {
  return arredondarValor(valor.times(aliquotaDasPct).times(participacaoPct).movePointLeft(4));
}

export function calcularSimplesNacional(input: SimplesNacionalRequest): SimplesNacionalResponse {
  const parsed = simplesNacionalRequestSchema.parse(input);
  const ano = parsed.anoCompetencia as CompetencyYear;
  const anexoInfo = SIMPLES_ANEXOS[parsed.anexo];
  const faixa = encontrarFaixa(parsed.anexo, parsed.rbt12);
  const transicao = TRANSITION_SCHEDULE[ano];
  const avisos: AvisoCalculo[] = [];
  const memoriaCalculo: MemoriaCalculoPasso[] = [];

  const classificacao = buscarClassificacao(parsed.cClassTrib);
  if (!classificacao) {
    throw new ErroValidacaoCalculo(
      'CCLASSTRIB_DESCONHECIDO',
      `cClassTrib ${parsed.cClassTrib} não existe na tabela oficial.`,
      'cClassTrib'
    );
  }

  const valor = arredondarValor(parsed.valorOperacao);
  const rbt12 = Decimal.of(parsed.rbt12);

  // Alíquota efetiva do DAS: (RBT12 × nominal − parcela a deduzir) ÷ RBT12
  const aliquotaEfetivaDas = arredondarAliquota(
    rbt12
      .times(faixa.aliquotaNominalPct)
      .movePointLeft(2)
      .minus(faixa.parcelaDeduzir)
      .times(100)
      .dividedBy(rbt12)
      .max(0)
  );

  const aplicavel = reparticaoAplicavel(parsed.anexo, faixa, aliquotaEfetivaDas);
  const r = aplicavel.reparticao;
  const participacaoPisCofins = r.pis.plus(r.cofins);
  const participacaoLocal = r.icmsIss;
  const participacaoDemais = Decimal.HUNDRED.minus(participacaoPisCofins).minus(participacaoLocal);
  const fracaoIbs = Decimal.of(transicao.reducaoIcmsIssPercentual).movePointLeft(2);
  const participacaoCbs = ano >= 2027 ? participacaoPisCofins : Decimal.ZERO;
  const participacaoIbs = participacaoLocal.times(fracaoIbs);
  const participacaoAntigos = (ano >= 2027 ? Decimal.ZERO : participacaoPisCofins).plus(
    participacaoLocal.minus(participacaoIbs)
  );

  const valorDemais = parteDoValor(valor, aliquotaEfetivaDas, participacaoDemais);
  const valorAntigos = parteDoValor(valor, aliquotaEfetivaDas, participacaoAntigos);

  memoriaCalculo.push({
    tributo: 'Alíquota efetiva do DAS',
    baseCalculo: parsed.rbt12,
    aliquotaEfetivaPct: aliquotaEfetivaDas.toNumber(),
    valor: arredondarValor(valor.times(aliquotaEfetivaDas).movePointLeft(2)).toNumber(),
    formula: `(RBT12 R$ ${fmt(rbt12)} × ${fmtPct(faixa.aliquotaNominalPct)} − R$ ${fmt(faixa.parcelaDeduzir)}) ÷ RBT12 = ${fmtPct(aliquotaEfetivaDas)} (${anexoInfo.titulo}, faixa ${faixa.faixa})`,
    fundamentacaoLegal: FONTE_TABELAS_LC123,
  });
  if (aplicavel.tetoIssAplicado && aplicavel.descricaoTeto) {
    avisos.push({ tipo: 'limitacao', mensagem: aplicavel.descricaoTeto });
    memoriaCalculo.push({
      tributo: 'Repartição com teto do ISS',
      baseCalculo: parsed.rbt12,
      aliquotaEfetivaPct: aliquotaEfetivaDas.toNumber(),
      valor: 0,
      formula: `${aplicavel.descricaoTeto} Participação no DAS: ISS ${fmtPct(arredondarAliquota(participacaoLocal))}, PIS+Cofins ${fmtPct(arredondarAliquota(participacaoPisCofins))}.`,
      fundamentacaoLegal: FONTE_TABELAS_LC123,
    });
  }

  // --- 1) Dentro do DAS ---
  let valorCbsDas: Decimal;
  let valorIbsDas: Decimal;
  let origemDas: OrigemAliquotas;
  const informadas = parsed.aliquotasSimplesInformadas;
  if (informadas) {
    origemDas = 'informada';
    const pCbs = arredondarAliquota(informadas.cbs);
    const pIbs = arredondarAliquota(informadas.ibs);
    valorCbsDas = arredondarValor(valor.times(pCbs).movePointLeft(2));
    valorIbsDas = arredondarValor(valor.times(pIbs).movePointLeft(2));
    avisos.push({
      tipo: 'informada',
      mensagem: `Dentro do DAS: alíquotas pCBSSN ${fmtPct(pCbs)} e pIBSSN ${fmtPct(pIbs)} informadas pelo usuário; fórmula do motor oficial do Simples Nacional (valor = base × alíquota ÷ 100).`,
    });
    memoriaCalculo.push(
      {
        tributo: 'CBS (DAS)',
        baseCalculo: valor.toNumber(),
        aliquotaEfetivaPct: pCbs.toNumber(),
        valor: valorCbsDas.toNumber(),
        formula: `R$ ${fmt(valor)} × pCBSSN ${fmtPct(pCbs)} (informada)`,
        fundamentacaoLegal: 'Motor oficial do Simples Nacional (tag 1.0.2)',
      },
      {
        tributo: 'IBS (DAS)',
        baseCalculo: valor.toNumber(),
        aliquotaEfetivaPct: pIbs.toNumber(),
        valor: valorIbsDas.toNumber(),
        formula: `R$ ${fmt(valor)} × pIBSSN ${fmtPct(pIbs)} (informada)`,
        fundamentacaoLegal: 'Motor oficial do Simples Nacional (tag 1.0.2)',
      }
    );
  } else {
    origemDas = 'estimativa';
    valorCbsDas = parteDoValor(valor, aliquotaEfetivaDas, participacaoCbs);
    valorIbsDas = parteDoValor(valor, aliquotaEfetivaDas, participacaoIbs);
    avisos.push({
      tipo: 'estimativa',
      mensagem: `Dentro do DAS, CBS e IBS são ESTIMATIVAS. ${FONTE_METODOLOGIA} Para usar a fórmula oficial, informe pCBSSN e pIBSSN do PGDAS-D.`,
    });
    memoriaCalculo.push(
      {
        tributo: 'CBS (DAS)',
        baseCalculo: valor.toNumber(),
        aliquotaEfetivaPct: arredondarAliquota(aliquotaEfetivaDas.times(participacaoCbs).movePointLeft(2)).toNumber(),
        valor: valorCbsDas.toNumber(),
        formula:
          ano >= 2027
            ? `R$ ${fmt(valor)} × ${fmtPct(aliquotaEfetivaDas)} × participação PIS+Cofins ${fmtPct(arredondarAliquota(participacaoPisCofins))} (ESTIMATIVA)`
            : `Em 2026, PIS/Cofins continuam no DAS; o app não estima CBS dentro do DAS neste ano.`,
        fundamentacaoLegal: FONTE_METODOLOGIA,
      },
      {
        tributo: 'IBS (DAS)',
        baseCalculo: valor.toNumber(),
        aliquotaEfetivaPct: arredondarAliquota(aliquotaEfetivaDas.times(participacaoIbs).movePointLeft(2)).toNumber(),
        valor: valorIbsDas.toNumber(),
        formula: `R$ ${fmt(valor)} × ${fmtPct(aliquotaEfetivaDas)} × participação ${anexoInfo.tributoLocal} ${fmtPct(arredondarAliquota(participacaoLocal))} × ${fmtPct(transicao.reducaoIcmsIssPercentual)} migrado para o IBS em ${ano} (ESTIMATIVA)`,
        fundamentacaoLegal: FONTE_METODOLOGIA,
      }
    );
  }
  avisos.push({
    tipo: 'limitacao',
    mensagem: `Tabelas da LC 123/2006 usadas para a alíquota efetiva e a repartição: ${FONTE_TABELAS_LC123}.`,
  });
  avisos.push({
    tipo: 'limitacao',
    mensagem:
      'Dentro do DAS não se aplicam reduções de cClassTrib (como no motor oficial do Simples). O cClassTrib só é usado na opção "por fora".',
  });

  const totalDas = somar([valorDemais, valorAntigos, valorCbsDas, valorIbsDas]);
  const modalidadeDas: SimplesComparativoModalidade = {
    modalidade: 'das',
    titulo: 'CBS/IBS dentro do DAS',
    valorDasDemaisTributos: valorDemais.toNumber(),
    valorTributosAntigos: valorAntigos.toNumber(),
    valorCbs: valorCbsDas.toNumber(),
    valorIbs: valorIbsDas.toNumber(),
    totalRecolher: totalDas.toNumber(),
    aliquotaEfetivaTotalPct: totalDas.times(100).dividedBy(valor).round(2).toNumber(),
    creditoTransferivelAdquirente: valorCbsDas.plus(valorIbsDas).toNumber(),
    aproveitaCreditoInsumos: false,
    origemCbsIbs: origemDas,
  };

  // --- 2) Por fora: CBS/IBS pelas regras do Regime Regular ---
  const regular = calcularRegimeRegular({
    anoCompetencia: ano,
    // O formulário do Simples não tem data: em 2027 vale a regra já com cobrança.
    dataFatoGerador: ano === 2027 ? INICIO_COBRANCA : `${ano}-01-01`,
    tipoOperacao: 'venda',
    ufOrigem: parsed.ufDestino,
    ufDestino: parsed.ufDestino,
    municipioDestino: parsed.ufDestino,
    aliquotasNominais: parsed.aliquotasNominais,
    itens: [
      {
        id: 'simples',
        descricao: 'Operação do Simples Nacional',
        ncmNbs: '0000',
        cst: classificacao.cst,
        cClassTrib: classificacao.codigo,
        quantidade: 1,
        valorUnitario: valor.toNumber(),
        desconto: 0,
      },
    ],
  });
  const valorCbsFora = Decimal.of(regular.resumo.cbs);
  const valorIbsFora = Decimal.of(regular.resumo.ibs);
  for (const aviso of regular.meta.avisos) {
    avisos.push({ ...aviso, mensagem: `Opção "por fora": ${aviso.mensagem}` });
  }
  if (ano === 2027) {
    avisos.push({
      tipo: 'limitacao',
      mensagem: 'Este resultado vale para vendas a partir de 01/03/2027. Em janeiro e fevereiro, PIS e Cofins continuam no DAS no lugar da CBS, e quem recolhe tudo no DAS não precisa destacar CBS e IBS na nota.',
    });
  }
  if (ano === 2026) {
    avisos.push({
      tipo: 'limitacao',
      mensagem:
        'Em 2026 a opção "por fora" é só ilustrativa: o app aplica as alíquotas de teste do Regime Regular sem compensação com PIS/Cofins.',
    });
  }
  for (const passo of regular.memoriaCalculo) {
    memoriaCalculo.push({ ...passo, itemDescricao: undefined, tributo: `${passo.tributo} (por fora)` });
  }

  const totalFora = somar([valorDemais, valorAntigos, valorCbsFora, valorIbsFora]);
  const modalidadePorFora: SimplesComparativoModalidade = {
    modalidade: 'por_fora',
    titulo: 'CBS/IBS por fora (regime regular)',
    valorDasDemaisTributos: valorDemais.toNumber(),
    valorTributosAntigos: valorAntigos.toNumber(),
    valorCbs: valorCbsFora.toNumber(),
    valorIbs: valorIbsFora.toNumber(),
    totalRecolher: totalFora.toNumber(),
    aliquotaEfetivaTotalPct: totalFora.times(100).dividedBy(valor).round(2).toNumber(),
    creditoTransferivelAdquirente: valorCbsFora.plus(valorIbsFora).toNumber(),
    aproveitaCreditoInsumos: true,
    origemCbsIbs: regular.meta.origemAliquotas,
  };

  const selecionado = parsed.modalidade === 'das' ? modalidadeDas : modalidadePorFora;
  const ref = referencia('simples-nacional');

  return {
    meta: {
      motor: 'Reimplementação em TypeScript (Simples Nacional) — estimativa, salvo alíquotas informadas',
      aviso: AVISO_NAO_OFICIAL,
      referencia: {
        repositorio: ref.repositorio,
        tag: ref.tag,
        commit: ref.commit,
        conferidoEm: DATA_CONFERENCIA_REFERENCIAS,
      },
      timestamp: new Date().toISOString(),
      politicaArredondamento: POLITICA_ARREDONDAMENTO,
      anoCompetencia: ano,
      avisos,
    },
    enquadramento: {
      anexo: parsed.anexo,
      descricaoAnexo: anexoInfo.titulo,
      faixa: faixa.faixa,
      limiteInferior: faixa.limiteInferior,
      limiteSuperior: faixa.limiteSuperior,
      aliquotaNominalPct: faixa.aliquotaNominalPct,
      parcelaDeduzir: faixa.parcelaDeduzir,
      aliquotaEfetivaDasPct: aliquotaEfetivaDas.toNumber(),
      participacaoPisCofinsPct: arredondarAliquota(participacaoPisCofins).toNumber(),
      participacaoIcmsIssPct: arredondarAliquota(participacaoLocal).toNumber(),
      fonteTabela: FONTE_TABELAS_LC123,
    },
    selecionado,
    comparativo: {
      das: modalidadeDas,
      porFora: modalidadePorFora,
      diferencaCreditoB2B: Decimal.of(modalidadePorFora.creditoTransferivelAdquirente)
        .minus(modalidadeDas.creditoTransferivelAdquirente)
        .toNumber(),
      diferencaCargaPropria: totalFora.minus(totalDas).toNumber(),
    },
    memoriaCalculo,
  };
}
