import { REFERENCIAS_OFICIAIS } from '../src/engines/referencias';
import type { SituacaoRepositorio, VerificacaoAtualizacoes } from '../src/engines/types';

/**
 * Verifica no GitHub se a Receita Federal publicou versões (tags) mais novas
 * dos repositórios usados como referência.
 *
 * Esta verificação SÓ AVISA. Os dados embutidos no app não mudam sozinhos:
 * atualizar exige rodar scripts/gerar-catalogo-oficial.py, conferir os testes
 * e revisar a mudança (veja o README).
 *
 * - Usa a API pública do GitHub, sem login (limite de 60 consultas por hora
 *   por endereço IP); por isso o resultado fica guardado por 6 horas.
 * - Sem internet ou com a API indisponível, o resultado é "nao_verificado",
 *   nunca "atualizado".
 * - Para desligar: defina a variável de ambiente RTC_VERIFICAR_ATUALIZACOES=0.
 * - Opcional: RTC_GITHUB_TOKEN aumenta o limite de consultas (veja abaixo).
 */

const VALIDADE_MS = 6 * 60 * 60 * 1000;
const VALIDADE_FALHA_MS = 10 * 60 * 1000;
const TEMPO_LIMITE_MS = 8000;

type Fetch = typeof fetch;

/**
 * Cabeçalhos da consulta. Se RTC_GITHUB_TOKEN estiver definido (token do
 * GitHub sem nenhuma permissão, só para leitura pública), o limite sobe de
 * 60 para 5.000 consultas por hora — útil em hospedagens com IP
 * compartilhado, como o Render.
 */
function cabecalhosGithub(): Record<string, string> {
  const cabecalhos: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'simulador-rtc',
  };
  const token = process.env.RTC_GITHUB_TOKEN?.trim();
  if (token) cabecalhos.Authorization = `Bearer ${token}`;
  return cabecalhos;
}

/** Converte "1.7.3" ou "v1.7.3" em [1, 7, 3]; null se não for uma versão numérica. */
export function partesVersao(tag: string): number[] | null {
  const m = /^v?(\d+(?:\.\d+)*)$/.exec(tag.trim());
  return m ? m[1].split('.').map(Number) : null;
}

/** Compara duas versões numéricas: negativo se a < b, zero se iguais, positivo se a > b. */
export function compararVersoes(a: number[], b: number[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

async function situacaoDe(
  ref: (typeof REFERENCIAS_OFICIAIS)[number],
  fetchImpl: Fetch
): Promise<SituacaoRepositorio> {
  const base = { id: ref.id, nome: ref.nome, repositorio: ref.repositorio, tagUsada: ref.tag };
  const naoVerificado = (detalhe: string): SituacaoRepositorio => ({
    ...base,
    tagMaisRecente: null,
    situacao: 'nao_verificado',
    detalhe,
  });
  try {
    const res = await fetchImpl(`https://api.github.com/repos/${ref.repositorio}/tags?per_page=100`, {
      headers: cabecalhosGithub(),
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    });
    if (!res.ok) {
      const motivo =
        res.status === 403 || res.status === 429
          ? 'limite de consultas da API do GitHub atingido; tente mais tarde'
          : `GitHub respondeu ${res.status}`;
      return naoVerificado(`Não foi possível consultar: ${motivo}.`);
    }
    const tags = (await res.json()) as Array<{ name?: unknown }>;
    if (!Array.isArray(tags)) return naoVerificado('Resposta inesperada do GitHub.');
    const versoes = tags
      .map((t) => (typeof t.name === 'string' ? { nome: t.name, partes: partesVersao(t.name) } : null))
      .filter((v): v is { nome: string; partes: number[] } => v !== null && v.partes !== null);
    if (versoes.length === 0) return naoVerificado('Nenhuma tag de versão encontrada no repositório.');
    const maisRecente = versoes.reduce((a, b) => (compararVersoes(b.partes, a.partes) > 0 ? b : a));
    const usada = partesVersao(ref.tag) ?? [];
    if (compararVersoes(maisRecente.partes, usada) > 0) {
      return {
        ...base,
        tagMaisRecente: maisRecente.nome,
        situacao: 'nova_versao',
        detalhe: `Há a versão ${maisRecente.nome}; o app usa ${ref.tag}. Os dados do app não mudam sozinhos.`,
      };
    }
    return {
      ...base,
      tagMaisRecente: maisRecente.nome,
      situacao: 'atualizado',
      detalhe: `O app usa a versão mais recente publicada (${ref.tag}).`,
    };
  } catch (erro) {
    const nome = erro instanceof Error ? erro.name : '';
    return naoVerificado(
      nome === 'TimeoutError' || nome === 'AbortError'
        ? 'O GitHub não respondeu a tempo.'
        : 'Sem acesso à internet ou ao GitHub.'
    );
  }
}

/** Consulta todos os repositórios de referência (sem guardar resultado). */
export async function consultarAtualizacoes(fetchImpl: Fetch = fetch): Promise<VerificacaoAtualizacoes> {
  const repositorios = await Promise.all(REFERENCIAS_OFICIAIS.map((ref) => situacaoDe(ref, fetchImpl)));
  return { verificadoEm: new Date().toISOString(), repositorios };
}

function desligada(): VerificacaoAtualizacoes {
  return {
    verificadoEm: new Date().toISOString(),
    repositorios: REFERENCIAS_OFICIAIS.map((ref) => ({
      id: ref.id,
      nome: ref.nome,
      repositorio: ref.repositorio,
      tagUsada: ref.tag,
      tagMaisRecente: null,
      situacao: 'nao_verificado' as const,
      detalhe: 'Verificação desligada (RTC_VERIFICAR_ATUALIZACOES=0).',
    })),
  };
}

/** Cria um verificador com cache em memória. */
export function criarVerificadorAtualizacoes(fetchImpl: Fetch = fetch) {
  let guardado: { resultado: VerificacaoAtualizacoes; expiraEm: number } | null = null;
  let emAndamento: Promise<VerificacaoAtualizacoes> | null = null;

  return async function verificar(): Promise<VerificacaoAtualizacoes> {
    if (process.env.RTC_VERIFICAR_ATUALIZACOES === '0') return desligada();
    if (guardado && guardado.expiraEm > Date.now()) return guardado.resultado;
    if (!emAndamento) {
      emAndamento = consultarAtualizacoes(fetchImpl)
        .then((resultado) => {
          const falhou = resultado.repositorios.some((r) => r.situacao === 'nao_verificado');
          guardado = { resultado, expiraEm: Date.now() + (falhou ? VALIDADE_FALHA_MS : VALIDADE_MS) };
          return resultado;
        })
        .finally(() => {
          emAndamento = null;
        });
    }
    return emAndamento;
  };
}
