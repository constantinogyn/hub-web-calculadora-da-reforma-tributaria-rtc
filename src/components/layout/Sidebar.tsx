import {
  Building2,
  Calculator,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  FileText,
  Landmark,
  LayoutDashboard,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { ModuleRoute } from '../../engines/types';

interface SidebarProps {
  activeRoute: ModuleRoute;
  onSelectRoute: (route: ModuleRoute) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: ModuleRoute;
  label: string;
  subtitle: string;
  icon: typeof LayoutDashboard;
  accentClass: string;
}

const PRIMARY_ITEMS: NavItem[] = [
  {
    id: 'visao-geral',
    label: 'Visão Geral',
    subtitle: 'Painel Unificado',
    icon: LayoutDashboard,
    accentClass: 'text-[#1E3A8A] dark:text-[#3B82F6]',
  },
  {
    id: 'regime-regular',
    label: 'Regime Regular',
    subtitle: 'CBS, IBS e IS',
    icon: Calculator,
    accentClass: 'text-[#2563EB] dark:text-[#60A5FA]',
  },
  {
    id: 'simples-nacional',
    label: 'Simples Nacional',
    subtitle: 'CBS e IBS · DAS',
    icon: Building2,
    accentClass: 'text-[#059669] dark:text-[#34D399]',
  },
  {
    id: 'danfse',
    label: 'Resumo da NFS-e',
    subtitle: 'XML para PDF (não oficial)',
    icon: FileText,
    accentClass: 'text-[#7C3AED] dark:text-[#A78BFA]',
  },
];

const UTILITY_ITEMS: NavItem[] = [
  {
    id: 'validador-xml',
    label: 'Validador XML',
    subtitle: 'Conferência simplificada',
    icon: FileCheck2,
    accentClass: 'text-[#2563EB] dark:text-[#60A5FA]',
  },
  {
    id: 'auditoria',
    label: 'Fontes e Versões',
    subtitle: 'Origem dos dados e autotestes',
    icon: ShieldCheck,
    accentClass: 'text-[#D97706] dark:text-[#FBBF24]',
  },
];

export function Sidebar({
  activeRoute,
  onSelectRoute,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleNavClick = (route: ModuleRoute) => {
    onSelectRoute(route);
    onCloseMobile();
  };

  const renderNavList = (items: NavItem[], isMobile = false) => (
    <ul className="space-y-1">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = activeRoute === item.id;
        return (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={isActive ? 'page' : undefined}
              title={collapsed && !isMobile ? item.label : undefined}
              className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] dark:focus-visible:outline-[#3B82F6] ${
                isActive
                  ? 'bg-[#1E3A8A]/8 text-[#1E3A8A] dark:bg-[#3B82F6]/15 dark:text-blue-200'
                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? item.accentClass : 'text-slate-500 group-hover:text-slate-700 dark:text-slate-400 dark:group-hover:text-slate-200'
                }`}
                aria-hidden="true"
              />
              {(!collapsed || isMobile) && (
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold leading-tight whitespace-nowrap">
                    {item.label}
                  </div>
                  <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {item.subtitle}
                  </div>
                </div>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );

  const sidebarContent = (isMobile: boolean) => (
    <div className="flex h-full flex-col bg-white dark:bg-[#111827]">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
        <button
          type="button"
          onClick={() => handleNavClick('visao-geral')}
          className="flex min-w-0 items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1E3A8A] text-white dark:bg-[#3B82F6]">
            <Landmark className="h-4 w-4" aria-hidden="true" />
          </span>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                Simulador RTC
              </div>
              <div className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                Não oficial · reforma tributária
              </div>
            </div>
          )}
        </button>

        {isMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Fechar menu de navegação"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      <nav aria-label="Navegação principal" className="flex-1 overflow-y-auto px-3 py-4">
        {(!collapsed || isMobile) && (
          <div className="mb-2 px-3 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Simuladores
          </div>
        )}
        {renderNavList(PRIMARY_ITEMS, isMobile)}

        <div className="my-4 border-t border-slate-200 dark:border-slate-800" />

        {(!collapsed || isMobile) && (
          <div className="mb-2 px-3 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Conferência e Transparência
          </div>
        )}
        {renderNavList(UTILITY_ITEMS, isMobile)}
      </nav>

      {(!collapsed || isMobile) && (
        <div className="border-t border-slate-200 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <p className="font-medium text-slate-700 dark:text-slate-300">
            Simulador independente
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed">
            Sem vínculo com a Receita Federal. Dados de referência dos repositórios públicos da RFB (licença MIT).
          </p>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`no-print hidden shrink-0 border-r border-slate-200 transition-[width] duration-200 dark:border-slate-800 lg:block ${
          collapsed ? 'w-[72px]' : 'w-[260px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent(false)}</div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Menu principal">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
          />
          <div className="relative z-10 w-[272px] max-w-[85vw] border-r border-slate-200 shadow-xl dark:border-slate-800">
            {sidebarContent(true)}
          </div>
        </div>
      )}
    </>
  );
}
