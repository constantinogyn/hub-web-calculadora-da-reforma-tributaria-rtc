import { buscarClassificacao, percentualVigente, FONTE_CATALOGO, type TributoCbsIbs } from './classificacao';
import { Decimal, arredondarValor } from './decimal';
import { soDestaque } from './cobranca2027';
import { ALIQUOTAS_ESTIMADAS, aliquotasOficiais } from './transicao';
import type { CompetencyYear } from './types';
import {
  atributo,
  casasDecimais,
  extractAllTags,
  extractAllTagsComAbertura,
  extractTag,
  parseDecimal,
} from './xmlLeitura';

/**
 * Conferência de notas fiscais (NF-e, NFC-e e NFS-e) pelos campos da
 * Reforma Tributária (grupo IBSCBS).
 *
 * Roda inteira no navegador: os arquivos não são enviados ao servidor.
 *
 * O que é conferido, item a item:
 * - cClassTrib na tabela oficial e CST coerente com ele;
 * - percentual de redução (pRedAliq) contra o da tabela oficial;
 * - alíquota efetiva = alíquota × (1 − redução) [× (1 − redutor de compra
 *   governamental), na NFS-e];
 * - valor = base × alíquota efetiva ÷ 100, arredondado a 2 casas
 *   (HALF_EVEN), menos o diferimento (vDif) na NF-e/NFC-e — a mesma conta do
 *   motor oficial (CalculoCbsIbsService, ADR003) e do leiaute da NFS-e;
 * - alíquota nominal contra a de referência do ano: oficial em 2026,
 *   fixada pelo Senado em 2027 e estimativa do app de 2028 a 2033 (nesses
 *   anos, só informativo).
 *
 * O que NÃO é conferido: o XML contra os esquemas (XSD), a assinatura, a
 * situação da nota na SEFAZ/Ambiente Nacional, a base de cálculo (vBC), o
 * valor do diferimento, a devolução de tributos, a monofasia e os créditos
 * presumidos.
 */

export type TributoNota = TributoCbsIbs;

export const NOME_TRIBUTO: Record<TributoNota, string> = {
  CBS: 'CBS',
  IBSUF: 'IBS estadual',
  IBSMun: 'IBS municipal',
};

const TRIBUTOS: TributoNota[] = ['CBS', 'IBSUF', 'IBSMun'];

/** confere: igual; arredondamento: diferença de 1 centavo; diverge: maior que isso. */
export type SituacaoConta = 'confere' | 'arredondamento' | 'diverge' | 'nao_conferido';

export type SituacaoNota = 'confere' | 'atencao' | 'diverge' | 'nao_conferido';

export type TipoNota = 'NF-e' | 'NFC-e' | 'NFS-e' | 'desconhecido';

export type Sentido = 'emitida' | 'recebida' | 'nao_identificado';

export interface Apontamento {
  nivel: 'erro' | 'alerta' | 'info';
  mensagem: string;
}

export interface ConferenciaTributo {
  tributo: TributoNota;
  /** Alíquota nominal, como está na nota (%). */
  aliquota: string | null;
  /** Percentual de redução, como está na nota. */
  reducao: string | null;
  /** Alíquota efetiva, como está na nota (%). */
  aliquotaEfetiva: string | null;
  /** Alíquota efetiva calculada pelo app (%). */
  aliquotaEfetivaCalculada: string | null;
  /** Valor diferido (vDif), como está na nota. */
  diferimento: string | null;
  valorNota: string | null;
  valorCalculado: string | null;
  situacao: SituacaoConta;
  mensagem: string;
}

export interface ConferenciaItem {
  numero: string;
  descricao: string | null;
  cst: string | null;
  cClassTrib: string | null;
  classificacao: string | null;
  base: string | null;
  tributos: ConferenciaTributo[];
  apontamentos: Apontamento[];
}

export interface Participante {
  documento: string | null;
  nome: string | null;
}

export type ValoresTributos = Record<TributoNota, string | null>;

export interface ConferenciaNota {
  arquivo: string;
  tipo: TipoNota;
  lida: boolean;
  chave: string | null;
  numero: string | null;
  /** Data de emissão (AAAA-MM-DD). */
  dataEmissao: string | null;
  /** Mês de competência (AAAA-MM): dCompet na NFS-e, emissão nas demais. */
  competencia: string | null;
  ano: number | null;
  emitente: Participante;
  destinatario: Participante;
  sentido: Sentido;
  itens: ConferenciaItem[];
  /** Totais de CBS/IBS como estão na nota. */
  totais: ValoresTributos;
  apontamentos: Apontamento[];
  situacao: SituacaoNota;
}

export interface OpcoesConferencia {
  /** CPF, CNPJ ou raiz do CNPJ (8 dígitos) de quem está conferindo. */
  meuDocumento?: string;
}

export const LIMITES_CONFERENCIA =
  'Conferência do app, não oficial: confere contas, códigos e alíquotas. Não valida o XML contra os esquemas oficiais (XSD), a assinatura nem a situação da nota na SEFAZ ou no Ambiente Nacional.';

export const FONTE_CONFERENCIA = `Fórmulas do leiaute RTC (NF-e/NFC-e: valor = arred2(vBC × pAliqEfet ÷ 100) − vDif; NFS-e: pAliqEfet = alíquota × (1 − pRedAliq) × (1 − pRedutor)) e tabela oficial de cClassTrib (${FONTE_CATALOGO.repositorio}, tag ${FONTE_CATALOGO.tag}).`;

const UM_CENTAVO = Decimal.of('0.01');

function soDigitos(texto: string | null | undefined): string | null {
  const d = (texto ?? '').replace(/\D/g, '');
  return d ? d : null;
}

function abs(d: Decimal): Decimal {
  return d.isNegative() ? Decimal.ZERO.minus(d) : d;
}

/** Número no padrão brasileiro (vírgula decimal). */
function br(n: Decimal | string | number): string {
  return String(n instanceof Decimal ? n.toString() : n).replace('.', ',');
}

function pct(d: Decimal | null): string {
  return d === null ? '—' : `${br(d)}%`;
}

function brl(d: Decimal | null): string {
  if (d === null) return '—';
  const [inteiro, centavos] = d.toFixed(2).split('.');
  const negativo = inteiro.startsWith('-');
  const digitos = negativo ? inteiro.slice(1) : inteiro;
  return `${negativo ? '-' : ''}R$ ${digitos.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${centavos}`;
}

function texto(d: Decimal | null, casas?: number): string | null {
  if (d === null) return null;
  return casas === undefined ? d.toString() : d.toFixed(casas);
}

/** Compara a alíquota calculada com a da nota, nas casas que a nota usou. */
function mesmaAliquota(calculada: Decimal, naNota: Decimal, rawNaNota: string | undefined): boolean {
  const casas = Math.min(Math.max(casasDecimais(rawNaNota), 2), 4);
  return calculada.round(casas).compare(naNota.round(casas)) === 0;
}

function situacaoValor(valorNota: Decimal, calculado: Decimal): SituacaoConta {
  const diferenca = abs(valorNota.minus(calculado));
  if (diferenca.isZero()) return 'confere';
  if (diferenca.compare(UM_CENTAVO) <= 0) return 'arredondamento';
  return 'diverge';
}

function mensagemValor(situacao: SituacaoConta, nome: string, valorNota: Decimal, calculado: Decimal): string {
  if (situacao === 'confere') return `${nome}: valor confere (${brl(valorNota)}).`;
  if (situacao === 'arredondamento')
    return `${nome}: diferença de 1 centavo (nota ${brl(valorNota)}, conta ${brl(calculado)}). Pode ser outro critério de arredondamento; o oficial é HALF_EVEN.`;
  return `${nome}: valor diverge (nota ${brl(valorNota)}, conta ${brl(calculado)}).`;
}

interface CamposTributo {
  aliquota?: string;
  reducao?: string;
  aliquotaEfetiva?: string;
  diferimento?: string;
  valor?: string;
}

/**
 * Confere um tributo. `redutorExtra` é o pRedutor da NFS-e (compra
 * governamental); `descontaDiferimento` vale para NF-e/NFC-e.
 */
function conferirTributo(
  tributo: TributoNota,
  base: Decimal | null,
  campos: CamposTributo,
  redutorExtra: Decimal | null,
  descontaDiferimento: boolean
): ConferenciaTributo {
  const nome = NOME_TRIBUTO[tributo];
  const aliquota = parseDecimal(campos.aliquota);
  const reducao = parseDecimal(campos.reducao);
  const efetivaNota = parseDecimal(campos.aliquotaEfetiva);
  const diferimento = parseDecimal(campos.diferimento);
  const valorNota = parseDecimal(campos.valor);

  const resultado: ConferenciaTributo = {
    tributo,
    aliquota: texto(aliquota),
    reducao: texto(reducao),
    aliquotaEfetiva: texto(efetivaNota),
    aliquotaEfetivaCalculada: null,
    diferimento: texto(diferimento, 2),
    valorNota: texto(valorNota, 2),
    valorCalculado: null,
    situacao: 'nao_conferido',
    mensagem: '',
  };

  if (base === null || aliquota === null || valorNota === null) {
    resultado.mensagem = `${nome}: base, alíquota ou valor não encontrados; não foi possível conferir.`;
    return resultado;
  }

  // alíquota efetiva = alíquota × (1 − redução) × (1 − redutor)
  let efetivaCalculada = aliquota;
  if (reducao !== null) efetivaCalculada = efetivaCalculada.times(Decimal.ONE.minus(reducao.movePointLeft(2)));
  if (redutorExtra !== null) efetivaCalculada = efetivaCalculada.times(Decimal.ONE.minus(redutorExtra.movePointLeft(2)));
  efetivaCalculada = efetivaCalculada.round(4);
  resultado.aliquotaEfetivaCalculada = efetivaCalculada.toString();

  const problemas: string[] = [];
  let efetivaUsada = efetivaCalculada;
  if (efetivaNota !== null) {
    // Como no motor oficial: a alíquota efetiva publicada é a que multiplica a base.
    efetivaUsada = efetivaNota;
    if (!mesmaAliquota(efetivaCalculada, efetivaNota, campos.aliquotaEfetiva)) {
      problemas.push(
        `alíquota efetiva da nota (${pct(efetivaNota)}) diferente da conta ${pct(aliquota)} com redução de ${pct(reducao ?? Decimal.ZERO)}${redutorExtra ? ` e redutor de ${pct(redutorExtra)}` : ''} (${pct(efetivaCalculada)})`
      );
    }
  }

  let calculado = arredondarValor(base.times(efetivaUsada).movePointLeft(2));
  if (descontaDiferimento && diferimento !== null) calculado = calculado.minus(diferimento);
  resultado.valorCalculado = calculado.toFixed(2);

  const situacao = situacaoValor(valorNota, calculado);
  resultado.situacao = problemas.length > 0 ? 'diverge' : situacao;
  resultado.mensagem = [mensagemValor(situacao, nome, valorNota, calculado), ...problemas.map((p) => `${nome}: ${p}.`)].join(' ');
  return resultado;
}

/** Alíquotas de referência do ano, com a origem. */
function referenciaDoAno(ano: number | null): { aliquotas: Record<TributoNota, number>; oficial: boolean } | null {
  if (ano === null) return null;
  const oficiais = aliquotasOficiais(ano);
  if (oficiais) return { aliquotas: { CBS: oficiais.cbs, IBSUF: oficiais.ibsEstadual, IBSMun: oficiais.ibsMunicipal }, oficial: true };
  const estimada = ALIQUOTAS_ESTIMADAS[ano as Exclude<CompetencyYear, 2026>];
  if (estimada) return { aliquotas: { CBS: estimada.cbs, IBSUF: estimada.ibsEstadual, IBSMun: estimada.ibsMunicipal }, oficial: false };
  return null;
}

function conferirAliquotasDoAno(tributos: ConferenciaTributo[], ano: number | null, competencia: string | null): Apontamento[] {
  const ref = referenciaDoAno(ano);
  if (!ref) return [];
  // Em janeiro e fevereiro de 2027 a nota ainda pode trazer as alíquotas de 2026 (NT 2025.002 v1.62).
  const de2026 = competencia && soDestaque(`${competencia}-01`) ? referenciaDoAno(2026) : null;
  const apontamentos: Apontamento[] = [];
  for (const t of tributos) {
    if (t.aliquota === null) continue;
    const esperada = ref.aliquotas[t.tributo];
    if (Decimal.of(t.aliquota).compare(esperada) === 0) continue;
    if (de2026 && Decimal.of(t.aliquota).compare(de2026.aliquotas[t.tributo]) === 0) {
      apontamentos.push({
        nivel: 'info',
        mensagem: `${NOME_TRIBUTO[t.tributo]}: a nota usa a alíquota de 2026 (${br(t.aliquota)}%), aceita até 28/02/2027. A de 2027 é ${br(esperada)}%.`,
      });
      continue;
    }
    apontamentos.push(
      ref.oficial
        ? {
            nivel: 'alerta',
            mensagem: `${NOME_TRIBUTO[t.tributo]}: alíquota da nota (${br(t.aliquota)}%) diferente da alíquota de referência oficial de ${ano} (${br(esperada)}%).`,
          }
        : {
            nivel: 'info',
            mensagem: `${NOME_TRIBUTO[t.tributo]}: alíquota da nota (${br(t.aliquota)}%) diferente da ${ano === 2027 ? 'fixada' : 'ESTIMATIVA do app'} para ${ano} (${br(esperada)}%). ${ano === 2027 ? 'Confira a nota: a base da Receita ainda não traz as alíquotas deste ano.' : 'Não há alíquota oficial para este ano na base da Receita; a nota pode estar certa.'}`,
          }
    );
  }
  return apontamentos;
}

/** CST, cClassTrib e redução esperada pela tabela oficial. */
function conferirClassificacao(
  cst: string | null,
  cClassTrib: string | null,
  reducoes: Partial<Record<TributoNota, string | null>>,
  data: string | null,
  temGrupoValores: boolean
): { descricao: string | null; apontamentos: Apontamento[] } {
  const apontamentos: Apontamento[] = [];
  if (!cClassTrib) {
    apontamentos.push({ nivel: 'erro', mensagem: 'cClassTrib não encontrado no grupo IBSCBS.' });
    return { descricao: null, apontamentos };
  }
  const c = buscarClassificacao(cClassTrib);
  if (!c) {
    apontamentos.push({ nivel: 'erro', mensagem: `cClassTrib ${cClassTrib} não existe na tabela oficial.` });
    return { descricao: null, apontamentos };
  }
  if (!cst) {
    apontamentos.push({ nivel: 'erro', mensagem: 'CST de IBS/CBS não encontrado no grupo IBSCBS.' });
  } else if (cst !== c.cst) {
    apontamentos.push({
      nivel: 'erro',
      mensagem: `CST ${cst} não corresponde ao cClassTrib ${cClassTrib}; pela tabela oficial o CST é ${c.cst} (${c.cstDescricao}).`,
    });
  }
  if (c.grupoIbsCbs && !temGrupoValores) {
    apontamentos.push({ nivel: 'alerta', mensagem: `O CST ${c.cst} exige o grupo de valores de IBS/CBS, que não foi encontrado.` });
  }

  if (data && data < '2026-01-01') {
    apontamentos.push({
      nivel: 'info',
      mensagem: 'Nota anterior a 2026: a tabela oficial só tem vigência a partir de 01/01/2026; redução e alíquota do ano não foram conferidas.',
    });
  } else if (data && temGrupoValores) {
    for (const tributo of TRIBUTOS) {
      if (!(tributo in reducoes)) continue;
      const naNota = parseDecimal(reducoes[tributo] ?? undefined) ?? Decimal.ZERO;
      const oficial = percentualVigente(c.reducoes, tributo, data);
      const esperada = oficial === null ? Decimal.ZERO : Decimal.of(oficial);
      if (naNota.compare(esperada) !== 0) {
        apontamentos.push({
          nivel: 'alerta',
          mensagem: `${NOME_TRIBUTO[tributo]}: redução na nota de ${br(naNota)}%, mas a tabela oficial prevê ${br(esperada)}% para o cClassTrib ${cClassTrib}.`,
        });
      }
    }
  }
  return { descricao: c.descricao, apontamentos };
}

function lerParticipante(bloco: string | undefined): Participante {
  if (!bloco) return { documento: null, nome: null };
  return {
    documento: soDigitos(extractTag(bloco, 'CNPJ') ?? extractTag(bloco, 'CPF')),
    nome: extractTag(bloco, 'xNome') ?? null,
  };
}

function mesmoDocumento(doc: string | null, meu: string | null): boolean {
  if (!doc || !meu) return false;
  if (meu.length === 8 && doc.length === 14) return doc.startsWith(meu);
  return doc === meu;
}

function sentidoDa(emitente: Participante, destinatario: Participante, meu: string | null): Sentido {
  if (mesmoDocumento(emitente.documento, meu)) return 'emitida';
  if (mesmoDocumento(destinatario.documento, meu)) return 'recebida';
  return 'nao_identificado';
}

function situacaoGeral(nota: ConferenciaNota): SituacaoNota {
  if (!nota.lida) return 'nao_conferido';
  const apontamentos = [...nota.apontamentos, ...nota.itens.flatMap((i) => i.apontamentos)];
  const tributos = nota.itens.flatMap((i) => i.tributos);
  if (tributos.some((t) => t.situacao === 'diverge') || apontamentos.some((a) => a.nivel === 'erro')) return 'diverge';
  if (nota.itens.length === 0) return 'nao_conferido';
  if (
    tributos.some((t) => t.situacao === 'arredondamento' || t.situacao === 'nao_conferido') ||
    apontamentos.some((a) => a.nivel === 'alerta')
  )
    return 'atencao';
  return 'confere';
}

function notaVazia(arquivo: string, tipo: TipoNota): ConferenciaNota {
  return {
    arquivo,
    tipo,
    lida: false,
    chave: null,
    numero: null,
    dataEmissao: null,
    competencia: null,
    ano: null,
    emitente: { documento: null, nome: null },
    destinatario: { documento: null, nome: null },
    sentido: 'nao_identificado',
    itens: [],
    totais: { CBS: null, IBSUF: null, IBSMun: null },
    apontamentos: [],
    situacao: 'nao_conferido',
  };
}

function datasDa(nota: ConferenciaNota, emissao: string | undefined, competencia: string | undefined) {
  const dEmi = emissao?.slice(0, 10);
  nota.dataEmissao = dEmi && /^\d{4}-\d{2}-\d{2}$/.test(dEmi) ? dEmi : null;
  const comp = (competencia ?? emissao)?.slice(0, 7);
  nota.competencia = comp && /^\d{4}-\d{2}$/.test(comp) ? comp : null;
  nota.ano = nota.competencia ? Number(nota.competencia.slice(0, 4)) : null;
}

function dataDeReferencia(nota: ConferenciaNota, competenciaCompleta: string | undefined): string | null {
  const d = (competenciaCompleta ?? nota.dataEmissao ?? '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null;
}

// ---------------------------------------------------------------- NF-e / NFC-e

const GRUPO_NFE: Record<TributoNota, { grupo: string; aliquota: string; valor: string }> = {
  CBS: { grupo: 'gCBS', aliquota: 'pCBS', valor: 'vCBS' },
  IBSUF: { grupo: 'gIBSUF', aliquota: 'pIBSUF', valor: 'vIBSUF' },
  IBSMun: { grupo: 'gIBSMun', aliquota: 'pIBSMun', valor: 'vIBSMun' },
};

function conferirNfe(xml: string, nota: ConferenciaNota, meu: string | null) {
  const infs = extractAllTagsComAbertura(xml, 'infNFe');
  if (infs.length === 0) {
    nota.apontamentos.push({ nivel: 'erro', mensagem: 'Grupo <infNFe> não encontrado.' });
    return;
  }
  if (infs.length > 1) {
    nota.apontamentos.push({ nivel: 'info', mensagem: `O arquivo tem ${infs.length} notas; só a primeira foi conferida.` });
  }
  const inf = infs[0];
  nota.lida = true;
  nota.tipo = extractTag(inf.conteudo, 'mod') === '65' ? 'NFC-e' : 'NF-e';
  nota.chave = atributo(inf.abertura, 'Id')?.replace(/^NFe/i, '') ?? null;
  nota.numero = extractTag(inf.conteudo, 'nNF') ?? null;
  datasDa(nota, extractTag(inf.conteudo, 'dhEmi'), undefined);
  nota.emitente = lerParticipante(extractTag(inf.conteudo, 'emit'));
  nota.destinatario = lerParticipante(extractTag(inf.conteudo, 'dest'));
  nota.sentido = sentidoDa(nota.emitente, nota.destinatario, meu);
  const dataRef = dataDeReferencia(nota, undefined);

  const dets = extractAllTagsComAbertura(inf.conteudo, 'det');
  for (const det of dets) {
    const numero = atributo(det.abertura, 'nItem') ?? String(nota.itens.length + 1);
    const item: ConferenciaItem = {
      numero,
      descricao: extractTag(det.conteudo, 'xProd') ?? null,
      cst: null,
      cClassTrib: null,
      classificacao: null,
      base: null,
      tributos: [],
      apontamentos: [],
    };
    nota.itens.push(item);

    const ibscbs = extractTag(det.conteudo, 'IBSCBS');
    if (!ibscbs) {
      item.apontamentos.push({ nivel: 'erro', mensagem: 'Item sem o grupo <IBSCBS> da Reforma Tributária.' });
      continue;
    }
    item.cst = extractTag(ibscbs, 'CST') ?? null;
    item.cClassTrib = extractTag(ibscbs, 'cClassTrib') ?? null;

    const grupo = extractTag(ibscbs, 'gIBSCBS');
    const reducoes: Partial<Record<TributoNota, string | null>> = {};
    if (grupo) {
      const base = parseDecimal(extractTag(grupo, 'vBC'));
      item.base = texto(base, 2);
      for (const tributo of TRIBUTOS) {
        const g = GRUPO_NFE[tributo];
        const bloco = extractTag(grupo, g.grupo);
        if (!bloco) {
          item.tributos.push({
            ...conferirTributo(tributo, null, {}, null, true),
            mensagem: `${NOME_TRIBUTO[tributo]}: grupo <${g.grupo}> não encontrado.`,
          });
          continue;
        }
        const red = extractTag(bloco, 'gRed');
        const dif = extractTag(bloco, 'gDif');
        reducoes[tributo] = red ? (extractTag(red, 'pRedAliq') ?? null) : null;
        const t = conferirTributo(
          tributo,
          base,
          {
            aliquota: extractTag(bloco, g.aliquota),
            reducao: red ? extractTag(red, 'pRedAliq') : undefined,
            aliquotaEfetiva: red ? extractTag(red, 'pAliqEfet') : undefined,
            diferimento: dif ? extractTag(dif, 'vDif') : undefined,
            valor: extractTag(bloco, g.valor),
          },
          null,
          true
        );
        if (extractTag(bloco, 'gDevTrib')) {
          t.mensagem += ' Há devolução de tributos (gDevTrib), que não entra nesta conta.';
        }
        item.tributos.push(t);
      }
      item.apontamentos.push(...conferirAliquotasDoAno(item.tributos, nota.ano, nota.competencia));
    } else if (extractTag(ibscbs, 'gIBSCBSMono')) {
      item.apontamentos.push({ nivel: 'info', mensagem: 'Item com monofasia (gIBSCBSMono): valores não conferidos pelo app.' });
    }

    const cls = conferirClassificacao(item.cst, item.cClassTrib, reducoes, dataRef, Boolean(grupo || extractTag(ibscbs, 'gIBSCBSMono')));
    item.classificacao = cls.descricao;
    item.apontamentos.unshift(...cls.apontamentos);
  }

  if (dets.length === 0) nota.apontamentos.push({ nivel: 'erro', mensagem: 'Nenhum item (<det>) encontrado.' });

  // Totais da nota contra a soma dos itens
  const tot = extractTag(inf.conteudo, 'IBSCBSTot');
  if (!tot) {
    if (dets.length > 0) nota.apontamentos.push({ nivel: 'alerta', mensagem: 'Total de IBS/CBS (<IBSCBSTot>) não encontrado.' });
    return;
  }
  const gIBS = extractTag(tot, 'gIBS') ?? '';
  const totais: Record<TributoNota, string | undefined> = {
    CBS: extractTag(extractTag(tot, 'gCBS') ?? '', 'vCBS'),
    IBSUF: extractTag(extractTag(gIBS, 'gIBSUF') ?? '', 'vIBSUF'),
    IBSMun: extractTag(extractTag(gIBS, 'gIBSMun') ?? '', 'vIBSMun'),
  };
  for (const tributo of TRIBUTOS) {
    const total = parseDecimal(totais[tributo]);
    nota.totais[tributo] = texto(total, 2);
    const valores = nota.itens.flatMap((i) => i.tributos.filter((t) => t.tributo === tributo && t.valorNota !== null));
    if (total === null || valores.length === 0) continue;
    const soma = valores.reduce((s, t) => s.plus(t.valorNota!), Decimal.ZERO);
    if (soma.compare(total) !== 0) {
      nota.apontamentos.push({
        nivel: 'alerta',
        mensagem: `Total de ${NOME_TRIBUTO[tributo]} da nota (${brl(total)}) diferente da soma dos itens (${brl(soma)}).`,
      });
    }
  }
}

// ---------------------------------------------------------------- NFS-e

const GRUPO_NFSE: Record<TributoNota, { grupo: string; aliquota: string; reducao: string; efetiva: string; totalGrupo: string; valor: string }> = {
  CBS: { grupo: 'fed', aliquota: 'pCBS', reducao: 'pRedAliqCBS', efetiva: 'pAliqEfetCBS', totalGrupo: 'gCBS', valor: 'vCBS' },
  IBSUF: { grupo: 'uf', aliquota: 'pIBSUF', reducao: 'pRedAliqUF', efetiva: 'pAliqEfetUF', totalGrupo: 'gIBSUFTot', valor: 'vIBSUF' },
  IBSMun: { grupo: 'mun', aliquota: 'pIBSMun', reducao: 'pRedAliqMun', efetiva: 'pAliqEfetMun', totalGrupo: 'gIBSMunTot', valor: 'vIBSMun' },
};

function conferirNfse(xml: string, nota: ConferenciaNota, meu: string | null) {
  const infs = extractAllTagsComAbertura(xml, 'infNFSe');
  const inf = infs[0];
  if (!inf) {
    nota.apontamentos.push({ nivel: 'erro', mensagem: 'Grupo <infNFSe> não encontrado.' });
    return;
  }
  nota.lida = true;
  nota.tipo = 'NFS-e';
  nota.chave = atributo(inf.abertura, 'Id')?.replace(/^NFS/i, '') ?? null;
  nota.numero = extractTag(inf.conteudo, 'nNFSe') ?? null;
  const dps = extractTag(inf.conteudo, 'infDPS') ?? '';
  const dCompet = extractTag(dps, 'dCompet');
  datasDa(nota, extractTag(dps, 'dhEmi') ?? extractTag(inf.conteudo, 'dhProc'), dCompet);
  const emit = lerParticipante(extractTag(inf.conteudo, 'emit'));
  nota.emitente = emit.documento ? emit : lerParticipante(extractTag(dps, 'prest'));
  nota.destinatario = lerParticipante(extractTag(dps, 'toma'));
  nota.sentido = sentidoDa(nota.emitente, nota.destinatario, meu);
  const dataRef = dataDeReferencia(nota, dCompet);

  const item: ConferenciaItem = {
    numero: '1',
    descricao: extractTag(dps, 'xDescServ') ?? extractTag(inf.conteudo, 'xTribNac') ?? null,
    cst: null,
    cClassTrib: null,
    classificacao: null,
    base: null,
    tributos: [],
    apontamentos: [],
  };
  nota.itens.push(item);

  // Classificação (informada na DPS) e valores (calculados pelo Ambiente Nacional)
  const blocos = extractAllTags(inf.conteudo, 'IBSCBS');
  const blocoClass = blocos.find((b) => /<(?:\w+:)?cClassTrib\b/i.test(b)) ?? '';
  item.cst = extractTag(blocoClass, 'CST') ?? null;
  item.cClassTrib = extractTag(blocoClass, 'cClassTrib') ?? null;
  const blocoValores = blocos.find((b) => /<(?:\w+:)?totCIBS\b/i.test(b));

  const reducoes: Partial<Record<TributoNota, string | null>> = {};
  if (blocoValores) {
    const valores = extractTag(blocoValores, 'valores') ?? '';
    const totCIBS = extractTag(blocoValores, 'totCIBS') ?? '';
    const redutor = parseDecimal(extractTag(blocoValores, 'pRedutor'));
    const base = parseDecimal(extractTag(valores, 'vBC'));
    item.base = texto(base, 2);
    for (const tributo of TRIBUTOS) {
      const g = GRUPO_NFSE[tributo];
      const bloco = extractTag(valores, g.grupo) ?? '';
      reducoes[tributo] = extractTag(bloco, g.reducao) ?? null;
      const total = extractTag(totCIBS, g.totalGrupo) ?? '';
      item.tributos.push(
        conferirTributo(
          tributo,
          base,
          {
            aliquota: extractTag(bloco, g.aliquota),
            reducao: extractTag(bloco, g.reducao),
            aliquotaEfetiva: extractTag(bloco, g.efetiva),
            valor: extractTag(total, g.valor),
          },
          redutor !== null && !redutor.isZero() ? redutor : null,
          false
        )
      );
      nota.totais[tributo] = item.tributos[item.tributos.length - 1].valorNota;
    }
    item.apontamentos.push(...conferirAliquotasDoAno(item.tributos, nota.ano, nota.competencia));
  }

  if (!blocoClass && !blocoValores) {
    item.apontamentos.push({ nivel: 'erro', mensagem: 'NFS-e sem o grupo <IBSCBS> da Reforma Tributária.' });
    return;
  }
  const cls = conferirClassificacao(item.cst, item.cClassTrib, reducoes, dataRef, Boolean(blocoValores));
  item.classificacao = cls.descricao;
  item.apontamentos.unshift(...cls.apontamentos);
}

// ---------------------------------------------------------------- entrada

/** Confere um arquivo XML de nota. Nunca lança erro: problemas viram apontamentos. */
export function conferirNota(xmlEntrada: string, arquivo: string, opcoes: OpcoesConferencia = {}): ConferenciaNota {
  const xml = xmlEntrada.replace(/^﻿/, '').trim();
  const meu = soDigitos(opcoes.meuDocumento);
  const isNfse = /<(?:\w+:)?(?:NFSe|infNFSe)\b/.test(xml);
  const isNfe = /<(?:\w+:)?infNFe\b/.test(xml);
  const nota = notaVazia(arquivo, isNfse ? 'NFS-e' : isNfe ? 'NF-e' : 'desconhecido');

  if (!xml.startsWith('<')) {
    nota.apontamentos.push({ nivel: 'erro', mensagem: 'O arquivo não parece ser um XML.' });
  } else if (isNfse) {
    conferirNfse(xml, nota, meu);
  } else if (isNfe) {
    conferirNfe(xml, nota, meu);
  } else {
    nota.apontamentos.push({
      nivel: 'erro',
      mensagem: 'Tipo de documento não reconhecido. São aceitos XMLs de NF-e, NFC-e e NFS-e (padrão nacional).',
    });
  }
  nota.situacao = situacaoGeral(nota);
  return nota;
}

// ---------------------------------------------------------------- resumo

export interface ResumoMes {
  competencia: string;
  sentido: Sentido;
  quantidade: number;
  confere: number;
  atencao: number;
  diverge: number;
  naoConferido: number;
  totais: Record<TributoNota, string>;
}

/** Soma por mês e sentido, com os valores como estão nas notas. */
export function resumirPorMes(notas: readonly ConferenciaNota[]): ResumoMes[] {
  const grupos = new Map<string, { resumo: ResumoMes; somas: Record<TributoNota, Decimal> }>();
  for (const nota of notas) {
    if (!nota.lida) continue;
    const competencia = nota.competencia ?? 'sem data';
    const chave = `${competencia}|${nota.sentido}`;
    let g = grupos.get(chave);
    if (!g) {
      g = {
        resumo: {
          competencia,
          sentido: nota.sentido,
          quantidade: 0,
          confere: 0,
          atencao: 0,
          diverge: 0,
          naoConferido: 0,
          totais: { CBS: '0.00', IBSUF: '0.00', IBSMun: '0.00' },
        },
        somas: { CBS: Decimal.ZERO, IBSUF: Decimal.ZERO, IBSMun: Decimal.ZERO },
      };
      grupos.set(chave, g);
    }
    g.resumo.quantidade += 1;
    if (nota.situacao === 'confere') g.resumo.confere += 1;
    else if (nota.situacao === 'atencao') g.resumo.atencao += 1;
    else if (nota.situacao === 'diverge') g.resumo.diverge += 1;
    else g.resumo.naoConferido += 1;
    for (const tributo of TRIBUTOS) {
      const total =
        nota.totais[tributo] ??
        nota.itens.flatMap((i) => i.tributos).filter((t) => t.tributo === tributo && t.valorNota !== null).reduce((s, t) => s.plus(t.valorNota!), Decimal.ZERO).toFixed(2);
      g.somas[tributo] = g.somas[tributo].plus(total);
    }
  }
  return [...grupos.values()]
    .map(({ resumo, somas }) => ({
      ...resumo,
      totais: { CBS: somas.CBS.toFixed(2), IBSUF: somas.IBSUF.toFixed(2), IBSMun: somas.IBSMun.toFixed(2) },
    }))
    .sort((a, b) => a.competencia.localeCompare(b.competencia) || a.sentido.localeCompare(b.sentido));
}

// ---------------------------------------------------------------- exportação

const ROTULO_SITUACAO: Record<SituacaoConta | SituacaoNota, string> = {
  confere: 'Confere',
  arredondamento: 'Diferença de 1 centavo',
  diverge: 'Diverge',
  nao_conferido: 'Não conferido',
  atencao: 'Atenção',
};

export function rotuloSituacao(s: SituacaoConta | SituacaoNota): string {
  return ROTULO_SITUACAO[s];
}

export const ROTULO_SENTIDO: Record<Sentido, string> = {
  emitida: 'Emitida',
  recebida: 'Recebida',
  nao_identificado: '—',
};

function celula(valor: string | null | undefined): string {
  const v = valor ?? '';
  return /[";\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

/** Número com vírgula decimal, para o Excel em português. */
function numeroCsv(valor: string | null): string {
  return valor === null ? '' : valor.replace('.', ',');
}

/**
 * CSV (separador ";" e vírgula decimal, como o Excel em português espera),
 * uma linha por tributo de cada item. Notas não lidas saem numa linha só.
 */
export function gerarCsvConferencia(notas: readonly ConferenciaNota[]): string {
  const cabecalho = [
    'Arquivo', 'Tipo', 'Número', 'Chave', 'Emissão', 'Competência', 'Sentido', 'Emitente', 'Destinatário',
    'Situação da nota', 'Item', 'Descrição', 'CST', 'cClassTrib', 'Tributo', 'Base', 'Alíquota (%)', 'Redução (%)',
    'Alíquota efetiva na nota (%)', 'Alíquota efetiva calculada (%)', 'Diferimento', 'Valor na nota', 'Valor calculado',
    'Situação', 'Observações',
  ];
  const linhas: string[][] = [cabecalho];
  for (const n of notas) {
    const comum = [
      n.arquivo, n.tipo, n.numero, n.chave, n.dataEmissao, n.competencia, ROTULO_SENTIDO[n.sentido],
      n.emitente.documento, n.destinatario.documento, rotuloSituacao(n.situacao),
    ].map((v) => v ?? '');
    const daNota = n.apontamentos.map((a) => a.mensagem);
    const linhasNota = n.itens.flatMap((i) => {
      const obs = [...daNota, ...i.apontamentos.map((a) => a.mensagem)];
      const tributos = i.tributos.length > 0 ? i.tributos : [null];
      return tributos.map((t) => [
        ...comum, i.numero, i.descricao ?? '', i.cst ?? '', i.cClassTrib ?? '',
        t ? NOME_TRIBUTO[t.tributo] : '', numeroCsv(i.base), numeroCsv(t?.aliquota ?? null), numeroCsv(t?.reducao ?? null),
        numeroCsv(t?.aliquotaEfetiva ?? null), numeroCsv(t?.aliquotaEfetivaCalculada ?? null), numeroCsv(t?.diferimento ?? null),
        numeroCsv(t?.valorNota ?? null), numeroCsv(t?.valorCalculado ?? null), t ? rotuloSituacao(t.situacao) : '',
        [t?.mensagem, ...obs].filter(Boolean).join(' | '),
      ]);
    });
    if (linhasNota.length === 0) {
      linhasNota.push([...comum, ...Array(cabecalho.length - comum.length - 1).fill(''), daNota.join(' | ')]);
    }
    linhas.push(...linhasNota);
  }
  return '﻿' + linhas.map((l) => l.map(celula).join(';')).join('\r\n') + '\r\n';
}
