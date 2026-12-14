import { AlertTriangle, Info } from 'lucide-react';
import type { AvisoCalculo } from '../../engines/types';

/** Lista de avisos do cálculo: estimativas, valores informados e limitações. */
export function AvisosCalculo({ avisos }: { avisos: AvisoCalculo[] }) {
  if (avisos.length === 0) return null;
  return (
    <ul className="mt-4 space-y-2" aria-label="Avisos sobre o cálculo">
      {avisos.map((aviso, i) => {
        const estimativa = aviso.tipo === 'estimativa';
        const Icone = estimativa ? AlertTriangle : Info;
        return (
          <li
            key={`${aviso.tipo}-${i}`}
            className={`flex gap-2 rounded-lg border px-3 py-2 text-xs ${
              estimativa
                ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200'
                : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            <Icone className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{aviso.mensagem}</span>
          </li>
        );
      })}
    </ul>
  );
}
