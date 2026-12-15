import { AlertTriangle, Calendar, CheckCircle2, Menu, Moon, Sun } from 'lucide-react';
import { TRANSITION_YEARS } from '../../engines/transicao';
import { Ajuda } from '../shared/Ajuda';
import type { CompetencyYear, HealthResponse, ModuleRoute } from '../../engines/types';

interface TopbarProps {
  activeRoute: ModuleRoute;
  competencyYear: CompetencyYear;
  onChangeYear: (year: CompetencyYear) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenMobileMenu: () => void;
  health: HealthResponse | null;
  onOpenAudit: () => void;
}

const ROUTE_LABELS: Record<ModuleRoute, string> = {
  'visao-geral': 'Início',
  'regime-regular': 'Regime Regular (CBS, IBS e IS)',
  'simples-nacional': 'Simples Nacional',
  danfse: 'Resumo da NFS-e (PDF não oficial)',
  'validador-xml': 'Conferir notas fiscais (XML)',
  auditoria: 'Fontes e Versões',
};

export function Topbar({
  activeRoute,
  competencyYear,
  onChangeYear,
  theme,
  onToggleTheme,
  onOpenMobileMenu,
  health,
  onOpenAudit,
}: TopbarProps) {
  const testesOk = health?.autotestes.filter((a) => a.status === 'ok').length ?? 0;
  const totalTestes = health?.autotestes.length ?? 0;
  const todosOk = health !== null && testesOk === totalTestes;

  return (
    <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm dark:border-slate-800 dark:bg-[#0D1B36]/95 sm:px-6">
      {/* Faixa com as cores nacionais */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 flex h-1">
        <span className="flex-1 bg-[#009C3B]" />
        <span className="flex-1 bg-[#FFDF00]" />
        <span className="flex-1 bg-[#002776]" />
      </div>
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Abrir menu de navegação"
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
          <span className="hidden font-medium text-slate-500 dark:text-slate-400 sm:inline whitespace-nowrap">
            Simulador RTC
          </span>
          <span className="hidden text-slate-400 dark:text-slate-600 sm:inline" aria-hidden="true">
            /
          </span>
          <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
            {ROUTE_LABELS[activeRoute]}
          </span>
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {/* Seletor de Ano de Competência (2026–2033) */}
        <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-800 dark:bg-slate-900">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
          <label
            htmlFor="global-competency-year"
            className="hidden text-xs font-medium text-slate-600 dark:text-slate-300 md:inline whitespace-nowrap"
          >
            Ano da operação
          </label>
          <span className="hidden md:inline-flex"><Ajuda termo="anoOperacao" /></span>
          <select
            id="global-competency-year"
            aria-label="Ano de Competência da Reforma Tributária"
            value={competencyYear}
            onChange={(e) => onChangeYear(Number(e.target.value) as CompetencyYear)}
            className="bg-transparent font-mono text-xs font-semibold tabular-nums text-slate-900 focus:outline-none dark:text-slate-100"
          >
            {TRANSITION_YEARS.map((yr) => (
              <option key={yr} value={yr} className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100">
                {yr}
              </option>
            ))}
          </select>
        </div>

        {/* Resultado dos autotestes do servidor (link para Fontes e Versões) */}
        <button
          type="button"
          onClick={onOpenAudit}
          className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#002776] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 md:inline-flex whitespace-nowrap shrink-0"
        >
          {todosOk ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          )}
          <span className="tabular-nums">
            {health ? `Autotestes: ${testesOk}/${totalTestes} ok` : 'Autotestes indisponíveis'}
          </span>
        </button>

        {/* Alternador de tema Light/Dark */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#002776] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4 text-slate-700" aria-hidden="true" />
          )}
        </button>
      </div>
    </header>
  );
}
