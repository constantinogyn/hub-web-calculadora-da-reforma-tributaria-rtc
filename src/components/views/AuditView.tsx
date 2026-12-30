import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  ExternalLink,
  FileCode2,
  FlaskConical,
  RefreshCw,
  Scale,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  AVISO_NAO_OFICIAL,
  commitCurto,
  POLITICA_ARREDONDAMENTO,
  REFERENCIAS_OFICIAIS,
} from '../../engines/referencias';
import { FONTE_ALIQUOTA_2027 } from '../../engines/cobranca2027';
import { FONTE_ESTIMATIVA } from '../../engines/transicao';
import { FONTE_TABELAS_LC123 } from '../../engines/lc123';
import type { HealthResponse, VerificacaoAtualizacoes } from '../../engines/types';
import { formatDateBr, formatDateTimeBr } from '../../utils/formatters';
import { CARD_CLASS } from '../shared/ui';

interface AuditViewProps {
  health: HealthResponse | null;
  onRefreshHealth: () => Promise<void>;
  atualizacoes: VerificacaoAtualizacoes | null;
}

/**
 * Tela de fontes e versões. Mostra só o que o app consegue afirmar:
 * - os repositórios oficiais usados como referência (tag e commit reais,
 *   conferidos manualmente na data indicada);
 * - a origem dos dados embutidos;
 * - o resultado dos autotestes que o servidor executa a cada consulta.
 * Não há verificação automática de hash contra o GitHub.
 */
export function AuditView({ health, onRefreshHealth, atualizacoes }: AuditViewProps) {
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [mostrarJson, setMostrarJson] = useState(false);

  const handleAtualizar = async () => {
    setAtualizando(true);
    setErro(null);
    try {
      await onRefreshHealth();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Falha ao consultar o servidor.');
    } finally {
      setAtualizando(false);
    }
  };

  const autotestes = health?.autotestes ?? [];
  const aprovados = autotestes.filter((t) => t.status === 'ok').length;
  const referencias = health?.referencias ?? REFERENCIAS_OFICIAIS;

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs text-[#9A7200] dark:text-[#FFDF00]">
            Transparência · o que é oficial e o que é estimativa
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Fontes e Versões
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600 dark:text-slate-300">
            {AVISO_NAO_OFICIAL} Este app não executa os motores oficiais: ele reimplementa as
            regras em TypeScript e usa como dado de referência a tabela oficial de classificações.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleAtualizar()}
          disabled={atualizando}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#002776] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#00379E] disabled:opacity-60 dark:bg-[#3E7BE0] dark:hover:bg-[#0B4FB3] whitespace-nowrap"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${atualizando ? 'animate-spin' : ''}`} aria-hidden="true" />
          {atualizando ? 'Rodando autotestes...' : 'Rodar autotestes'}
        </button>
      </div>

      {erro && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200">
          {erro}
        </div>
      )}

      {/* Autotestes */}
      <section className={CARD_CLASS}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-[#002776] dark:text-[#8DB4F5]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Autotestes do servidor
            </h2>
          </div>
          <span
            className={`font-mono text-xs ${
              health && aprovados === autotestes.length
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-amber-700 dark:text-amber-400'
            }`}
          >
            {health
              ? `${aprovados}/${autotestes.length} ok · ${formatDateTimeBr(health.timestamp)}`
              : 'Servidor ainda não respondeu'}
          </span>
        </div>
        <p className="px-6 pt-3 text-xs text-slate-500 dark:text-slate-400">
          A cada consulta o servidor calcula casos conhecidos (por exemplo, o exemplo oficial da
          documentação do motor de Regime Regular) e compara com o resultado esperado. Isso confere
          o código deste app; não confere os repositórios oficiais.
        </p>
        <ul className="divide-y divide-slate-100 px-6 py-2 text-xs dark:divide-slate-800">
          {autotestes.map((t) => (
            <li key={t.id} className="flex items-start gap-3 py-2.5">
              {t.status === 'ok' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <div className="font-semibold text-slate-900 dark:text-white">
                  {t.nome} <span className="font-mono font-normal text-slate-500">{t.endpoint}</span>
                </div>
                <div className="mt-0.5 text-slate-600 dark:text-slate-300">{t.detalhe}</div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Repositórios de referência */}
      <section className={CARD_CLASS}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#002776] dark:text-[#8DB4F5]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Repositórios oficiais usados como referência
            </h2>
          </div>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
            Conferidos manualmente em{' '}
            {formatDateBr(health?.dataConferenciaReferencias ?? '2026-12-14')}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-6 py-3 font-medium">Repositório</th>
                <th className="px-4 py-3 font-medium">Tag / commit</th>
                <th className="px-4 py-3 font-medium">Mais recente no GitHub</th>
                <th className="px-4 py-3 font-medium">Como o app usa</th>
                <th className="px-6 py-3 text-right font-medium">Código-fonte</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {referencias.map((ref) => (
                <tr key={ref.id} className="align-top hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-6 py-4">
                    <div className="font-semibold text-slate-900 dark:text-white">{ref.nome}</div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {ref.repositorio}
                    </div>
                  </td>
                  <td className="px-4 py-4 font-mono whitespace-nowrap">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">{ref.tag}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400" title={ref.commit}>
                      {commitCurto(ref.commit)}
                    </div>
                  </td>
                  <td className="max-w-[200px] px-4 py-4">
                    <SituacaoVersao situacao={atualizacoes?.repositorios.find((r) => r.id === ref.id)} />
                  </td>
                  <td className="max-w-md px-4 py-4 text-slate-600 dark:text-slate-300">{ref.usoNoApp}</td>
                  <td className="px-6 py-4 text-right whitespace-nowrap">
                    <a
                      href={`${ref.url}/tree/${ref.commit}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#002776] hover:underline dark:text-[#8DB4F5]"
                    >
                      Ver commit
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Dados embutidos */}
        <section className={`${CARD_CLASS} p-6`}>
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-[#0B4FB3] dark:text-[#8DB4F5]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Dados oficiais embutidos no app
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Tabela de classificações (cClassTrib), CST, reduções e alíquotas de referência, extraídas
            das migrações SQL do repositório oficial pelo script{' '}
            <span className="font-mono">scripts/gerar-catalogo-oficial.py</span>.
          </p>

          <dl className="mt-4 divide-y divide-slate-100 text-xs dark:divide-slate-800">
            <Linha rotulo="Repositório" valor={health?.dadosOficiais.repositorio} />
            <Linha
              rotulo="Tag / commit"
              valor={
                health ? `${health.dadosOficiais.tag} · ${commitCurto(health.dadosOficiais.commit)}` : undefined
              }
            />
            <Linha
              rotulo="Última migração incluída"
              valor={
                health
                  ? `${health.dadosOficiais.ultimaMigracao} (${health.dadosOficiais.dataUltimaMigracao})`
                  : undefined
              }
            />
            <Linha
              rotulo="Classificações (cClassTrib)"
              valor={health?.dadosOficiais.totalClassificacoes.toLocaleString('pt-BR')}
            />
            <Linha rotulo="Licença dos dados" valor={health?.dadosOficiais.licenca} />
            <Linha rotulo="Arredondamento" valor={POLITICA_ARREDONDAMENTO} />
          </dl>
        </section>

        {/* O que é estimativa */}
        <section className={`${CARD_CLASS} p-6`}>
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#9A7200] dark:text-[#FFDF00]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              O que NÃO é oficial
            </h2>
          </div>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <li>
              <strong className="text-slate-900 dark:text-white">Alíquotas de 2027 a 2033.</strong>{' '}
              {FONTE_ESTIMATIVA} Em 2027: {FONTE_ALIQUOTA_2027} Você pode informar outras na tela do Regime Regular.
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Imposto Seletivo.</strong> Não há
              alíquota oficial na base; o app só calcula IS com a alíquota que você informar por item
              (a partir de 1º de março de 2027).
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">Simples Nacional.</strong> A
              divisão do DAS entre CBS e IBS é uma estimativa própria do app. {FONTE_TABELAS_LC123}
            </li>
            <li>
              <strong className="text-slate-900 dark:text-white">PDF da NFS-e.</strong> É um resumo
              auxiliar simplificado; não segue o leiaute oficial da DANFSe.
            </li>
          </ul>

          <div className="mt-4 flex items-start gap-2 border-t border-slate-100 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
            <Scale className="mt-0.5 h-4 w-4 shrink-0 text-[#008A34] dark:text-[#4FD488]" aria-hidden="true" />
            <p>
              Os repositórios oficiais são publicados pela Receita Federal sob a Licença MIT. O aviso
              de copyright dos dados derivados está em{' '}
              <span className="font-mono">LICENSE-RECEITA.md</span>.
            </p>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setMostrarJson((v) => !v)}
              aria-expanded={mostrarJson}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#002776] hover:underline dark:text-[#8DB4F5]"
            >
              <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
              {mostrarJson ? 'Ocultar resposta de /api/v1/health' : 'Ver resposta de /api/v1/health'}
            </button>
            {mostrarJson && health && (
              <pre className="mt-3 max-h-56 overflow-auto rounded-lg border border-slate-200 bg-slate-950 p-3 font-mono text-[11px] text-slate-200 dark:border-slate-800">
                {JSON.stringify(health, null, 2)}
              </pre>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function Linha({ rotulo, valor }: { rotulo: string; valor?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <dt className="shrink-0 text-slate-500 dark:text-slate-400">{rotulo}</dt>
      <dd className="text-right font-mono text-[11px] text-slate-900 dark:text-slate-100">
        {valor ?? '—'}
      </dd>
    </div>
  );
}

function SituacaoVersao({ situacao }: { situacao?: VerificacaoAtualizacoes['repositorios'][number] }) {
  if (!situacao) {
    return <span className="text-slate-500 dark:text-slate-400">Verificando…</span>;
  }
  const cor =
    situacao.situacao === 'atualizado'
      ? 'text-emerald-700 dark:text-emerald-400'
      : situacao.situacao === 'nova_versao'
        ? 'text-blue-700 dark:text-blue-300'
        : 'text-slate-500 dark:text-slate-400';
  const rotulo =
    situacao.situacao === 'atualizado'
      ? `Em dia (${situacao.tagMaisRecente})`
      : situacao.situacao === 'nova_versao'
        ? `Versão nova: ${situacao.tagMaisRecente}`
        : 'Não verificado';
  return (
    <div className={cor}>
      <div className="font-mono font-semibold">{rotulo}</div>
      <div className="mt-0.5 text-[11px] leading-snug">{situacao.detalhe}</div>
    </div>
  );
}
