import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  BookmarkPlus,
  Check,
  Download,
  Scale,
} from 'lucide-react';
import {
  CLASS_TRIB_CATALOG,
  SIMPLES_ANEXOS,
  UF_LIST,
} from '../../engines/catalog';
import type {
  AnexoSimples,
  CompetencyYear,
  ModalidadeSimples,
  SavedSimulation,
  SimplesNacionalRequest,
  SimplesNacionalResponse,
} from '../../engines/types';
import { postSimplesNacional } from '../../utils/api';
import { downloadTextFile, formatCurrency, formatPercent } from '../../utils/formatters';

interface SimplesNacionalViewProps {
  competencyYear: CompetencyYear;
  initialPayload?: SimplesNacionalRequest | null;
  onSaveSimulation: (sim: SavedSimulation) => void;
}

const ANEXO_KEYS: AnexoSimples[] = ['I', 'II', 'III', 'IV', 'V'];

function buildDefaultSimples(year: CompetencyYear): SimplesNacionalRequest {
  return {
    anoCompetencia: year,
    anexo: 'III',
    rbt12: 600000,
    valorOperacao: 25000,
    modalidade: 'das',
    ufDestino: 'SP',
    cClassTrib: '000002',
  };
}

export function SimplesNacionalView({
  competencyYear,
  initialPayload,
  onSaveSimulation,
}: SimplesNacionalViewProps) {
  const [form, setForm] = useState<SimplesNacionalRequest>(() =>
    initialPayload ? { ...initialPayload } : buildDefaultSimples(competencyYear)
  );
  const [result, setResult] = useState<SimplesNacionalResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    setForm((prev) =>
      prev.anoCompetencia === competencyYear ? prev : { ...prev, anoCompetencia: competencyYear }
    );
  }, [competencyYear]);

  useEffect(() => {
    if (initialPayload) {
      setForm({ ...initialPayload });
    }
  }, [initialPayload]);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await postSimplesNacional(form);
        setResult(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao apurar Simples Nacional.');
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [form]);

  const handleSave = () => {
    if (!result) return;
    const modLabel = form.modalidade === 'das' ? 'DAS' : 'Híbrido';
    onSaveSimulation({
      id: `sn-${Date.now()}`,
      tipo: 'Simples Nacional',
      titulo: `Anexo ${form.anexo} · RBT12 ${formatCurrency(form.rbt12)} (${modLabel})`,
      anoCompetencia: form.anoCompetencia as CompetencyYear,
      valorOperacao: form.valorOperacao,
      totalTributos: result.selecionado.totalRecolher,
      cargaEfetivaPercentual: result.selecionado.aliquotaEfetivaTotal,
      criadoEm: new Date().toISOString(),
      payload: form,
    });
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2000);
  };

  const handleExportJson = () => {
    if (!result) return;
    downloadTextFile(
      `rtc-simples-nacional-${form.anoCompetencia}.json`,
      JSON.stringify(result, null, 2),
      'application/json'
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs text-[#059669] dark:text-[#34D399]">
            ReceitaFederal/calculadora-rtc-simples-nacional · commit 8a4c21e
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Calculadora — Simples Nacional (RTC)
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Apure CBS e IBS para PMEs optantes pelo Simples Nacional e compare o crédito transferível ao adquirente B2B.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            disabled={!result}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Exportar JSON
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!result}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#047857] disabled:opacity-50 whitespace-nowrap"
          >
            {savedFeedback ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Salvo
              </>
            ) : (
              <>
                <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Salvar Simulação
              </>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Esquerda (6 cols): Formulário Guiado */}
        <div className="space-y-6 lg:col-span-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              1. Enquadramento e Anexo (LC 123/2006)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Selecione a atividade econômica para resolução da tabela de repartição de CBS e IBS.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ANEXO_KEYS.map((key) => {
                const info = SIMPLES_ANEXOS[key];
                const selected = form.anexo === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setForm((prev) => ({ ...prev, anexo: key }))}
                    className={`rounded-lg border p-3 text-left transition-colors ${
                      selected
                        ? 'border-[#059669] bg-emerald-50/70 dark:border-[#34D399] dark:bg-emerald-950/30'
                        : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-slate-700'
                    }`}
                  >
                    <div
                      className={`text-xs font-bold ${
                        selected
                          ? 'text-[#059669] dark:text-[#34D399]'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {info.titulo}
                    </div>
                    <div className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                      {info.descricao}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              2. Faturamento (RBT12) e Operação
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="sn-rbt12"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Receita Bruta 12 Meses — RBT12 (R$)
                </label>
                <input
                  id="sn-rbt12"
                  type="number"
                  min={1}
                  max={4800000}
                  step="1000"
                  value={form.rbt12}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, rbt12: Number(e.target.value) }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-[#059669] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Teto do Simples Nacional: R$ 4.800.000,00
                </p>
              </div>

              <div>
                <label
                  htmlFor="sn-valor"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Valor da Operação / Nota Fiscal (R$)
                </label>
                <input
                  id="sn-valor"
                  type="number"
                  min={1}
                  step="100"
                  value={form.valorOperacao}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, valorOperacao: Number(e.target.value) }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-[#059669] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="sn-uf"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  UF de Destino
                </label>
                <select
                  id="sn-uf"
                  value={form.ufDestino}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, ufDestino: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#059669] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  {UF_LIST.map((u) => (
                    <option key={u.sigla} value={u.sigla}>
                      {u.sigla} — {u.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="sn-classtrib"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Classificação Tributária (Reduções)
                </label>
                <select
                  id="sn-classtrib"
                  value={form.cClassTrib}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, cClassTrib: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#059669] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  {CLASS_TRIB_CATALOG.map((c) => (
                    <option key={c.codigo} value={c.codigo}>
                      {c.codigo} — {c.categoria} ({c.descricao.slice(0, 36)})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Opção de Recolhimento (Art. 41 LC 214/2025) */}
            <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
              <span className="block text-xs font-semibold text-slate-900 dark:text-white">
                3. Opção de Recolhimento de CBS e IBS (LC 214/2025, Art. 41)
              </span>
              <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    {
                      id: 'das' as ModalidadeSimples,
                      title: 'Por dentro do DAS',
                      desc: 'Mantém recolhimento unificado; transfere crédito apenas da parcela efetivamente paga no DAS.',
                    },
                    {
                      id: 'por_fora' as ModalidadeSimples,
                      title: 'Recolhimento por Fora (Híbrido)',
                      desc: 'Apura CBS/IBS no regime regular; transfere crédito integral ao cliente B2B e credita insumos.',
                    },
                  ] as const
                ).map((opt) => {
                  const active = form.modalidade === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setForm((prev) => ({ ...prev, modalidade: opt.id }))}
                      className={`rounded-lg border p-3.5 text-left transition-colors ${
                        active
                          ? 'border-[#059669] bg-emerald-50/70 dark:border-[#34D399] dark:bg-emerald-950/30'
                          : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                      }`}
                    >
                      <div
                        className={`text-sm font-semibold ${
                          active
                            ? 'text-[#059669] dark:text-[#34D399]'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {opt.title}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {opt.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>

        {/* Direita (6 cols): Resultado, Cartão de Crédito B2B e Comparativo */}
        <div className="space-y-6 lg:col-span-6">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              {error}
            </div>
          )}

          {result && (
            <>
              {/* Cartão de Destaque: Crédito Tributário Transferível ao Adquirente */}
              <section className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-6 dark:border-emerald-900/60 dark:bg-emerald-950/25">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#059669] dark:text-[#34D399]">
                      Destaque de Crédito Tributário (Adquirente B2B · {form.anoCompetencia})
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                      {result.selecionado.titulo}
                    </h2>
                  </div>
                  <ArrowUpRight className="h-5 w-5 shrink-0 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      Crédito aproveitável pelo cliente B2B
                    </div>
                    <div className="mt-1 font-mono text-3xl font-bold tabular-nums text-[#059669] dark:text-[#34D399]">
                      {formatCurrency(result.selecionado.creditoTransferivelAdquirente)}
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      {result.selecionado.aproveitaCreditoInsumos
                        ? 'Permite crédito pleno de CBS/IBS sobre insumos da empresa.'
                        : 'Sem aproveitamento de créditos de CBS/IBS sobre insumos.'}
                    </p>
                  </div>

                  <div className="border-t border-emerald-200/70 pt-3 dark:border-emerald-900/50 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      Diferencial de crédito no Regime Híbrido
                    </div>
                    <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                      {result.comparativo.diferencaCreditoB2B >= 0 ? '+' : ''}
                      {formatCurrency(result.comparativo.diferencaCreditoB2B)}
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      Variação de crédito gerado para clientes do Regime Regular ao optar por fora do DAS.
                    </p>
                  </div>
                </div>
              </section>

              {/* Apuração CBS / IBS e Enquadramento */}
              <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    Parcelas Apuradas — {result.enquadramento.descricaoAnexo}
                  </h3>
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    {loading ? 'Atualizando...' : `Faixa ${result.enquadramento.faixa}`}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div className="border-t border-slate-200 pt-2.5 dark:border-slate-800">
                    <div className="text-xs text-slate-500 dark:text-slate-400">Alíquota Efetiva DAS</div>
                    <div className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatPercent(result.enquadramento.aliquotaEfetivaDas)}
                    </div>
                  </div>
                  <div className="border-t border-slate-200 pt-2.5 dark:border-slate-800">
                    <div className="text-xs text-slate-500 dark:text-slate-400">CBS Apurada</div>
                    <div className="mt-1 font-mono text-base font-bold tabular-nums text-[#2563EB] dark:text-[#60A5FA]">
                      {formatCurrency(result.selecionado.valorCbs)}
                    </div>
                  </div>
                  <div className="border-t border-slate-200 pt-2.5 dark:border-slate-800">
                    <div className="text-xs text-slate-500 dark:text-slate-400">IBS Apurado</div>
                    <div className="mt-1 font-mono text-base font-bold tabular-nums text-[#059669] dark:text-[#34D399]">
                      {formatCurrency(result.selecionado.valorIbs)}
                    </div>
                  </div>
                  <div className="border-t border-slate-200 pt-2.5 dark:border-slate-800">
                    <div className="text-xs text-slate-500 dark:text-slate-400">Total a Recolher</div>
                    <div className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(result.selecionado.totalRecolher)}
                    </div>
                  </div>
                </div>

                {/* Tabela Comparativa DAS vs Por Fora */}
                <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
                  <div className="mb-3 flex items-center gap-2">
                    <Scale className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Comparativo: Por Dentro do DAS vs. Recolhimento por Fora
                    </h4>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                          <th className="py-2 pr-3 font-medium">Componente</th>
                          <th className="px-3 py-2 text-right font-medium">Por dentro do DAS</th>
                          <th className="pl-3 py-2 text-right font-medium">Por Fora (Híbrido)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        <tr>
                          <td className="py-2.5 pr-3 text-slate-700 dark:text-slate-300">
                            Demais Tributos DAS (IRPJ/CSLL/CPP)
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                            {formatCurrency(result.comparativo.das.valorDasOutrosTributos)}
                          </td>
                          <td className="pl-3 py-2.5 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                            {formatCurrency(result.comparativo.porFora.valorDasOutrosTributos)}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2.5 pr-3 text-slate-700 dark:text-slate-300">CBS (Federal)</td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                            {formatCurrency(result.comparativo.das.valorCbs)}
                          </td>
                          <td className="pl-3 py-2.5 text-right font-mono tabular-nums text-[#2563EB] dark:text-[#60A5FA]">
                            {formatCurrency(result.comparativo.porFora.valorCbs)}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2.5 pr-3 text-slate-700 dark:text-slate-300">IBS (UF + Mun)</td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                            {formatCurrency(result.comparativo.das.valorIbs)}
                          </td>
                          <td className="pl-3 py-2.5 text-right font-mono tabular-nums text-[#059669] dark:text-[#34D399]">
                            {formatCurrency(result.comparativo.porFora.valorIbs)}
                          </td>
                        </tr>
                        <tr className="font-semibold">
                          <td className="py-2.5 pr-3 text-slate-900 dark:text-white">
                            Total Recolhido ({result.enquadramento.anexo})
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-900 dark:text-white">
                            {formatCurrency(result.comparativo.das.totalRecolher)} (
                            {formatPercent(result.comparativo.das.aliquotaEfetivaTotal, true)})
                          </td>
                          <td className="pl-3 py-2.5 text-right font-mono tabular-nums text-slate-900 dark:text-white">
                            {formatCurrency(result.comparativo.porFora.totalRecolher)} (
                            {formatPercent(result.comparativo.porFora.aliquotaEfetivaTotal, true)})
                          </td>
                        </tr>
                        <tr className="bg-emerald-50/40 font-semibold dark:bg-emerald-950/20">
                          <td className="py-2.5 pr-3 text-[#059669] dark:text-[#34D399]">
                            Crédito Transferível ao Adquirente
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                            {formatCurrency(result.comparativo.das.creditoTransferivelAdquirente)}
                          </td>
                          <td className="pl-3 py-2.5 text-right font-mono tabular-nums text-[#059669] dark:text-[#34D399]">
                            {formatCurrency(result.comparativo.porFora.creditoTransferivelAdquirente)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <p className="mt-4 text-[11px] text-slate-500 dark:text-slate-400">
                    Fórmula DAS: ((RBT12 × {formatPercent(result.enquadramento.aliquotaNominalDas)}) −{' '}
                    {formatCurrency(result.enquadramento.parcelaDeduzir)}) ÷ RBT12 · Arredondamento:{' '}
                    {result.meta.politicaArredondamento}.
                  </p>
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
