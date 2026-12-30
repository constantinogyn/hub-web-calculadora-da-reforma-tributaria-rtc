import {
  ArrowRight,
  Building2,
  Calculator,
  FileCheck2,
  FileText,
  History,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  ALIQUOTAS_ESTIMADAS,
  aliquotasOficiais,
  fonteAliquotas,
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
  const origemAno = oficiais ? 'oficial' : competencyYear === 2027 ? 'fixada' : 'estimativa';
  const progressPercent = Math.round(
    ((competencyYear - 2026) / (2033 - 2026)) * 100
  );

  const engineCards = [
    {
      id: 'regime-regular',
      route: 'regime-regular' as ModuleRoute,
      title: 'Calcular os impostos de uma venda',
      subtitle: 'Regime Regular · CBS, IBS e Imposto Seletivo',
      description:
        'Informe o produto ou serviço, a classificação tributária (cClassTrib) e o valor. O app mostra quanto vai de CBS, IBS e IS e explica a conta passo a passo.',
      repo: 'ReceitaFederal/calculadora-rtc-regime-regular',
      cta: 'Calcular uma venda',
      icon: Calculator,
      iconBg: 'bg-blue-50 text-[#002776] dark:bg-blue-950/60 dark:text-[#8DB4F5]',
      ctaClass:
        'bg-[#002776] text-white hover:bg-[#00379E] dark:bg-[#0B4FB3] dark:hover:bg-[#3E7BE0]',
    },
    {
      id: 'simples-nacional',
      route: 'simples-nacional' as ModuleRoute,
      title: 'Minha empresa é do Simples',
      subtitle: 'Simples Nacional · DAS ou CBS/IBS por fora',
      description:
        'Informe o anexo, o faturamento dos últimos 12 meses (RBT12) e o valor da nota. Compare recolher CBS e IBS dentro do DAS ou por fora, e o crédito do seu cliente.',
      repo: 'ReceitaFederal/calculadora-rtc-simples-nacional',
      cta: 'Simular o Simples',
      icon: Building2,
      iconBg: 'bg-emerald-50 text-[#008A34] dark:bg-emerald-950/60 dark:text-[#4FD488]',
      ctaClass:
        'bg-[#008A34] text-white hover:bg-[#006F2A] dark:bg-[#008A34] dark:hover:bg-[#00A83F]',
    },
    {
      id: 'gerador-danfse',
      route: 'danfse' as ModuleRoute,
      title: 'Tenho o XML de uma NFS-e',
      subtitle: 'Ler a nota e gerar um resumo em PDF',
      description:
        'Envie ou cole o XML da nota de serviço. O app confere CST, cClassTrib e valores de CBS/IBS e gera um PDF auxiliar simplificado (não é a DANFSe oficial).',
      repo: 'ReceitaFederal/calculadora-rtc-gerador-danfse',
      cta: 'Abrir o XML',
      icon: FileText,
      iconBg: 'bg-yellow-100 text-[#715600] dark:bg-yellow-950/60 dark:text-[#FFDF00]',
      ctaClass:
        'bg-[#FFDF00] text-[#002776] hover:bg-[#F2D200] dark:bg-[#FFDF00] dark:text-[#002776] dark:hover:bg-[#FFE94D]',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Boas-vindas */}
      <section className="relative overflow-hidden rounded-2xl bg-[#002776] px-6 py-8 text-white sm:px-8 dark:bg-[#0D1B36]">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rotate-45 rounded-3xl bg-[#FFDF00]/15" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-6 -top-24 h-48 w-48 rounded-full bg-[#009C3B]/35" />
        <div className="relative max-w-3xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#FFDF00]">
            Reforma Tributária do Consumo · EC 132/2023 · LC 214/2025
          </p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Simule CBS, IBS e Imposto Seletivo de forma simples
          </h1>
          <p className="text-sm leading-relaxed text-blue-50/90">
            Escolha abaixo o que você quer fazer. Todo resultado mostra a conta passo a passo e
            avisa quando um número é estimativa. {AVISO_NAO_OFICIAL}
          </p>
        </div>
        <ol className="relative mt-6 grid gap-3 text-sm sm:grid-cols-3">
          {[
            ['1', 'Escolha o ano da operação', 'No topo da tela. Só 2026 está na base oficial da Receita.'],
            ['2', 'Preencha os dados', 'Passe o mouse no "?" para entender cada termo.'],
            ['3', 'Veja o resultado e a conta', 'Exporte em CSV/JSON ou salve a simulação.'],
          ].map(([n, titulo, texto]) => (
            <li key={n} className="flex gap-3 rounded-xl bg-white/8 p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FFDF00] text-sm font-bold text-[#002776]">
                {n}
              </span>
              <span>
                <span className="block font-semibold">{titulo}</span>
                <span className="block text-xs text-blue-100/80">{texto}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      {/* Módulos do simulador */}
      <section aria-labelledby="heading-motores">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 id="heading-motores" className="text-base font-semibold text-slate-900 dark:text-white">
            O que você quer fazer?
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('auditoria')}
            className="text-xs font-medium text-[#002776] hover:underline dark:text-[#8DB4F5] whitespace-nowrap"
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
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-[#0D1B36] dark:hover:border-slate-700"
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
                    className={`mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#002776] ${card.ctaClass}`}
                  >
                    {card.cta}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onNavigate('validador-xml')}
          className="mt-4 flex w-full items-center gap-3 rounded-xl border border-[#009C3B]/30 bg-[#009C3B]/5 px-5 py-4 text-left transition-colors hover:bg-[#009C3B]/10"
        >
          <FileCheck2 className="h-6 w-6 shrink-0 text-[#009C3B]" aria-hidden="true" />
          <span className="flex-1">
            <span className="block text-sm font-semibold text-slate-900 dark:text-white">
              Tenho vários XMLs de notas (NF-e, NFC-e, NFS-e)
            </span>
            <span className="block text-xs text-slate-600 dark:text-slate-300">
              Confira CBS e IBS de todas de uma vez, item por item, com resumo por mês e planilha. Os arquivos não saem do seu computador.
            </span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#009C3B]" aria-hidden="true" />
        </button>
      </section>

      {/* Widget Interativo de Transição Tributária (2026–2033) */}
      <section
        aria-labelledby="heading-transicao"
        className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0D1B36]"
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
              Selecione um ano para ver as alíquotas usadas e sincronizar os simuladores. Só 2026 está na base oficial da Receita.
            </p>
          </div>
          <div className="font-mono text-xs font-semibold tabular-nums text-[#9A7200] dark:text-[#FFDF00]">
            Competência ativa: {competencyYear} · Redução de ICMS/ISS: {activeTransition.reducaoIcmsIssPercentual}%
          </div>
        </div>

        {/* Barra de progresso + botões por ano */}
        <div className="mt-5">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-[#002776] transition-all duration-200 dark:bg-[#3E7BE0]"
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
                      ? 'border-[#002776] bg-[#002776] text-white dark:border-[#3E7BE0] dark:bg-[#3E7BE0]'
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
                <p className="text-xs text-amber-800 dark:text-amber-300">{fonteAliquotas(competencyYear)}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:col-span-6">
            <div className="border-t border-slate-200 pt-2.5 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">CBS (Federal)</div>
              <div className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0B4FB3] dark:text-[#8DB4F5]">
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
                  : 'Começa em março de 2027'}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Painel de Simulações Recentes (LocalStorage) */}
      <section
        aria-labelledby="heading-simulacoes"
        className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0D1B36]"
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
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#002776] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00379E] dark:bg-[#3E7BE0] dark:hover:bg-[#0B4FB3]"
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
                            ? 'text-[#0B4FB3] dark:text-[#8DB4F5]'
                            : 'text-[#008A34] dark:text-[#4FD488]'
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
                          {sim.origemAliquotas === 'estimativa' ? 'est.' : sim.origemAliquotas === 'fixada' ? 'fix.' : 'inf.'}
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
