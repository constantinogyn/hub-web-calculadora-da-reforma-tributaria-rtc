import type { OrigemAliquotas } from '../../engines/types';

const ESTILOS: Record<OrigemAliquotas, { texto: string; classe: string; titulo: string }> = {
  oficial: {
    texto: 'Alíquotas oficiais',
    classe:
      'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300',
    titulo: 'Alíquotas da base de dados oficial da Receita Federal para o ano.',
  },
  fixada: {
    texto: 'Fixada pelo Senado',
    classe:
      'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300',
    titulo: 'Alíquotas de 2027 já definidas, mas ainda fora da base de dados da Receita Federal.',
  },
  estimativa: {
    texto: 'ESTIMATIVA',
    classe:
      'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-300',
    titulo: 'Não há alíquota oficial publicada para o ano: o valor é uma estimativa do app.',
  },
  informada: {
    texto: 'Informada pelo usuário',
    classe:
      'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300',
    titulo: 'Cálculo simulado com alíquotas digitadas pelo usuário.',
  },
};

export function OrigemBadge({ origem }: { origem: OrigemAliquotas }) {
  const estilo = ESTILOS[origem];
  return (
    <span
      title={estilo.titulo}
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${estilo.classe}`}
    >
      {estilo.texto}
    </span>
  );
}

export function rotuloOrigem(origem: OrigemAliquotas): string {
  return ESTILOS[origem].texto;
}
