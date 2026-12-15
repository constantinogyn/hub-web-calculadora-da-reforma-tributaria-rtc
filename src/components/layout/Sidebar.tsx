import {
  Building2,
  Calculator,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  FileText,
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
    label: 'Início',
    subtitle: 'O que você quer fazer?',
    icon: LayoutDashboard,
    accentClass: 'text-[#FFDF00]',
  },
  {
    id: 'regime-regular',
    label: 'Regime Regular',
    subtitle: 'Impostos de uma venda',
    icon: Calculator,
    accentClass: 'text-[#FFDF00]',
  },
  {
    id: 'simples-nacional',
    label: 'Simples Nacional',
    subtitle: 'Empresas do Simples (DAS)',
    icon: Building2,
    accentClass: 'text-[#FFDF00]',
  },
  {
    id: 'danfse',
    label: 'Resumo da NFS-e',
    subtitle: 'Ler XML da nota e gerar PDF',
    icon: FileText,
    accentClass: 'text-[#FFDF00]',
  },
];

const UTILITY_ITEMS: NavItem[] = [
  {
    id: 'validador-xml',
    label: 'Conferir notas (XML)',
    subtitle: 'CBS/IBS de várias notas de uma vez',
    icon: FileCheck2,
    accentClass: 'text-[#FFDF00]',
  },
  {
    id: 'auditoria',
    label: 'Fontes e Versões',
    subtitle: 'O que é oficial e o que é estimativa',
    icon: ShieldCheck,
    accentClass: 'text-[#FFDF00]',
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
              className={`group relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFDF00] ${
                isActive
                  ? 'bg-white/12 text-white before:absolute before:inset-y-1.5 before:left-0 before:w-1 before:rounded-full before:bg-[#FFDF00]'
                  : 'text-blue-50/85 hover:bg-white/8 hover:text-white'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? item.accentClass : 'text-blue-200/80 group-hover:text-white'
                }`}
                aria-hidden="true"
              />
              {(!collapsed || isMobile) && (
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold leading-tight whitespace-nowrap">
                    {item.label}
                  </div>
                  <div className="truncate text-[11px] text-blue-100/70">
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
    <div className="flex h-full flex-col bg-[#002776] text-white dark:bg-[#0D1B36]">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <button
          type="button"
          onClick={() => handleNavClick('visao-geral')}
          className="flex min-w-0 items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFDF00]"
        >
          <LogoSimulador />
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="truncate text-sm font-bold tracking-tight text-white whitespace-nowrap">
                Simulador RTC
              </div>
              <div className="truncate text-[11px] font-medium text-[#FFDF00] whitespace-nowrap">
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
            className="flex h-9 w-9 items-center justify-center rounded-lg text-blue-100 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-blue-100 hover:bg-white/10 hover:text-white"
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
          <div className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-blue-200/70">
            Simuladores
          </div>
        )}
        {renderNavList(PRIMARY_ITEMS, isMobile)}

        <div className="my-4 border-t border-white/10" />

        {(!collapsed || isMobile) && (
          <div className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-blue-200/70">
            Conferência e Transparência
          </div>
        )}
        {renderNavList(UTILITY_ITEMS, isMobile)}
      </nav>

      {(!collapsed || isMobile) && (
        <div className="border-t border-white/10 px-4 py-3 text-xs text-blue-100/75">
          <p className="font-medium text-white">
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
        className={`no-print hidden shrink-0 bg-[#002776] transition-[width] duration-200 dark:bg-[#0D1B36] lg:block ${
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

/**
 * Marca do simulador: quadrado verde com losango amarelo e círculo azul,
 * inspirada nas cores nacionais (não é o brasão nem marca de órgão público).
 */
function LogoSimulador() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#009C3B" />
      <path d="M16 5 L28 16 L16 27 L4 16 Z" fill="#FFDF00" />
      <circle cx="16" cy="16" r="6" fill="#002776" />
    </svg>
  );
}
