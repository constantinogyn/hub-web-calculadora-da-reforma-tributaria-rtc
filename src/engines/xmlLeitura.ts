import { Decimal } from './decimal';

/**
 * Leitura de XML fiscal por expressões regulares, sem DOM, para funcionar
 * igual no navegador e no servidor. Aceita prefixo de namespace nas tags
 * (ex.: <nfe:vBC>).
 */

function tagRegex(tagName: string, flags = 'i'): RegExp {
  return new RegExp(
    `<(?:[a-zA-Z0-9_]+:)?${tagName}\\b[^>]*>([\\s\\S]*?)<\\/(?:[a-zA-Z0-9_]+:)?${tagName}>`,
    flags
  );
}

/** Conteúdo da primeira ocorrência da tag (ou undefined). */
export function extractTag(xml: string, tagName: string): string | undefined {
  const match = xml.match(tagRegex(tagName));
  return match ? match[1].trim() : undefined;
}

/** Conteúdo de todas as ocorrências da tag. */
export function extractAllTags(xml: string, tagName: string): string[] {
  return [...xml.matchAll(tagRegex(tagName, 'gi'))].map((m) => m[1].trim());
}

/** Todas as ocorrências da tag, com o texto da abertura (para ler atributos). */
export function extractAllTagsComAbertura(xml: string, tagName: string): Array<{ abertura: string; conteudo: string }> {
  const re = new RegExp(
    `(<(?:[a-zA-Z0-9_]+:)?${tagName}\\b[^>]*>)([\\s\\S]*?)<\\/(?:[a-zA-Z0-9_]+:)?${tagName}>`,
    'gi'
  );
  return [...xml.matchAll(re)].map((m) => ({ abertura: m[1], conteudo: m[2].trim() }));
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
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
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
