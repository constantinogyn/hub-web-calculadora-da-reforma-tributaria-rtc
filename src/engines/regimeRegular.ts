import {
  ErroValidacaoCalculo,
  FONTE_CATALOGO,
  fundamentacaoTexto,
  percentualVigente,
  validarClassificacao,
  type ClassificacaoOficial,
  type TratamentoOficial,
  type TributoCbsIbs,
} from './classificacao';
import { avisoCobranca, soDestaque } from './cobranca2027';
import { Decimal, arredondarAliquota, arredondarValor, somar } from './decimal';
import {
  AVISO_NAO_OFICIAL,
  DATA_CONFERENCIA_REFERENCIAS,
  POLITICA_ARREDONDAMENTO,
  referencia,
} from './referencias';
import { resolverAliquotasNominais, type AliquotasNominais, type OrigemAliquotas } from './transicao';
import {
  regimeRegularRequestSchema,
  type AvisoCalculo,
  type MemoriaCalculoPasso,
  type RegimeRegularItemResultado,
  type RegimeRegularRequest,
  type RegimeRegularResponse,
  type TributoValor,
} from './types';

export { searchClassTrib } from './classificacao';

/**
 * Motor do Regime Regular (CBS, IBS e IS) — reimplementação independente.
 *
 * Segue as regras do motor oficial ReceitaFederal/calculadora-rtc-regime-regular
 * (tag 1.7.3) para os casos suportados:
 * - alíquota nominal publicada com 4 casas; alíquota efetiva =
 *   arred4(nominal × (1 − redução)); valor = arred2(base × efetiva ÷ 100);
 * - diferimento: vDif = arred2(base × efetiva ÷ 100 × pDif ÷ 100);
 *   devido = calculado − vDif;
 * - a base de CBS/IBS inclui o IS calculado;
 * - CSTs sem grupo IBS/CBS no documento (ex.: 410, 400) não geram valores;
 * - totais = soma dos valores publicados por item.
 *
 * Diferenças conhecidas em relação ao motor oficial estão registradas nos
 * avisos do resultado e no README.
 */

const TRIBUTOS: Array<{ chave: 'cbs' | 'ibsEstadual' | 'ibsMunicipal'; tributo: TributoCbsIbs; nome: string }> = [
  { chave: 'cbs', tributo: 'CBS', nome: 'CBS' },
  { chave: 'ibsEstadual', tributo: 'IBSUF', nome: 'IBS Estadual' },
  { chave: 'ibsMunicipal', tributo: 'IBSMun', nome: 'IBS Municipal' },
];

const ZERO_TRIBUTO: TributoValor = {
  aliquotaPct: 0,
  reducaoPct: 0,
  aliquotaEfetivaPct: 0,
  valorCalculado: 0,
  valorDiferido: 0,
  valor: 0,
};

interface AliquotaItem {
  nominal: Decimal;
  origem: OrigemAliquotas | 'fixa-oficial' | 'zero';
}

function fmt(valor: Decimal | number, casas = 2): string {
  return Decimal.of(valor).toFixed(casas).replace('.', ',');
}

function fmtPct(valor: Decimal | number): string {
  return `${Decimal.of(valor).toString().replace('.', ',')}%`;
}

function aliquotaDoItem(
  classificacao: ClassificacaoOficial,
  tratamento: TratamentoOficial,
  tributo: TributoCbsIbs,
  chave: keyof AliquotasNominais,
  nominais: AliquotasNominais,
  origemOperacao: OrigemAliquotas,
  data: string
): AliquotaItem {
  // Alíquota informada pelo usuário (só a partir de 2027) prevalece sobre
  // qualquer tipo de alíquota, inclusive "Sem alíquota" e expressão "0",
  // como no motor oficial (CalculoCbsIbsService: "A alíquota nominal
  // informada prevalece sobre uma expressão fixa persistida, como \"0\"").
  if (origemOperacao === 'informada') {
    return { nominal: Decimal.of(nominais[chave]), origem: 'informada' };
  }
  // Sem alíquota informada: expressão oficial "0" ou tipo "Sem alíquota" dão zero.
  if (tratamento.aliquotaZero || classificacao.tipoAliquota === 'Sem alíquota') {
    return { nominal: Decimal.ZERO, origem: 'zero' };
  }
  const tipo = classificacao.codigo === '510001' ? 'Padrão' : classificacao.tipoAliquota;
  if (tipo === 'Fixa' || tipo === 'Uniforme setorial') {
    const fixa = percentualVigente(classificacao.aliquotasFixas, tributo, data);
    if (fixa !== null) {
      return { nominal: Decimal.of(fixa), origem: 'fixa-oficial' };
    }
    throw new ErroValidacaoCalculo(
      'ALIQUOTA_NAO_PUBLICADA',
      `O cClassTrib ${classificacao.codigo} usa alíquota "${classificacao.tipoAliquota}", sem valor oficial publicado para ${data}. Informe as alíquotas nominais para simular.`,
      'aliquotasNominais'
    );
  }
  return { nominal: Decimal.of(nominais[chave]), origem: origemOperacao };
}

function calcularTributo(
  base: Decimal,
  aliquota: Decimal,
  reducaoPct: Decimal,
  diferimentoPct: number | null
): { valor: TributoValor; efetiva: Decimal } {
  const aliquotaPublicada = arredondarAliquota(aliquota);
  const efetiva = arredondarAliquota(
    aliquotaPublicada.times(Decimal.ONE.minus(reducaoPct.movePointLeft(2)))
  );
  const exato = base.times(efetiva).movePointLeft(2);
  const calculado = arredondarValor(exato);
  let diferido = Decimal.ZERO;
  let devido = calculado;
  if (diferimentoPct !== null) {
    const pDif = arredondarAliquota(diferimentoPct);
    diferido = arredondarValor(exato.times(pDif).movePointLeft(2));
    devido = calculado.minus(diferido).max(0);
  }
  return {
    efetiva,
    valor: {
      aliquotaPct: aliquotaPublicada.toNumber(),
      reducaoPct: reducaoPct.toNumber(),
      aliquotaEfetivaPct: efetiva.toNumber(),
      valorCalculado: calculado.toNumber(),
      valorDiferido: diferido.toNumber(),
      valor: devido.toNumber(),
    },
  };
}

export function calcularRegimeRegular(input: RegimeRegularRequest): RegimeRegularResponse {
  const parsed = regimeRegularRequestSchema.parse(input);
  const ano = parsed.anoCompetencia;
  const data = parsed.dataFatoGerador.slice(0, 10);

  if (Number(data.slice(0, 4)) !== ano) {
    throw new ErroValidacaoCalculo(
      'DATA_FORA_DA_COMPETENCIA',
      `A data do fato gerador (${data}) não pertence ao ano de competência ${ano}.`,
      'dataFatoGerador'
    );
  }

  const resolvidas = resolverAliquotasNominais(ano, parsed.aliquotasNominais ?? null);
  const nominais = resolvidas.aliquotas;
  const avisos: AvisoCalculo[] = [];
  if (resolvidas.origem === 'estimativa') {
    avisos.push({
      tipo: 'estimativa',
      mensagem: `Alíquotas de CBS/IBS de ${ano} são ESTIMATIVAS do app (CBS ${fmtPct(nominais.cbs)}, IBS estadual ${fmtPct(nominais.ibsEstadual)}, IBS municipal ${fmtPct(nominais.ibsMunicipal)}). ${resolvidas.fonte}`,
    });
  } else if (resolvidas.origem === 'informada') {
    avisos.push({
      tipo: 'informada',
      mensagem: `Cálculo simulado com alíquotas informadas pelo usuário (CBS ${fmtPct(nominais.cbs)}, IBS estadual ${fmtPct(nominais.ibsEstadual)}, IBS municipal ${fmtPct(nominais.ibsMunicipal)}). Não há alíquota oficial publicada para ${ano}.`,
    });
  }

  const cobranca = avisoCobranca(data);
  if (cobranca) avisos.push({ tipo: soDestaque(data) ? 'estimativa' : 'limitacao', mensagem: cobranca });

  const itens: RegimeRegularItemResultado[] = [];
  const memoriaCalculo: MemoriaCalculoPasso[] = [];
  const brutos: Decimal[] = [];
  const descontos: Decimal[] = [];
  const valoresItens: Decimal[] = [];

  parsed.itens.forEach((item, indice) => {
    const campoItem = `itens.${indice}`;
    let validada;
    try {
      validada = validarClassificacao(item.cClassTrib, item.cst, data, `${campoItem}.cClassTrib`);
    } catch (erro) {
      if (erro instanceof ErroValidacaoCalculo) {
        throw new ErroValidacaoCalculo(erro.codigo, `Item ${indice + 1} ("${item.descricao}"): ${erro.message}`, erro.campo === 'cst' ? `${campoItem}.cst` : erro.campo);
      }
      throw erro;
    }
    const { classificacao, tratamento } = validada;

    const bruto = arredondarValor(Decimal.of(item.quantidade).times(item.valorUnitario));
    const desconto = arredondarValor(Decimal.of(item.desconto ?? 0).min(bruto));
    const valorItem = bruto.minus(desconto);
    brutos.push(bruto);
    descontos.push(desconto);
    valoresItens.push(valorItem);

    // Imposto Seletivo: só com alíquota informada pelo usuário, a partir de 2027.
    let impostoSeletivo: TributoValor = ZERO_TRIBUTO;
    let valorIs = Decimal.ZERO;
    if (item.aliquotaImpostoSeletivo !== undefined && item.aliquotaImpostoSeletivo > 0) {
      if (ano < 2027) {
        throw new ErroValidacaoCalculo(
          'IS_ANTES_DE_2027',
          `Item ${indice + 1} ("${item.descricao}"): o Imposto Seletivo só existe a partir de 2027.`,
          `${campoItem}.aliquotaImpostoSeletivo`
        );
      }
      if (soDestaque(data)) {
        throw new ErroValidacaoCalculo(
          'IS_ANTES_DA_COBRANCA',
          `Item ${indice + 1} ("${item.descricao}"): o Imposto Seletivo só é cobrado a partir de 01/03/2027. Mude a data ou deixe a alíquota de IS vazia.`,
          `${campoItem}.aliquotaImpostoSeletivo`
        );
      }
      const r = calcularTributo(valorItem, Decimal.of(item.aliquotaImpostoSeletivo), Decimal.ZERO, null);
      impostoSeletivo = r.valor;
      valorIs = Decimal.of(r.valor.valor);
      avisos.push({
        tipo: 'informada',
        mensagem: `Item ${indice + 1}: alíquota de Imposto Seletivo (${fmtPct(r.valor.aliquotaPct)}) informada pelo usuário. A base oficial não publica alíquotas de IS.`,
      });
      memoriaCalculo.push({
        itemDescricao: item.descricao,
        tributo: 'Imposto Seletivo',
        baseCalculo: valorItem.toNumber(),
        aliquotaEfetivaPct: r.valor.aliquotaEfetivaPct,
        valor: r.valor.valor,
        formula: `R$ ${fmt(valorItem)} × ${fmtPct(r.valor.aliquotaPct)} (alíquota informada; o IS integra a base de CBS/IBS)`,
        fundamentacaoLegal: 'LC 214/2025, art. 12, § 1º (IS na base de CBS/IBS)',
      });
    }

    // Base de CBS/IBS: valor do item + IS calculado, com a regra de base do tratamento.
    let base = valorItem.plus(valorIs);
    if (tratamento.base === 'metade') base = base.times('0.5');
    if (tratamento.base === 'zero') base = Decimal.ZERO;
    base = arredondarValor(base);

    const resultadoItem: RegimeRegularItemResultado = {
      id: item.id,
      descricao: item.descricao,
      ncmNbs: item.ncmNbs,
      cst: classificacao.cst,
      cClassTrib: classificacao.codigo,
      descricaoClassificacao: classificacao.descricao,
      valorItem: valorItem.toNumber(),
      baseCalculo: base.toNumber(),
      possuiGrupoIbsCbs: classificacao.grupoIbsCbs,
      cbs: ZERO_TRIBUTO,
      ibsEstadual: ZERO_TRIBUTO,
      ibsMunicipal: ZERO_TRIBUTO,
      impostoSeletivo,
      totalTributos: 0,
    };

    const fundamentacao = `${fundamentacaoTexto(classificacao)} · cClassTrib ${classificacao.codigo}`;

    if (!classificacao.grupoIbsCbs) {
      memoriaCalculo.push({
        itemDescricao: item.descricao,
        tributo: 'CBS/IBS',
        baseCalculo: 0,
        aliquotaEfetivaPct: 0,
        valor: 0,
        formula: `CST ${classificacao.cst} (${classificacao.cstDescricao}) não gera grupo IBS/CBS no documento: sem valores de CBS/IBS.`,
        fundamentacaoLegal: fundamentacao,
      });
    } else {
      const zeroNaTabela = tratamento.aliquotaZero || classificacao.tipoAliquota === 'Sem alíquota';
      if (zeroNaTabela && resolvidas.origem === 'informada') {
        avisos.push({
          tipo: 'informada',
          mensagem: `Item ${indice + 1}: o cClassTrib ${classificacao.codigo} (${tratamento.descricao}) tem alíquota zero na tabela oficial, mas a alíquota informada prevalece, como no motor oficial. Sem alíquotas informadas, o valor seria zero.`,
        });
      }
      for (const { chave, tributo, nome } of TRIBUTOS) {
        const aliquota = aliquotaDoItem(classificacao, tratamento, tributo, chave, nominais, resolvidas.origem, data);
        const reducao = tratamento.possuiReducao
          ? Decimal.of(percentualVigente(classificacao.reducoes, tributo, data) ?? 0)
          : Decimal.ZERO;
        const r = calcularTributo(base, aliquota.nominal, reducao, tratamento.diferimentoPercentual);
        resultadoItem[chave] = r.valor;

        const partes = [`R$ ${fmt(base)} × ${fmtPct(r.valor.aliquotaPct)}`];
        if (!reducao.isZero()) partes.push(`× (1 − ${fmtPct(reducao)}) = alíquota efetiva ${fmtPct(r.efetiva)}`);
        let formula = partes.join(' ');
        if (aliquota.origem === 'zero') formula += ' (alíquota zero pela tabela oficial)';
        if (aliquota.origem === 'fixa-oficial') formula += ' (alíquota fixa da tabela oficial)';
        if (aliquota.origem === 'estimativa') formula += ' (alíquota ESTIMADA)';
        if (aliquota.origem === 'informada') {
          formula += zeroNaTabela
            ? ' (alíquota informada; prevalece sobre a alíquota zero da tabela oficial)'
            : ' (alíquota informada)';
        }
        if (tratamento.diferimentoPercentual !== null) {
          formula += ` → calculado R$ ${fmt(r.valor.valorCalculado)}, diferido ${fmtPct(tratamento.diferimentoPercentual)} (R$ ${fmt(r.valor.valorDiferido)})`;
        }
        if (tratamento.base === 'metade') formula += ' · base reduzida a 50% pela tabela oficial';
        memoriaCalculo.push({
          itemDescricao: item.descricao,
          tributo: nome,
          baseCalculo: base.toNumber(),
          aliquotaEfetivaPct: r.valor.aliquotaEfetivaPct,
          valor: r.valor.valor,
          formula,
          fundamentacaoLegal: fundamentacao,
        });
      }
    }

    resultadoItem.totalTributos = somar([
      resultadoItem.cbs.valor,
      resultadoItem.ibsEstadual.valor,
      resultadoItem.ibsMunicipal.valor,
      resultadoItem.impostoSeletivo.valor,
    ]).toNumber();
    itens.push(resultadoItem);
  });

  const totalCbs = somar(itens.map((i) => i.cbs.valor));
  const totalIbsUf = somar(itens.map((i) => i.ibsEstadual.valor));
  const totalIbsMun = somar(itens.map((i) => i.ibsMunicipal.valor));
  const totalIs = somar(itens.map((i) => i.impostoSeletivo.valor));
  const totalTributos = somar([totalCbs, totalIbsUf, totalIbsMun, totalIs]);
  const valorOperacao = somar(valoresItens);
  const carga = valorOperacao.isZero()
    ? Decimal.ZERO
    : totalTributos.times(100).dividedBy(valorOperacao).round(2);

  const ref = referencia('regime-regular');
  return {
    meta: {
      motor: 'Reimplementação em TypeScript das regras do Regime Regular',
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
      origemAliquotas: resolvidas.origem,
      fonteAliquotas: resolvidas.origem === 'oficial'
        ? `${resolvidas.fonte}; classificações até ${FONTE_CATALOGO.ultimaMigracao}`
        : resolvidas.fonte,
      aliquotasNominais: nominais,
      avisos,
    },
    resumo: {
      valorBruto: somar(brutos).toNumber(),
      totalDescontos: somar(descontos).toNumber(),
      valorOperacao: valorOperacao.toNumber(),
      cbs: totalCbs.toNumber(),
      ibsEstadual: totalIbsUf.toNumber(),
      ibsMunicipal: totalIbsMun.toNumber(),
      ibs: totalIbsUf.plus(totalIbsMun).toNumber(),
      impostoSeletivo: totalIs.toNumber(),
      totalTributos: totalTributos.toNumber(),
      valorTotalComTributos: valorOperacao.plus(totalTributos).toNumber(),
      cargaEfetivaPercentual: carga.toNumber(),
    },
    itens,
    memoriaCalculo,
  };
}
