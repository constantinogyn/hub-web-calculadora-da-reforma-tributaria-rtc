import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { CST_OPTIONS, FONTE_CATALOGO, buscarClassificacao } from '../../engines/classificacao';
import type { RegimeRegularItemInput, RegimeRegularRequest } from '../../engines/types';
import { CARD_CLASS } from '../shared/ui';
import { ClassTribPicker } from './ClassTribPicker';
import { Ajuda } from '../shared/Ajuda';

const ITEM_INPUT =
  'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#002776] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';
const ITEM_INPUT_MONO = `${ITEM_INPUT} font-mono tabular-nums`;
const ITEM_LABEL = 'block text-xs font-medium text-slate-700 dark:text-slate-300';

interface ItensFormProps {
  form: RegimeRegularRequest;
  setForm: (updater: (prev: RegimeRegularRequest) => RegimeRegularRequest) => void;
}

export function novoItem(indice: number): RegimeRegularItemInput {
  return {
    id: `item-${Date.now()}-${indice}`,
    descricao: `Produto ou serviço ${indice}`,
    ncmNbs: '',
    cst: '000',
    cClassTrib: '000001',
    quantidade: 1,
    valorUnitario: 1000,
    desconto: 0,
  };
}

export function ItensForm({ form, setForm }: ItensFormProps) {
  const [pickerAberto, setPickerAberto] = useState<string | null>(null);
  const permiteIs = form.anoCompetencia >= 2027;

  const atualizar = (id: string, patch: Partial<RegimeRegularItemInput>) =>
    setForm((prev) => ({
      ...prev,
      itens: prev.itens.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));

  const remover = (id: string) =>
    setForm((prev) => (prev.itens.length <= 1 ? prev : { ...prev, itens: prev.itens.filter((i) => i.id !== id) }));

  const numero = (texto: string) => Math.max(0, Number(texto));

  return (
    <section className={CARD_CLASS}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            2. Itens, NCM/NBS e Classificação Tributária (cClassTrib)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Tabela oficial de cClassTrib ({FONTE_CATALOGO.repositorio}, tag {FONTE_CATALOGO.tag}, migrações até{' '}
            {FONTE_CATALOGO.ultimaMigracao}).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setForm((prev) => ({ ...prev, itens: [...prev.itens, novoItem(prev.itens.length + 1)] }))}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#002776] bg-white px-3 py-2 text-xs font-semibold text-[#002776] transition-colors hover:bg-blue-50 dark:border-[#3E7BE0] dark:bg-slate-900 dark:text-[#8DB4F5] dark:hover:bg-blue-950/40 whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Adicionar Item
        </button>
      </div>

      <div className="mt-5 divide-y divide-slate-200 dark:divide-slate-800">
        {form.itens.map((item, idx) => {
          const classificacao = buscarClassificacao(item.cClassTrib);
          return (
            <div key={item.id} className="space-y-4 py-5 first:pt-0 last:pb-0">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Item {String(idx + 1).padStart(2, '0')} ·{' '}
                  {classificacao ? `${classificacao.cstDescricao} · alíquota ${classificacao.tipoAliquota.toLowerCase()}` : 'cClassTrib inválido'}
                </span>
                {form.itens.length > 1 && (
                  <button
                    type="button"
                    onClick={() => remover(item.id)}
                    aria-label={`Remover item ${item.descricao}`}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remover
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
                <div className="sm:col-span-7">
                  <label htmlFor={`desc-${item.id}`} className={ITEM_LABEL}>
                    Descrição do Produto ou Serviço
                  </label>
                  <input
                    id={`desc-${item.id}`}
                    type="text"
                    value={item.descricao}
                    onChange={(e) => atualizar(item.id, { descricao: e.target.value })}
                    className={ITEM_INPUT}
                  />
                </div>

                <div className="sm:col-span-5">
                  <label htmlFor={`ncm-${item.id}`} className={ITEM_LABEL}>
                    NCM / NBS
                    <Ajuda termo="ncmNbs" />
                  </label>
                  <input
                    id={`ncm-${item.id}`}
                    type="text"
                    value={item.ncmNbs}
                    placeholder="Ex.: 8471.30.12"
                    onChange={(e) => atualizar(item.id, { ncmNbs: e.target.value })}
                    className={`${ITEM_INPUT} font-mono`}
                  />
                </div>

                <ClassTribPicker
                  id={`classtrib-btn-${item.id}`}
                  valor={item.cClassTrib}
                  aberto={pickerAberto === item.id}
                  onToggle={() => setPickerAberto(pickerAberto === item.id ? null : item.id)}
                  onSelect={(ct) => {
                    atualizar(item.id, { cClassTrib: ct.codigo, cst: ct.cst });
                    setPickerAberto(null);
                  }}
                />

                <div className="sm:col-span-4">
                  <label htmlFor={`cst-${item.id}`} className={ITEM_LABEL}>
                    CST (IBS/CBS)
                    <Ajuda termo="cst" />
                  </label>
                  <select
                    id={`cst-${item.id}`}
                    value={item.cst}
                    onChange={(e) => atualizar(item.id, { cst: e.target.value })}
                    className={`${ITEM_INPUT} font-mono text-xs`}
                  >
                    {CST_OPTIONS.map((c) => (
                      <option key={c.codigo} value={c.codigo}>
                        {c.codigo} — {c.descricao}
                      </option>
                    ))}
                  </select>
                  {classificacao && classificacao.cst !== item.cst && (
                    <p className="mt-1 text-[11px] text-red-700 dark:text-red-400">
                      Pela tabela oficial, o CST deste cClassTrib é {classificacao.cst}.
                    </p>
                  )}
                </div>

                <div className="sm:col-span-3">
                  <label htmlFor={`qtd-${item.id}`} className={ITEM_LABEL}>
                    Quantidade
                  </label>
                  <input
                    id={`qtd-${item.id}`}
                    type="number"
                    min={0}
                    step="any"
                    value={item.quantidade}
                    onChange={(e) => atualizar(item.id, { quantidade: numero(e.target.value) })}
                    className={ITEM_INPUT_MONO}
                  />
                </div>

                <div className="sm:col-span-5">
                  <label htmlFor={`vunit-${item.id}`} className={ITEM_LABEL}>
                    Valor Unitário (R$)
                  </label>
                  <input
                    id={`vunit-${item.id}`}
                    type="number"
                    min={0}
                    step="0.01"
                    value={item.valorUnitario}
                    onChange={(e) => atualizar(item.id, { valorUnitario: numero(e.target.value) })}
                    className={ITEM_INPUT_MONO}
                  />
                </div>

                <div className="sm:col-span-4">
                  <label htmlFor={`desc-val-${item.id}`} className={ITEM_LABEL}>
                    Desconto (R$)
                  </label>
                  <input
                    id={`desc-val-${item.id}`}
                    type="number"
                    min={0}
                    step="0.01"
                    value={item.desconto ?? 0}
                    onChange={(e) => atualizar(item.id, { desconto: numero(e.target.value) })}
                    className={ITEM_INPUT_MONO}
                  />
                </div>

                {permiteIs && (
                  <div className="sm:col-span-6">
                    <label htmlFor={`is-${item.id}`} className={ITEM_LABEL}>
                      Imposto Seletivo — alíquota informada (%)
                      <Ajuda termo="impostoSeletivo" />
                    </label>
                    <input
                      id={`is-${item.id}`}
                      type="number"
                      min={0}
                      max={100}
                      step="0.01"
                      placeholder="Deixe vazio se não houver IS"
                      value={item.aliquotaImpostoSeletivo ?? ''}
                      onChange={(e) =>
                        atualizar(item.id, {
                          aliquotaImpostoSeletivo: e.target.value === '' ? undefined : numero(e.target.value),
                        })
                      }
                      className={ITEM_INPUT_MONO}
                    />
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      Não há alíquota oficial de IS publicada; o app só calcula IS com a alíquota que você informar.
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
