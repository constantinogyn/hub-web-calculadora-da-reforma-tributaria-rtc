import {
  ArrowRight,
  Building2,
  Calculator,
  FileText,
  History,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  ALIQUOTAS_ESTIMADAS,
  aliquotasOficiais,
  FONTE_ESTIMATIVA,
  TRANSITION_SCHEDULE,
  TRANSITION_YEARS,
} from '../../engines/transicao';
import { AVISO_NAO_OFICIAL, commitCurto, referencia } from '../../engines/referencias';
import { OrigemBadge } from '../shared/OrigemBadge';
import type {
  CompetencyYear,
  HealthResponse,
  ModuleRoute,
  SavedSimulation,
} from '../../engines/types';
import { formatCurrency, formatDateTimeBr, formatPercentPoints } from '../../utils/formatters';

interface OverviewViewProps {
  competencyYear: CompetencyYear;
  onChangeYear: (year: CompetencyYear) => void;
  onNavigate: (route: ModuleRoute) => void;
  health: HealthResponse | null;
  simulations: SavedSimulation[];
  onReopenSimulation: (sim: SavedSimulation) => void;
  onDeleteSimulation: (id: string) => void;
  onClearSimulations: () => void;
}

export function OverviewView({
  competencyYear,
  onChangeYear,
  onNavigate,
  health,
  simulations,
  onReopenSimulation,
  onDeleteSimulation,
  onClearSimulations,
}: OverviewViewProps) {
  const activeTransition = TRANSITION_SCHEDULE[competencyYear];
  const oficiais = aliquotasOficiais(competencyYear);
  const aliquotasAno =
    oficiais ?? ALIQUOTAS_ESTIMADAS[competencyYear as Exclude<CompetencyYear, 2026>];
  const origemAno = oficiais ? 'oficial' : 'estimativa';
  const progressPercent = Math.round(
    ((competencyYear - 2026) / (2033 - 2026)) * 100
  );

  const engineCards = [
    {
      id: 'regime-regular',
      route: 'regime-regular' as ModuleRoute,
      title: 'Regime Regular',
      subtitle: 'CBS, IBS e Imposto Seletivo (IS)',
      description:
        'Simulação por item com busca de cClassTrib na tabela oficial, reduções da LC 214/2025 e memória de cálculo. Regras reimplementadas a partir do motor oficial.',
      repo: 'ReceitaFederal/calculadora-rtc-regime-regular',
      cta: 'Abrir Calculadora',
      icon: Calculator,
      iconBg: 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-[#60A5FA]',
      ctaClass:
        'bg-[#1E3A8A] text-white hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]',
    },
    {
      id: 'simples-nacional',
      route: 'simples-nacional' as ModuleRoute,
      title: 'Simples Nacional',
      subtitle: 'Apuração DAS vs. Recolhimento por Fora',
      description:
        'Estimativa por Anexo (I a V) e RBT12, comparando CBS/IBS dentro do DAS com o recolhimento por fora. Metodologia própria do app.',
      repo: 'ReceitaFederal/calculadora-rtc-simples-nacional',
      cta: 'Simular Simples',
      icon: Building2,
      iconBg: 'bg-emerald-50 text-[#059669] dark:bg-emerald-950/60 dark:text-[#34D399]',
      ctaClass:
        'bg-[#059669] text-white hover:bg-[#047857] dark:bg-[#059669] dark:hover:bg-[#10B981]',
    },
    {
      id: 'gerador-danfse',
      route: 'danfse' as ModuleRoute,
      title: 'Gerador de DANFSe',
      subtitle: 'Conversão XML de NFS-e em PDF',
      description:
        'Leitura de XML de NFS-e com conferência de CST/cClassTrib e de valores, e PDF auxiliar simplificado (não é o leiaute oficial).',
      repo: 'ReceitaFederal/calculadora-rtc-gerador-danfse',
      cta: 'Gerar DANFSe',
      icon: FileText,
      iconBg: 'bg-violet-50 text-[#7C3AED] dark:bg-violet-950/60 dark:text-[#A78BFA]',
      ctaClass:
        'bg-[#7C3AED] text-white hover:bg-[#6D28D9] dark:bg-[#7C3AED] dark:hover:bg-[#8B5CF6]',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header de Boas-Vindas */}
      <section className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800 md:flex-row md:items-end">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Reforma Tributária do Consumo · EC 132/2023 · LC 214/2025
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Simulador RTC
          </h1>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Simule CBS, IBS e Imposto Seletivo, compare o recolhimento no Simples Nacional e
            confira XML de NFS-e. Os dados de referência vêm dos repositórios abertos da Receita
            Federal. {AVISO_NAO_OFICIAL}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('regime-regular')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] whitespace-nowrap shrink-0"
          >
            Novo Cálculo RTC
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('danfse')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] dark:border-slate-700 dark:bg-[#111827] dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            Gerar DANFSe
          </button>
        </div>
      </section>

      {/* Módulos do simulador */}
      <section aria-labelledby="heading-motores">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 id="heading-motores" className="text-base font-semibold text-slate-900 dark:text-white">
            Módulos do simulador
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('auditoria')}
            className="text-xs font-medium text-[#1E3A8A] hover:underline dark:text-[#60A5FA] whitespace-nowrap"
          >
            Ver fontes e versões →
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {engineCards.map((card) => {
            const Icon = card.icon;
            const ref = referencia(card.id as 'regime-regular' | 'simples-nacional' | 'gerador-danfse');
            const autoteste = health?.autotestes.find((t) =>
              card.id === 'gerador-danfse' ? t.id === 'danfse' : t.id === card.id
            );
            return (
              <article
                key={card.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-[#111827] dark:hover:border-slate-700"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${card.iconBg}`}>
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="text-right font-mono text-xs text-slate-500 dark:text-slate-400">
                      <span
                        title={autoteste?.detalhe ?? 'Autoteste ainda não executado'}
                        className={`font-semibold ${
                          autoteste?.status === 'ok'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : autoteste?.status === 'falhou'
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {autoteste?.status === 'ok'
                          ? 'Autoteste ok'
                          : autoteste?.status === 'falhou'
                            ? 'Autoteste falhou'
                            : 'Sem autoteste'}
                      </span>
                    </div>
                  </div>

                  <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                    {card.title}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {card.subtitle}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {card.description}
                  </p>
                </div>

                <div className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <p
                    className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400"
                    title={`Referência: ${ref.repositorio} @ ${ref.tag} (${ref.commit})`}
                  >
                    Ref.: {card.repo} @ {ref.tag} · {commitCurto(ref.commit)}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate(card.route)}
                    className={`mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${card.ctaClass}`}
                  >
                    {card.cta}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Widget Interativo de Transição Tributária (2026–2033) */}
      <section
        aria-labelledby="heading-transicao"
        className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]"
      >
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2
              id="heading-transicao"
              className="text-base font-semibold text-slate-900 dark:text-white"
            >
              Cronograma da Transição Tributária (2026–2033)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Selecione um ano para ver as alíquotas usadas e sincronizar os simuladores. Só 2026 tem alíquotas oficiais.
            </p>
          </div>
          <div className="font-mono text-xs font-semibold tabular-nums text-[#D97706] dark:text-[#FBBF24]">
            Competência ativa: {competencyYear} · Redução de ICMS/ISS: {activeTransition.reducaoIcmsIssPercentual}%
          </div>
        </div>

        {/* Barra de progresso + botões por ano */}
        <div className="mt-5">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-[#1E3A8A] transition-all duration-200 dark:bg-[#3B82F6]"
              style={{ width: `${Math.max(8, progressPercent)}%` }}
            />
          </div>

          <div
            role="group"
            aria-label="Anos do período de transição"
            className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-8"
          >
            {TRANSITION_YEARS.map((yr) => {
              const selected = yr === competencyYear;
              return (
                <button
                  key={yr}
                  type="button"
                  onClick={() => onChangeYear(yr)}
                  aria-pressed={selected}
                  className={`rounded-lg border px-2 py-2 font-mono text-xs font-semibold tabular-nums transition-colors ${
                    selected
                      ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white dark:border-[#3B82F6] dark:bg-[#3B82F6]'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {yr}
                </button>
              );
            })}
          </div>
        </div>

        {/* Resumo do ano selecionado */}
        <div className="mt-5 grid grid-cols-1 gap-6 border-t border-slate-100 pt-5 dark:border-slate-800 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {activeTransition.ano} — {activeTransition.fase}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {activeTransition.resumo}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <OrigemBadge origem={origemAno} />
              {!oficiais && (
                <p className="text-xs text-amber-800 dark:text-amber-300">{FONTE_ESTIMATIVA}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:col-span-6">
            <div className="border-t border-slate-200 pt-2.5 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">CBS (Federal)</div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-[#2563EB] dark:text-[#60A5FA]">
                {formatPercentPoints(aliquotasAno.cbs)}
              </div>
            </div>
            <div className="border-t border-slate-200 pt-2.5 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">IBS Estadual</div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {formatPercentPoints(aliquotasAno.ibsEstadual)}
              </div>
            </div>
            <div className="border-t border-slate-200 pt-2.5 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">IBS Municipal</div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {formatPercentPoints(aliquotasAno.ibsMunicipal)}
              </div>
            </div>
            <div className="border-t border-slate-200 pt-2.5 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">Imposto Seletivo</div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {activeTransition.impostoSeletivoVigente ? 'Vigente' : 'Não vigente'}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {activeTransition.impostoSeletivoVigente
                  ? 'Sem alíquota oficial: informe por item'
                  : 'Começa em 2027'}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Painel de Simulações Recentes (LocalStorage) */}
      <section
        aria-labelledby="heading-simulacoes"
        className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
            <h2
              id="heading-simulacoes"
              className="text-base font-semibold text-slate-900 dark:text-white"
            >
              Simulações Recentes
            </h2>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              · {simulations.length} {simulations.length === 1 ? 'registro' : 'registros'}
            </span>
          </div>

          {simulations.length > 0 && (
            <button
              type="button"
              onClick={onClearSimulations}
              className="text-xs font-medium text-slate-500 transition-colors hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 whitespace-nowrap"
            >
              Limpar histórico
            </button>
          )}
        </div>

        {simulations.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Nenhuma simulação salva nesta sessão.
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Execute um cálculo no Regime Regular ou Simples Nacional e clique em &ldquo;Salvar Simulação&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('regime-regular')}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#2563EB]"
            >
              Iniciar primeira simulação
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="px-6 py-3 font-medium">Módulo</th>
                  <th className="px-4 py-3 font-medium">Descrição</th>
                  <th className="px-4 py-3 font-medium text-right">Ano</th>
                  <th className="px-4 py-3 font-medium text-right">Operação</th>
                  <th className="px-4 py-3 font-medium text-right">Tributos</th>
                  <th className="px-4 py-3 font-medium text-right">Carga</th>
                  <th className="px-4 py-3 font-medium">Data/Hora</th>
                  <th className="px-6 py-3 font-medium text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {simulations.map((sim) => (
                  <tr
                    key={sim.id}
                    className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-6 py-3 font-medium whitespace-nowrap">
                      <span
                        className={
                          sim.tipo === 'Regime Regular'
                            ? 'text-[#2563EB] dark:text-[#60A5FA]'
                            : 'text-[#059669] dark:text-[#34D399]'
                        }
                      >
                        {sim.tipo}
                      </span>
                    </td>
                    <td className="max-w-[240px] truncate px-4 py-3 text-slate-800 dark:text-slate-200">
                      {sim.titulo}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {sim.anoCompetencia}
                      {sim.origemAliquotas && sim.origemAliquotas !== 'oficial' && (
                        <span className="ml-1 text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                          {sim.origemAliquotas === 'estimativa' ? 'est.' : 'inf.'}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {formatCurrency(sim.valorOperacao)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                      {formatCurrency(sim.totalTributos)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {formatPercentPoints(sim.cargaEfetivaPercentual)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {formatDateTimeBr(sim.criadoEm)}
                    </td>
                    <td className="px-6 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onReopenSimulation(sim)}
                          aria-label={`Reabrir simulação ${sim.titulo}`}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                          Reabrir
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSimulation(sim.id)}
                          aria-label={`Excluir simulação ${sim.titulo}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
