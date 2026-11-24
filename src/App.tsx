import { useCallback, useEffect, useState } from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { Topbar } from './components/layout/Topbar';
import { AuditView } from './components/views/AuditView';
import { DanfseView } from './components/views/DanfseView';
import { OverviewView } from './components/views/OverviewView';
import { RegimeRegularView } from './components/views/RegimeRegularView';
import { SimplesNacionalView } from './components/views/SimplesNacionalView';
import { XmlValidatorPanel } from './components/views/XmlValidatorPanel';
import type {
  CompetencyYear,
  HealthResponse,
  ModuleRoute,
  RegimeRegularRequest,
  SavedSimulation,
  SimplesNacionalRequest,
} from './engines/types';
import { fetchHealth } from './utils/api';
import {
  loadSavedTheme,
  loadSimulations,
  saveSimulationList,
  saveTheme,
} from './utils/storage';

export default function App() {
  const [activeRoute, setActiveRoute] = useState<ModuleRoute>('visao-geral');
  const [competencyYear, setCompetencyYear] = useState<CompetencyYear>(2026);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadSavedTheme());
  const [health, setHealth] = useState<HealthResponse | null>(null);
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
    try {
      const data = await fetchHealth();
      setHealth(data);
    } catch {
      // Keep previous health state if request fails transiently
    }
  }, []);

  useEffect(() => {
    void refreshHealth();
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
              <div className="border-b border-slate-200 pb-5 dark:border-slate-800">
                <p className="font-mono text-xs text-[#2563EB] dark:text-[#60A5FA]">
                  ReceitaFederal/calculadora-rtc-regime-regular · Validação Documental
                </p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Validador de Documentos Fiscais XML (RTC)
                </h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Inspecione tags &lt;IBSCBS&gt;, códigos CST/cClassTrib e conferência matemática de CBS e IBS em NF-e, NFC-e e NFS-e.
                </p>
              </div>
              <XmlValidatorPanel />
            </div>
          )}

          {activeRoute === 'auditoria' && (
            <AuditView health={health} onRefreshHealth={refreshHealth} />
          )}
        </main>

        <footer className="no-print border-t border-slate-200 bg-white px-4 py-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-400 sm:px-6">
          <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2">
            <span>
              Hub Calculadora RTC · Baseado nos repositórios oficiais da Receita Federal do Brasil e Serpro (Portaria Cotec nº 342/2026)
            </span>
            <button
              type="button"
              onClick={() => setActiveRoute('auditoria')}
              className="font-medium text-slate-700 hover:underline dark:text-slate-300"
            >
              Licença MIT · Verificar Integridade
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
