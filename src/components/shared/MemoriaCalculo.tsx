import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { MemoriaCalculoPasso } from '../../engines/types';
import { formatCurrency } from '../../utils/formatters';

interface MemoriaCalculoProps {
  passos: MemoriaCalculoPasso[];
  subtitulo: string;
  titulo?: string;
}

/** Acordeão com a memória de cálculo e a fundamentação de cada passo. */
export function MemoriaCalculo({
  passos,
  subtitulo,
  titulo = 'Memória de Cálculo e Fundamentação Legal',
}: MemoriaCalculoProps) {
  const [aberto, setAberto] = useState(true);
  return (
    <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0D1B36]">
      <button
        type="button"
        aria-expanded={aberto}
        onClick={() => setAberto((v) => !v)}
        className="flex w-full items-center justify-between px-6 py-4 text-left"
      >
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{titulo}</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {passos.length} demonstrações · {subtitulo}
          </p>
        </div>
        {aberto ? (
          <ChevronUp className="h-4 w-4 text-slate-500" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
        )}
      </button>

      {aberto && (
        <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto border-t border-slate-100 px-6 py-3 dark:divide-slate-800 dark:border-slate-800">
          {passos.map((passo, i) => (
            <div key={`${passo.tributo}-${i}`} className="py-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900 dark:text-white">
                  {passo.tributo}
                  {passo.itemDescricao ? (
                    <span className="font-normal text-slate-500 dark:text-slate-400"> · {passo.itemDescricao}</span>
                  ) : null}
                </span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatCurrency(passo.valor)}
                </span>
              </div>
              <p className="mt-1 font-mono text-[11px] text-slate-600 dark:text-slate-300">{passo.formula}</p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{passo.fundamentacaoLegal}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
