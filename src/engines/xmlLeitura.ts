import { Decimal } from './decimal';

/**
 * Leitura de XML fiscal por expressões regulares, sem DOM, para funcionar
 * igual no navegador e no servidor. Aceita prefixo de namespace nas tags
 * (ex.: <nfe:vBC>).
 */

/**
 * Percorre o XML uma vez só. Uma expressão única "abertura...fechamento" varre
 * o texto até o fim a cada tag sem fechamento, e um arquivo malformado trava o app.
 */
function* percorrerTags(xml: string, tagName: string): Generator<{ abertura: string; conteudo: string }> {
  const abre = new RegExp(`<(?:[a-zA-Z0-9_]+:)?${tagName}\\b[^<>]*>`, 'gi');
  const fecha = new RegExp(`</(?:[a-zA-Z0-9_]+:)?${tagName}>`, 'gi');
  for (let inicio = abre.exec(xml); inicio; inicio = abre.exec(xml)) {
    fecha.lastIndex = abre.lastIndex;
    const fim = fecha.exec(xml);
    if (!fim) return; // sem fechamento daqui em diante: nenhuma outra abertura terá
    yield { abertura: inicio[0], conteudo: xml.slice(abre.lastIndex, fim.index).trim() };
    abre.lastIndex = fecha.lastIndex;
  }
}

/** Conteúdo da primeira ocorrência da tag (ou undefined). */
export function extractTag(xml: string, tagName: string): string | undefined {
  for (const tag of percorrerTags(xml, tagName)) return tag.conteudo;
  return undefined;
}

/** Conteúdo de todas as ocorrências da tag. */
export function extractAllTags(xml: string, tagName: string): string[] {
  return Array.from(percorrerTags(xml, tagName), (t) => t.conteudo);
}

/** Todas as ocorrências da tag, com o texto da abertura (para ler atributos). */
export function extractAllTagsComAbertura(xml: string, tagName: string): Array<{ abertura: string; conteudo: string }> {
  return Array.from(percorrerTags(xml, tagName));
}

export function extractScopedTag(xml: string, scopeTag: string, tagName: string): string | undefined {
  const scopeContent = extractTag(xml, scopeTag);
  if (!scopeContent) return undefined;
  return extractTag(scopeContent, tagName);
}

export function atributo(abertura: string, nome: string): string | undefined {
  return abertura.match(new RegExp(`\\b${nome}="([^"]*)"`, 'i'))?.[1];
}

/** Número decimal exato a partir do texto do XML (aceita vírgula). */
export function parseDecimal(raw: string | undefined): Decimal | null {
  if (raw === undefined) return null;
  const cleaned = raw.replace(/\s/g, '').replace(',', '.');
  // Limite de dígitos: valores fiscais são curtos, e um número com milhões de dígitos travaria a conta exata.
  if (!/^-?\d{1,20}(\.\d{1,20})?$/.test(cleaned)) return null;
  try {
    return Decimal.of(cleaned);
  } catch {
    return null;
  }
}

/** Quantas casas decimais o número tem no XML ("1.50" → 2). */
export function casasDecimais(raw: string | undefined): number {
  const cleaned = (raw ?? '').trim().replace(',', '.');
  const i = cleaned.indexOf('.');
  return i < 0 ? 0 : cleaned.length - i - 1;
}
