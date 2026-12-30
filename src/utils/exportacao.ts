import { AVISO_NAO_OFICIAL, NOME_APP } from '../engines/referencias';
import type {
  AvisoCalculo,
  MemoriaCalculoPasso,
  OrigemAliquotas,
  RegimeRegularResponse,
  SimplesNacionalResponse,
} from '../engines/types';
import { formatCurrency, formatPercentPoints } from './formatters';

/**
 * Exportações (CSV, texto da memória). Todas trazem o aviso de que o app não
 * é oficial, a origem das alíquotas e os avisos de estimativa.
 */

const ORIGEM_TEXTO: Record<OrigemAliquotas, string> = {
  oficial: 'Oficial (base de dados da Receita Federal)',
  fixada: 'FIXADA PELO SENADO (ainda fora da base da Receita Federal)',
  estimativa: 'ESTIMATIVA do app (sem alíquota oficial para o ano)',
  informada: 'Informada pelo usuário (cálculo simulado)',
};

export function textoOrigem(origem: OrigemAliquotas): string {
  return ORIGEM_TEXTO[origem];
}

function csvCampo(valor: string | number): string {
  const texto = typeof valor === 'number' ? valor.toFixed(2) : valor;
  return /[;"\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

function csvLinha(campos: Array<string | number>): string {
  return campos.map(csvCampo).join(';');
}

function cabecalhoCsv(origem: OrigemAliquotas, fonte: string, avisos: AvisoCalculo[]): string[] {
  return [
    csvLinha([NOME_APP, AVISO_NAO_OFICIAL]),
    csvLinha(['Origem das alíquotas', textoOrigem(origem)]),
    csvLinha(['Fonte', fonte]),
    ...avisos.map((a) => csvLinha([`Aviso (${a.tipo})`, a.mensagem])),
    '',
  ];
}

export function csvRegimeRegular(r: RegimeRegularResponse): string {
  const linhas = [
    ...cabecalhoCsv(r.meta.origemAliquotas, r.meta.fonteAliquotas, r.meta.avisos),
    csvLinha([
      'Item',
      'NCM/NBS',
      'CST',
      'cClassTrib',
      'Valor do item (R$)',
      'Base CBS/IBS (R$)',
      'Alíq. CBS (%)',
      'CBS (R$)',
      'Alíq. IBS UF (%)',
      'IBS Estadual (R$)',
      'Alíq. IBS Mun (%)',
      'IBS Municipal (R$)',
      'Imposto Seletivo (R$)',
      'Total Tributos (R$)',
    ]),
    ...r.itens.map((it) =>
      csvLinha([
        it.descricao,
        it.ncmNbs,
        it.cst,
        it.cClassTrib,
        it.valorItem,
        it.baseCalculo,
        it.cbs.aliquotaEfetivaPct.toString(),
        it.cbs.valor,
        it.ibsEstadual.aliquotaEfetivaPct.toString(),
        it.ibsEstadual.valor,
        it.ibsMunicipal.aliquotaEfetivaPct.toString(),
        it.ibsMunicipal.valor,
        it.impostoSeletivo.valor,
        it.totalTributos,
      ])
    ),
    csvLinha(['Total', '', '', '', r.resumo.valorOperacao, '', '', r.resumo.cbs, '', r.resumo.ibsEstadual, '', r.resumo.ibsMunicipal, r.resumo.impostoSeletivo, r.resumo.totalTributos]),
  ];
  // BOM para o Excel no Windows reconhecer acentos.
  return `﻿${linhas.join('\r\n')}`;
}

function linhasMemoria(passos: MemoriaCalculoPasso[]): string[] {
  return passos.map(
    (m) =>
      `[${m.tributo}] ${m.itemDescricao ? `${m.itemDescricao} — ` : ''}${m.formula} = ${formatCurrency(m.valor)} (${m.fundamentacaoLegal})`
  );
}

export function textoMemoriaRegimeRegular(r: RegimeRegularResponse): string {
  const n = r.meta.aliquotasNominais;
  return [
    `MEMÓRIA DE CÁLCULO — REGIME REGULAR (${r.meta.anoCompetencia})`,
    `${NOME_APP}. ${AVISO_NAO_OFICIAL}`,
    `Origem das alíquotas: ${textoOrigem(r.meta.origemAliquotas)}`,
    `Fonte: ${r.meta.fonteAliquotas}`,
    `Alíquotas nominais: CBS ${formatPercentPoints(n.cbs)} · IBS estadual ${formatPercentPoints(n.ibsEstadual)} · IBS municipal ${formatPercentPoints(n.ibsMunicipal)}`,
    `Referência: ${r.meta.referencia.repositorio}, tag ${r.meta.referencia.tag}, commit ${r.meta.referencia.commit}`,
    ...r.meta.avisos.map((a) => `AVISO (${a.tipo}): ${a.mensagem}`),
    '',
    `Valor da operação: ${formatCurrency(r.resumo.valorOperacao)}`,
    `CBS: ${formatCurrency(r.resumo.cbs)}`,
    `IBS estadual: ${formatCurrency(r.resumo.ibsEstadual)}`,
    `IBS municipal: ${formatCurrency(r.resumo.ibsMunicipal)}`,
    `Imposto Seletivo: ${formatCurrency(r.resumo.impostoSeletivo)}`,
    `Total de tributos: ${formatCurrency(r.resumo.totalTributos)} (${formatPercentPoints(r.resumo.cargaEfetivaPercentual)} do valor da operação)`,
    '',
    ...linhasMemoria(r.memoriaCalculo),
  ].join('\n');
}

export function textoMemoriaSimples(r: SimplesNacionalResponse): string {
  const s = r.selecionado;
  return [
    `MEMÓRIA DE CÁLCULO — SIMPLES NACIONAL (${r.meta.anoCompetencia})`,
    `${NOME_APP}. ${AVISO_NAO_OFICIAL}`,
    `${r.enquadramento.descricaoAnexo}, faixa ${r.enquadramento.faixa}: alíquota efetiva do DAS ${formatPercentPoints(r.enquadramento.aliquotaEfetivaDasPct)}`,
    `Tabelas: ${r.enquadramento.fonteTabela}`,
    `Modalidade: ${s.titulo} · origem de CBS/IBS: ${textoOrigem(s.origemCbsIbs)}`,
    ...r.meta.avisos.map((a) => `AVISO (${a.tipo}): ${a.mensagem}`),
    '',
    `CBS: ${formatCurrency(s.valorCbs)} · IBS: ${formatCurrency(s.valorIbs)} · Total a recolher: ${formatCurrency(s.totalRecolher)}`,
    '',
    ...linhasMemoria(r.memoriaCalculo),
  ].join('\n');
}
