import type { SavedSimulation } from '../engines/types';

const SIMULATIONS_KEY = 'hub_rtc_simulacoes_v1';
const THEME_KEY = 'hub_rtc_theme_v1';

const SEED_SIMULATIONS: SavedSimulation[] = [
  {
    id: 'seed-reg-2026',
    tipo: 'Regime Regular',
    titulo: 'Servidor Rack 2U · SP → SP',
    anoCompetencia: 2026,
    valorOperacao: 10000,
    totalTributos: 100,
    cargaEfetivaPercentual: 1.0,
    criadoEm: '2026-11-23T14:15:00.000Z',
    payload: {
      anoCompetencia: 2026,
      dataFatoGerador: '2026-11-23',
      tipoOperacao: 'venda',
      ufOrigem: 'SP',
      ufDestino: 'SP',
      municipioDestino: 'São Paulo',
      itens: [
        {
          id: 'item-1',
          descricao: 'Servidor Rack Enterprise 2U',
          ncmNbs: '8471.30.12',
          cst: '000',
          cClassTrib: '000001',
          quantidade: 1,
          valorUnitario: 10000,
          desconto: 0,
        },
      ],
    },
  },
  {
    id: 'seed-sn-2027',
    tipo: 'Simples Nacional',
    titulo: 'Anexo III · RBT12 R$ 600k (Híbrido)',
    anoCompetencia: 2027,
    valorOperacao: 25000,
    totalTributos: 3574.16,
    cargaEfetivaPercentual: 14.3,
    criadoEm: '2026-11-23T15:05:00.000Z',
    payload: {
      anoCompetencia: 2027,
      anexo: 'III',
      rbt12: 600000,
      valorOperacao: 25000,
      modalidade: 'por_fora',
      ufDestino: 'SP',
      cClassTrib: '000002',
    },
  },
];

export function loadSimulations(): SavedSimulation[] {
  try {
    const raw = window.localStorage.getItem(SIMULATIONS_KEY);
    if (!raw) {
      window.localStorage.setItem(SIMULATIONS_KEY, JSON.stringify(SEED_SIMULATIONS));
      return SEED_SIMULATIONS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return SEED_SIMULATIONS;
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
