/**
 * Fonte única de versões, commits e avisos de transparência.
 *
 * Este app é uma REIMPLEMENTAÇÃO INDEPENDENTE em TypeScript. Ele não executa
 * os motores oficiais da Receita Federal (Java e Go) nem é publicado por ela.
 * Os repositórios abaixo foram usados como referência de regras e de dados
 * (tabela de classificações tributárias e alíquotas de 2026), e cada versão
 * foi conferida manualmente no GitHub na data indicada.
 */

export const DATA_CONFERENCIA_REFERENCIAS = '2026-12-14';

export interface ReferenciaOficial {
  id: 'regime-regular' | 'simples-nacional' | 'gerador-danfse';
  nome: string;
  repositorio: string;
  url: string;
  linguagem: string;
  tag: string;
  commit: string;
  /** Como o app usa o repositório. */
  usoNoApp: string;
}

export const REFERENCIAS_OFICIAIS: readonly ReferenciaOficial[] = [
  {
    id: 'regime-regular',
    nome: 'Calculadora RTC — Regime Regular (CBS, IBS e IS)',
    repositorio: 'ReceitaFederal/calculadora-rtc-regime-regular',
    url: 'https://github.com/ReceitaFederal/calculadora-rtc-regime-regular',
    linguagem: 'Java (Spring Boot) + SQLite/Flyway',
    tag: '1.7.3',
    commit: '354241487cc78173aa4836084b4a29c4da29d353',
    usoNoApp:
      'Dados de referência: tabela de cClassTrib, CST, reduções e alíquotas de 2026 (migrações flyway/sql até V0074). ' +
      'Regras de cálculo e de arredondamento (ADR003) reimplementadas em TypeScript.',
  },
  {
    id: 'simples-nacional',
    nome: 'Calculadora RTC — Simples Nacional (CBS e IBS)',
    repositorio: 'ReceitaFederal/calculadora-rtc-simples-nacional',
    url: 'https://github.com/ReceitaFederal/calculadora-rtc-simples-nacional',
    linguagem: 'Java (Spring Boot) + SQLite/Flyway',
    tag: '1.0.2',
    commit: 'f90b6525e6d5823e784baecfc6fef0ad2f04b74f',
    usoNoApp:
      'Referência da fórmula oficial (valor = base × alíquota efetiva pCBSSN/pIBSSN publicada pelo PGDAS) e da política de arredondamento.',
  },
  {
    id: 'gerador-danfse',
    nome: 'Gerador de DANFSe (XML → PDF)',
    repositorio: 'ReceitaFederal/calculadora-rtc-gerador-danfse',
    url: 'https://github.com/ReceitaFederal/calculadora-rtc-gerador-danfse',
    linguagem: 'Go',
    tag: '1.0.0',
    commit: '8d79e6b2f7fad6375340afcb51c85ed370c64a14',
    usoNoApp:
      'Apenas referência. O PDF deste app é um documento auxiliar simplificado, gerado com pdf-lib, e NÃO segue o leiaute oficial da DANFSe.',
  },
] as const;

export function referencia(id: ReferenciaOficial['id']): ReferenciaOficial {
  const ref = REFERENCIAS_OFICIAIS.find((r) => r.id === id);
  if (!ref) throw new Error(`Referência desconhecida: ${id}`);
  return ref;
}

export function commitCurto(commit: string): string {
  return commit.slice(0, 7);
}

export const NOME_APP = 'Simulador RTC (não oficial)';

export const AVISO_NAO_OFICIAL =
  'Simulador independente, sem vínculo com a Receita Federal. Os resultados não substituem os motores oficiais nem a legislação.';

export const POLITICA_ARREDONDAMENTO =
  'HALF_EVEN (ABNT NBR 5891), conta decimal exata; valores com 2 casas e alíquotas com até 4 casas, como na ADR003 do motor oficial';

export const AVISO_PDF_DANFSE =
  'Documento auxiliar SIMPLIFICADO gerado por simulador independente. NÃO segue o leiaute oficial da DANFSe e não tem valor fiscal.';
