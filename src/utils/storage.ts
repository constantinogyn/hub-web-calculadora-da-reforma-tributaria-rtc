import type { SavedSimulation } from '../engines/types';

// v2: as simulações salvas pela versão anterior usavam regras e alíquotas
// diferentes (por exemplo, IBS 2026 de 0,05% + 0,05%) e não são reaproveitadas.
const SIMULATIONS_KEY = 'hub_rtc_simulacoes_v2';
const THEME_KEY = 'hub_rtc_theme_v1';

export function loadSimulations(): SavedSimulation[] {
  try {
    const raw = window.localStorage.getItem(SIMULATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSimulationList(list: SavedSimulation[]): void {
  try {
    window.localStorage.setItem(SIMULATIONS_KEY, JSON.stringify(list.slice(0, 20)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedTheme(): 'light' | 'dark' {
  try {
    const stored = window.localStorage.getItem(THEME_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {
    // Ignore
  }
  return 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}
