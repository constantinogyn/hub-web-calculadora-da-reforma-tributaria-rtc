import { useMemo, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { buscarClassificacao, searchClassTrib, type ClassificacaoOficial } from '../../engines/classificacao';
import { Ajuda } from '../shared/Ajuda';

interface ClassTribPickerProps {
  id: string;
  valor: string;
  aberto: boolean;
  onToggle: () => void;
  onSelect: (classificacao: ClassificacaoOficial) => void;
}

/** Seletor com busca na tabela oficial de cClassTrib (173 códigos). */
export function ClassTribPicker({ id, valor, aberto, onToggle, onSelect }: ClassTribPickerProps) {
  const [busca, setBusca] = useState('');
  const atual = buscarClassificacao(valor);
  const filtradas = useMemo(() => searchClassTrib(busca), [busca]);

  return (
    <div className="relative sm:col-span-8">
      <label htmlFor={id} className="block text-xs font-medium text-slate-700 dark:text-slate-300">
        Classificação Tributária (cClassTrib)
        <Ajuda termo="cClassTrib" />
      </label>
      <button
        id={id}
        type="button"
        aria-expanded={aberto}
        onClick={() => {
          setBusca('');
          onToggle();
        }}
        className="mt-1 flex w-full items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-left text-sm text-slate-900 hover:border-slate-400 focus:border-[#002776] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
      >
        <span className="truncate">
          <span className="font-mono font-semibold text-[#0B4FB3] dark:text-[#8DB4F5]">{valor}</span>
          <span className="mx-1.5 text-slate-400">·</span>
          <span>{atual ? atual.descricao : 'Código não encontrado na tabela oficial'}</span>
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
      </button>

      {aberto && (
        <div className="absolute left-0 right-0 z-20 mt-1.5 rounded-xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-[#0D1B36]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por código, CST ou descrição (ex.: educação, 200028)"
              aria-label="Filtrar classificação tributária"
              autoFocus
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-[#002776] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <ul className="mt-1.5 max-h-56 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
            {filtradas.map((ct) => (
              <li key={ct.codigo}>
                <button
                  type="button"
                  onClick={() => onSelect(ct)}
                  className="flex w-full flex-col px-2.5 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-[#0B4FB3] dark:text-[#8DB4F5]">
                      {ct.codigo} · {ct.tipoAliquota}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">CST {ct.cst}</span>
                  </div>
                  <span className="mt-0.5 text-xs text-slate-800 dark:text-slate-200">{ct.descricao}</span>
                </button>
              </li>
            ))}
            {filtradas.length === 0 && (
              <li className="px-3 py-4 text-center text-xs text-slate-500">Nenhuma classificação encontrada.</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
