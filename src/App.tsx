import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { AuditView } from './components/views/AuditView';
import { OverviewView } from './components/views/OverviewView';
import type {
  CompetencyYear,
  HealthResponse,
  ModuleRoute,
  RegimeRegularRequest,
  SavedSimulation,
  SimplesNacionalRequest,
  VerificacaoAtualizacoes,
} from './engines/types';
import { fetchAtualizacoes, fetchHealth } from './utils/api';
import { AvisoAtualizacao } from './components/shared/AvisoAtualizacao';
import { AVISO_NAO_OFICIAL } from './engines/referencias';
import { ViewHeader } from './components/shared/ViewHeader';
import {
  loadSavedTheme,
  loadSimulations,
  saveSimulationList,
  saveTheme,
} from './utils/storage';

// Telas carregadas sob demanda: cada uma vira um arquivo separado no build.
const RegimeRegularView = lazy(() =>
  import('./components/regime-regular/RegimeRegularView').then((m) => ({ default: m.RegimeRegularView }))
);
const SimplesNacionalView = lazy(() =>
  import('./components/simples-nacional/SimplesNacionalView').then((m) => ({ default: m.SimplesNacionalView }))
);
const DanfseView = lazy(() =>
  import('./components/danfse/DanfseView').then((m) => ({ default: m.DanfseView }))
);
const XmlValidatorPanel = lazy(() =>
  import('./components/views/XmlValidatorPanel').then((m) => ({ default: m.XmlValidatorPanel }))
);

export default function App() {
  const [activeRoute, setActiveRoute] = useState<ModuleRoute>('visao-geral');
  const [competencyYear, setCompetencyYear] = useState<CompetencyYear>(2026);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadSavedTheme());
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [atualizacoes, setAtualizacoes] = useState<VerificacaoAtualizacoes | null>(null);
  const [avisoAtualizacaoFechado, setAvisoAtualizacaoFechado] = useState(false);
  const [simulations, setSimulations] = useState<SavedSimulation[]>(() => loadSimulations());

  const [reopenedRegimeRegular, setReopenedRegimeRegular] =
    useState<RegimeRegularRequest | null>(null);
  const [reopenedSimples, setReopenedSimples] =
    useState<SimplesNacionalRequest | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeRoute]);

  const refreshHealth = useCallback(async () => {
    const data = await fetchHealth();
    setHealth(data);
  }, []);

  useEffect(() => {
    // Na carga inicial, uma falha só deixa o indicador sem resposta; a tela
    // "Fontes e versões" mostra o erro quando o usuário roda os autotestes.
    refreshHealth().catch(() => undefined);
    // Só avisa se há versão nova dos dados oficiais; nunca altera os dados.
    fetchAtualizacoes()
      .then(setAtualizacoes)
      .catch(() => undefined);
  }, [refreshHealth]);

  const handleSaveSimulation = (sim: SavedSimulation) => {
    setSimulations((prev) => {
      const next = [sim, ...prev].slice(0, 20);
      saveSimulationList(next);
      return next;
    });
  };

  const handleDeleteSimulation = (id: string) => {
    setSimulations((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveSimulationList(next);
      return next;
    });
  };

  const handleClearSimulations = () => {
    setSimulations([]);
    saveSimulationList([]);
  };

  const handleReopenSimulation = (sim: SavedSimulation) => {
    setCompetencyYear(sim.anoCompetencia);
    if (sim.tipo === 'Regime Regular') {
      setReopenedRegimeRegular(sim.payload as RegimeRegularRequest);
      setActiveRoute('regime-regular');
    } else {
      setReopenedSimples(sim.payload as SimplesNacionalRequest);
      setActiveRoute('simples-nacional');
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      <Sidebar
        activeRoute={activeRoute}
        onSelectRoute={setActiveRoute}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          activeRoute={activeRoute}
          competencyYear={competencyYear}
          onChangeYear={setCompetencyYear}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          health={health}
          onOpenAudit={() => setActiveRoute('auditoria')}
        />

        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {!avisoAtualizacaoFechado && activeRoute !== 'auditoria' && (
            <AvisoAtualizacao
              verificacao={atualizacoes}
              onFechar={() => setAvisoAtualizacaoFechado(true)}
              onVerDetalhes={() => setActiveRoute('auditoria')}
            />
          )}
          <Suspense
            fallback={<p className="py-10 text-center text-sm text-slate-500">Carregando…</p>}
          >
          {activeRoute === 'visao-geral' && (
            <OverviewView
              competencyYear={competencyYear}
              onChangeYear={setCompetencyYear}
              onNavigate={setActiveRoute}
              health={health}
              simulations={simulations}
              onReopenSimulation={handleReopenSimulation}
              onDeleteSimulation={handleDeleteSimulation}
              onClearSimulations={handleClearSimulations}
            />
          )}

          {activeRoute === 'regime-regular' && (
            <RegimeRegularView
              competencyYear={competencyYear}
              initialPayload={reopenedRegimeRegular}
              onSaveSimulation={handleSaveSimulation}
            />
          )}

          {activeRoute === 'simples-nacional' && (
            <SimplesNacionalView
              competencyYear={competencyYear}
              initialPayload={reopenedSimples}
              onSaveSimulation={handleSaveSimulation}
            />
          )}

          {activeRoute === 'danfse' && <DanfseView />}

          {activeRoute === 'validador-xml' && (
            <div className="space-y-6">
              <ViewHeader
                titulo="Validador de XML (CBS/IBS)"
                descricao="Confere as tags <IBSCBS>, os códigos CST/cClassTrib contra a tabela oficial e a conta base × alíquota em NF-e, NFC-e e NFS-e. Não substitui o validador da SEFAZ ou do ambiente nacional."
                referenciaId="regime-regular"
              />
              <XmlValidatorPanel />
            </div>
          )}

          {activeRoute === 'auditoria' && (
            <AuditView health={health} onRefreshHealth={refreshHealth} atualizacoes={atualizacoes} />
          )}
          </Suspense>
        </main>

        <footer className="no-print border-t border-slate-200 bg-white px-4 py-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-400 sm:px-6">
          <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2">
            <span>{AVISO_NAO_OFICIAL}</span>
            <button
              type="button"
              onClick={() => setActiveRoute('auditoria')}
              className="font-medium text-slate-700 hover:underline dark:text-slate-300"
            >
              Fontes e versões
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
