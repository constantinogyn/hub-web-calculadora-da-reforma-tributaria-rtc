import type { ReactNode } from 'react';
import { commitCurto, referencia, type ReferenciaOficial } from '../../engines/referencias';

interface ViewHeaderProps {
  titulo: string;
  descricao: ReactNode;
  /** Repositório oficial usado como referência (mostra tag e commit reais). */
  referenciaId?: ReferenciaOficial['id'];
  /** Texto alternativo para a linha superior. */
  rotulo?: string;
  children?: ReactNode;
}

export function ViewHeader({ titulo, descricao, referenciaId, rotulo, children }: ViewHeaderProps) {
  const ref = referenciaId ? referencia(referenciaId) : null;
  return (
    <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-end">
      <div>
        <p className="font-mono text-xs text-[#0B4FB3] dark:text-[#8DB4F5]">
          {rotulo ??
            (ref
              ? `Referência: ${ref.repositorio} · tag ${ref.tag} · commit ${commitCurto(ref.commit)}`
              : '')}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{titulo}</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{descricao}</p>
      </div>
      {children}
    </div>
  );
}
