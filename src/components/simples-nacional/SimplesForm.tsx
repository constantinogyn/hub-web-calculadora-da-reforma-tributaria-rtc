import { CLASSIFICACOES } from '../../engines/classificacao';
import { FONTE_TABELAS_LC123, SIMPLES_ANEXOS } from '../../engines/lc123';
import { UF_LIST } from '../../engines/localidades';
import type { AnexoSimples, CompetencyYear, ModalidadeSimples, SimplesNacionalRequest } from '../../engines/types';
import { AliquotasAnoPanel } from '../regime-regular/AliquotasAnoPanel';
import { CARD_CLASS, LABEL_CLASS } from '../shared/ui';
import { Ajuda } from '../shared/Ajuda';

const ANEXOS: AnexoSimples[] = ['I', 'II', 'III', 'IV', 'V'];
const INPUT_VERDE =
  'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#008A34] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';
const INPUT_VERDE_MONO = `${INPUT_VERDE} font-mono tabular-nums`;

const MODALIDADES: ReadonlyArray<{ id: ModalidadeSimples; titulo: string; descricao: string }> = [
  {
    id: 'das',
    titulo: 'Dentro do DAS',
    descricao: 'CBS e IBS recolhidos no DAS; o cliente só aproveita como crédito o valor pago no DAS.',
  },
  {
    id: 'por_fora',
    titulo: 'Por fora (regime regular de CBS/IBS)',
    descricao: 'CBS e IBS apurados pelas regras do Regime Regular; crédito integral ao cliente e crédito sobre insumos.',
  },
];

interface SimplesFormProps {
  form: SimplesNacionalRequest;
  setForm: (updater: (prev: SimplesNacionalRequest) => SimplesNacionalRequest) => void;
}

export function SimplesForm({ form, setForm }: SimplesFormProps) {
  const informadas = form.aliquotasSimplesInformadas;
  return (
    <div className="space-y-6 lg:col-span-6">
      <section className={CARD_CLASS}>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">1. Qual a atividade da empresa? (Anexo da LC 123/2006)<Ajuda termo="anexo" /></h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{FONTE_TABELAS_LC123}.</p>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {ANEXOS.map((chave) => {
            const info = SIMPLES_ANEXOS[chave];
            const ativo = form.anexo === chave;
            return (
              <button
                key={chave}
                type="button"
                aria-pressed={ativo}
                onClick={() => setForm((prev) => ({ ...prev, anexo: chave }))}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  ativo
                    ? 'border-[#008A34] bg-emerald-50/70 dark:border-[#4FD488] dark:bg-emerald-950/30'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-slate-700'
                }`}
              >
                <div className={`text-xs font-bold ${ativo ? 'text-[#008A34] dark:text-[#4FD488]' : 'text-slate-900 dark:text-white'}`}>
                  {info.titulo}
                </div>
                <div className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">{info.descricao}</div>
              </button>
            );
          })}
        </div>
      </section>

      <section className={CARD_CLASS}>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">2. Faturamento (RBT12) e Operação</h2>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="sn-rbt12" className={LABEL_CLASS}>
              Faturamento dos últimos 12 meses — RBT12 (R$)
              <Ajuda termo="rbt12" />
            </label>
            <input
              id="sn-rbt12"
              type="number"
              min={1}
              max={4800000}
              step="1000"
              value={form.rbt12}
              onChange={(e) => setForm((prev) => ({ ...prev, rbt12: Number(e.target.value) }))}
              className={INPUT_VERDE_MONO}
            />
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Teto do Simples Nacional: R$ 4.800.000,00</p>
          </div>

          <div>
            <label htmlFor="sn-valor" className={LABEL_CLASS}>
              Valor da Operação / Nota Fiscal (R$)
            </label>
            <input
              id="sn-valor"
              type="number"
              min={0.01}
              step="0.01"
              value={form.valorOperacao}
              onChange={(e) => setForm((prev) => ({ ...prev, valorOperacao: Number(e.target.value) }))}
              className={INPUT_VERDE_MONO}
            />
          </div>

          <div>
            <label htmlFor="sn-uf" className={LABEL_CLASS}>
              UF de Destino
            </label>
            <select
              id="sn-uf"
              value={form.ufDestino}
              onChange={(e) => setForm((prev) => ({ ...prev, ufDestino: e.target.value }))}
              className={INPUT_VERDE}
            >
              {UF_LIST.map((u) => (
                <option key={u.sigla} value={u.sigla}>
                  {u.sigla} — {u.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="sn-classtrib" className={LABEL_CLASS}>
              cClassTrib (usado só na opção "por fora")
              <Ajuda termo="cClassTrib" />
            </label>
            <select
              id="sn-classtrib"
              value={form.cClassTrib}
              onChange={(e) => setForm((prev) => ({ ...prev, cClassTrib: e.target.value }))}
              className={`${INPUT_VERDE} text-xs`}
            >
              {CLASSIFICACOES.map((c) => (
                <option key={c.codigo} value={c.codigo}>
                  {c.codigo} — {c.descricao.length > 70 ? `${c.descricao.slice(0, 70)}…` : c.descricao}
                </option>
              ))}
            </select>
          </div>
        </div>

        <fieldset className="mt-5 rounded-lg border border-slate-200 px-3.5 py-3 text-xs dark:border-slate-700">
          <legend className="px-1 font-semibold text-slate-900 dark:text-white">Alíquotas efetivas do PGDAS-D (opcional)<Ajuda termo="pgdas" /></legend>
          <label className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={informadas !== undefined}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  aliquotasSimplesInformadas: e.target.checked ? { cbs: 0, ibs: 0 } : undefined,
                }))
              }
            />
            Tenho as alíquotas pCBSSN e pIBSSN (usa a fórmula do motor oficial do Simples)
          </label>
          {informadas && (
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(['cbs', 'ibs'] as const).map((chave) => (
                <div key={chave}>
                  <label htmlFor={`sn-p-${chave}`} className={LABEL_CLASS}>
                    {chave === 'cbs' ? 'pCBSSN (%)' : 'pIBSSN (%)'}
                  </label>
                  <input
                    id={`sn-p-${chave}`}
                    type="number"
                    min={0}
                    max={100}
                    step="0.0001"
                    value={informadas[chave]}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        aliquotasSimplesInformadas: { ...informadas, [chave]: Math.max(0, Number(e.target.value)) },
                      }))
                    }
                    className={INPUT_VERDE_MONO}
                  />
                </div>
              ))}
            </div>
          )}
          {!informadas && (
            <p className="mt-2 text-amber-800 dark:text-amber-300">
              Sem essas alíquotas, CBS e IBS dentro do DAS são estimados pelo app (veja os avisos no resultado).
            </p>
          )}
        </fieldset>

        <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
          <span className="block text-xs font-semibold text-slate-900 dark:text-white">3. Como recolher CBS e IBS?<Ajuda termo="das" /></span>
          <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {MODALIDADES.map((opt) => {
              const ativo = form.modalidade === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={ativo}
                  onClick={() => setForm((prev) => ({ ...prev, modalidade: opt.id }))}
                  className={`rounded-lg border p-3.5 text-left transition-colors ${
                    ativo
                      ? 'border-[#008A34] bg-emerald-50/70 dark:border-[#4FD488] dark:bg-emerald-950/30'
                      : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                  }`}
                >
                  <div className={`text-sm font-semibold ${ativo ? 'text-[#008A34] dark:text-[#4FD488]' : 'text-slate-900 dark:text-white'}`}>
                    {opt.titulo}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{opt.descricao}</p>
                </button>
              );
            })}
          </div>
          <AliquotasAnoPanel
            ano={form.anoCompetencia as CompetencyYear}
            valor={form.aliquotasNominais}
            onChange={(aliquotasNominais) => setForm((prev) => ({ ...prev, aliquotasNominais }))}
            idPrefixo="sn-aliq"
          />
        </div>
      </section>
    </div>
  );
}
