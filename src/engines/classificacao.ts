import catalogo from './data/cclasstrib-oficial.json';

/**
 * Tabela oficial de classificações tributárias (cClassTrib) de CBS/IBS.
 *
 * Os dados vêm de src/engines/data/cclasstrib-oficial.json, gerado pelo
 * script scripts/gerar-catalogo-oficial.py a partir das migrações SQL
 * oficiais (repositório ReceitaFederal/calculadora-rtc-regime-regular).
 * Nada aqui é digitado à mão.
 */

export type TributoCbsIbs = 'CBS' | 'IBSUF' | 'IBSMun';

export interface TratamentoOficial {
  id: number;
  descricao: string;
  inicio: string;
  fim: string | null;
  /** A expressão oficial da alíquota é "0". */
  aliquotaZero: boolean;
  /** Expressão da base: integral, metade (× 0,5), zero ou outra (não suportada). */
  base: 'integral' | 'metade' | 'zero' | 'outra';
  diferimentoPercentual: number | null;
  possuiReducao: boolean;
  /** Motivo pelo qual o app não calcula este tratamento (ou null). */
  naoSuportado: string | null;
}

export interface PercentualVigente {
  tributo: TributoCbsIbs;
  percentual: number;
  inicio: string;
  fim: string | null;
}

export interface ClassificacaoOficial {
  codigo: string;
  descricao: string;
  cst: string;
  cstDescricao: string;
  /** O CST gera grupo IBS/CBS no documento fiscal. */
  grupoIbsCbs: boolean;
  tipoAliquota: string;
  anexo: string | null;
  inicio: string;
  fim: string | null;
  fundamentacao: string[];
  tratamentos: TratamentoOficial[];
  reducoes: PercentualVigente[];
  aliquotasFixas: PercentualVigente[];
}

export const FONTE_CATALOGO = catalogo.fonte;

export const CLASSIFICACOES: readonly ClassificacaoOficial[] =
  catalogo.classificacoes as ClassificacaoOficial[];

/** CSTs presentes na base oficial, com a descrição oficial. */
export const CST_OPTIONS: ReadonlyArray<{ codigo: string; descricao: string }> = (() => {
  const mapa = new Map<string, string>();
  for (const c of CLASSIFICACOES) {
    if (!mapa.has(c.cst)) mapa.set(c.cst, c.cstDescricao);
  }
  return [...mapa.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([codigo, descricao]) => ({ codigo, descricao }));
})();

export class ErroValidacaoCalculo extends Error {
  constructor(
    readonly codigo: string,
    message: string,
    readonly campo?: string
  ) {
    super(message);
    this.name = 'ErroValidacaoCalculo';
  }
}

function vigente(inicio: string, fim: string | null, data: string): boolean {
  return inicio <= data && (fim === null || fim >= data);
}

export function percentualVigente(
  lista: readonly PercentualVigente[],
  tributo: TributoCbsIbs,
  data: string
): number | null {
  const item = lista.find((p) => p.tributo === tributo && vigente(p.inicio, p.fim, data));
  return item ? item.percentual : null;
}

/** Procura sem lançar erro (para telas e buscas). */
export function buscarClassificacao(codigo: string): ClassificacaoOficial | undefined {
  return CLASSIFICACOES.find((c) => c.codigo === codigo.trim());
}

export interface ClassificacaoValidada {
  classificacao: ClassificacaoOficial;
  tratamento: TratamentoOficial;
}

/**
 * Confere o par CST/cClassTrib contra a base oficial na data do fato
 * gerador. Nunca troca um código desconhecido por outro: em caso de
 * problema, lança ErroValidacaoCalculo com uma mensagem clara.
 */
export function validarClassificacao(
  cClassTrib: string,
  cst: string,
  dataFatoGerador: string,
  campo = 'cClassTrib'
): ClassificacaoValidada {
  const codigo = cClassTrib.trim();
  const classificacao = buscarClassificacao(codigo);
  if (!classificacao) {
    throw new ErroValidacaoCalculo(
      'CCLASSTRIB_DESCONHECIDO',
      `cClassTrib ${codigo} não existe na tabela oficial (${FONTE_CATALOGO.repositorio}, tag ${FONTE_CATALOGO.tag}).`,
      campo
    );
  }
  if (!vigente(classificacao.inicio, classificacao.fim, dataFatoGerador)) {
    throw new ErroValidacaoCalculo(
      'CCLASSTRIB_FORA_DE_VIGENCIA',
      `cClassTrib ${codigo} não está vigente em ${dataFatoGerador} (vigência ${classificacao.inicio} a ${classificacao.fim ?? 'indeterminada'}).`,
      campo
    );
  }
  if (classificacao.cst !== cst.trim()) {
    throw new ErroValidacaoCalculo(
      'CST_INCOMPATIVEL',
      `CST ${cst} não corresponde ao cClassTrib ${codigo}: pela tabela oficial, o CST correto é ${classificacao.cst} (${classificacao.cstDescricao}).`,
      'cst'
    );
  }
  const tratamento = classificacao.tratamentos.find((t) => vigente(t.inicio, t.fim, dataFatoGerador));
  if (!tratamento) {
    throw new ErroValidacaoCalculo(
      'TRATAMENTO_INEXISTENTE',
      `A base oficial não traz tratamento tributário vigente para o cClassTrib ${codigo} em ${dataFatoGerador}.`,
      campo
    );
  }
  if (tratamento.naoSuportado) {
    throw new ErroValidacaoCalculo(
      'TRATAMENTO_NAO_SUPORTADO',
      `O cClassTrib ${codigo} (${tratamento.descricao}) não é calculado por este app: ${tratamento.naoSuportado}`,
      campo
    );
  }
  return { classificacao, tratamento };
}

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

export function searchClassTrib(query: string): ClassificacaoOficial[] {
  const q = normalizar(query.trim());
  if (!q) return [...CLASSIFICACOES];
  return CLASSIFICACOES.filter(
    (c) =>
      c.codigo.includes(q) ||
      c.cst.includes(q) ||
      normalizar(c.descricao).includes(q) ||
      normalizar(c.cstDescricao).includes(q)
  );
}

/** Texto curto de fundamentação legal (artigos da LC 214/2025). */
export function fundamentacaoTexto(c: ClassificacaoOficial): string {
  if (c.fundamentacao.length === 0) return 'LC 214/2025';
  const artigos = c.fundamentacao.join('; ');
  return artigos.startsWith('LC') ? artigos : `LC 214/2025, ${artigos}`;
}
