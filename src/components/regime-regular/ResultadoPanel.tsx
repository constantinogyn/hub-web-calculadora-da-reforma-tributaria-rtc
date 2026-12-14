import { useMemo, useState } from 'react';
import { BookmarkPlus, Check, Copy, Download } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { RegimeRegularResponse } from '../../engines/types';
import { csvRegimeRegular, textoMemoriaRegimeRegular } from '../../utils/exportacao';
import { downloadTextFile, formatCurrency, formatPercentPoints } from '../../utils/formatters';
import { AvisosCalculo } from '../shared/AvisosCalculo';
import { OrigemBadge } from '../shared/OrigemBadge';
import { BUTTON_PRIMARY_CLASS, BUTTON_SECONDARY_CLASS } from '../shared/ui';

interface ResultadoPanelProps {
  ano: number;
  ufDestino: string;
  result: RegimeRegularResponse | null;
  loading: boolean;
  error: string | null;
  onSave: () => void;
}

export function ResultadoPanel({ ano, ufDestino, result, loading, error, onSave }: ResultadoPanelProps) {
  const [copiado, setCopiado] = useState(false);
  const [salvo, setSalvo] = useState(false);

  const chartData = useMemo(() => {
    if (!result) return [];
    return [
      { name: 'Valor da operação', value: result.resumo.valorOperacao, color: '#94A3B8' },
      { name: 'CBS', value: result.resumo.cbs, color: '#0B4FB3' },
      { name: 'IBS Estadual', value: result.resumo.ibsEstadual, color: '#008A34' },
      { name: 'IBS Municipal', value: result.resumo.ibsMunicipal, color: '#FFB800' },
      { name: 'Imposto Seletivo', value: result.resumo.impostoSeletivo, color: '#9A7200' },
    ].filter((d) => d.value > 0);
  }, [result]);

  const salvar = () => {
    onSave();
    setSalvo(true);
    setTimeout(() => setSalvo(false), 2000);
  };

  const copiar = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(textoMemoriaRegimeRegular(result));
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // A área de transferência pode não estar disponível fora de HTTPS/localhost.
    }
  };

  const sufixoArquivo = result ? `${ano}-${result.meta.origemAliquotas}` : String(ano);
  const n = result?.meta.aliquotasNominais;
  const linhas = result
    ? [
        { rotulo: 'CBS', aliquota: n!.cbs, valor: result.resumo.cbs, cor: 'text-[#0B4FB3] dark:text-[#8DB4F5]' },
        { rotulo: `IBS Estadual (${ufDestino})`, aliquota: n!.ibsEstadual, valor: result.resumo.ibsEstadual, cor: 'text-emerald-700 dark:text-emerald-400' },
        { rotulo: 'IBS Municipal', aliquota: n!.ibsMunicipal, valor: result.resumo.ibsMunicipal, cor: 'text-sky-700 dark:text-sky-400' },
        { rotulo: 'Imposto Seletivo (IS)', aliquota: null, valor: result.resumo.impostoSeletivo, cor: 'text-amber-700 dark:text-amber-400' },
      ]
    : [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0D1B36]">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Resultado ({ano})</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {loading ? 'Recalculando...' : 'Cálculo do simulador (não oficial)'}
          </p>
        </div>
        <button type="button" onClick={salvar} disabled={!result} className={BUTTON_PRIMARY_CLASS}>
          {salvo ? (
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

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {result && !error && (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <OrigemBadge origem={result.meta.origemAliquotas} />
            <span className="min-w-0">{result.meta.fonteAliquotas}</span>
          </div>
          <AvisosCalculo avisos={result.meta.avisos} />

          <div className="mt-5 grid grid-cols-2 gap-4 border-y border-slate-100 py-4 dark:border-slate-800">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Total de tributos (CBS, IBS e IS)</div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {formatCurrency(result.resumo.totalTributos)}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-500 dark:text-slate-400">Carga sobre o valor da operação</div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0B4FB3] dark:text-[#8DB4F5]">
                {formatPercentPoints(result.resumo.cargaEfetivaPercentual)}
              </div>
            </div>
          </div>

          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-slate-600 dark:text-slate-400">Valor da operação (após descontos)</dt>
              <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formatCurrency(result.resumo.valorOperacao)}
              </dd>
            </div>
            {linhas.map((l) => (
              <div key={l.rotulo} className="flex items-center justify-between">
                <dt className="text-slate-600 dark:text-slate-400">
                  {l.rotulo}{' '}
                  {l.aliquota !== null && (
                    <span className="font-mono text-xs text-slate-500">· alíq. nominal {formatPercentPoints(l.aliquota)}</span>
                  )}
                </dt>
                <dd className={`font-mono font-semibold tabular-nums ${l.cor}`}>{formatCurrency(l.valor)}</dd>
              </div>
            ))}
            <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-slate-800">
              <dt className="font-semibold text-slate-900 dark:text-white">Valor Total com Tributos</dt>
              <dd className="font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white">
                {formatCurrency(result.resumo.valorTotalComTributos)}
              </dd>
            </div>
          </dl>

          {chartData.length > 0 && (
            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="flex items-center justify-between text-xs">
                <p className="font-semibold text-slate-700 dark:text-slate-300">Composição: valor da operação e tributos</p>
                <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                  {formatCurrency(result.resumo.valorTotalComTributos)}
                </span>
              </div>
              <div
                className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                aria-label="Barra empilhada de composição tributária"
              >
                {chartData.map((d) => {
                  const total = result.resumo.valorTotalComTributos || 1;
                  const pct = Math.max(1.5, (d.value / total) * 100);
                  return (
                    <div
                      key={d.name}
                      title={`${d.name}: ${formatCurrency(d.value)}`}
                      style={{ width: `${pct}%`, backgroundColor: d.color }}
                      className="h-full first:rounded-l-full last:rounded-r-full"
                    />
                  );
                })}
              </div>
              <div className="mt-3 h-44 w-full min-w-0">
                <ResponsiveContainer width="100%" height={176} minWidth={200}>
                  <PieChart>
                    <Pie
                      data={chartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={44}
                      outerRadius={70}
                      paddingAngle={2}
                      stroke="none"
                      isAnimationActive={false}
                    >
                      {chartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) => formatCurrency(Number(val ?? 0))}
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #334155',
                        backgroundColor: '#0f172a',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                      itemStyle={{ color: '#f8fafc' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-1 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                {chartData.map((d) => (
                  <span key={d.name} className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs" style={{ backgroundColor: d.color }} aria-hidden="true" />
                    {d.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={() =>
                downloadTextFile(`simulacao-regime-regular-${sufixoArquivo}.json`, JSON.stringify(result, null, 2), 'application/json')
              }
              className={BUTTON_SECONDARY_CLASS}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              JSON
            </button>
            <button
              type="button"
              onClick={() =>
                downloadTextFile(`simulacao-regime-regular-${sufixoArquivo}.csv`, csvRegimeRegular(result), 'text/csv;charset=utf-8')
              }
              className={BUTTON_SECONDARY_CLASS}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              CSV
            </button>
            <button type="button" onClick={() => void copiar()} className={BUTTON_SECONDARY_CLASS}>
              {copiado ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copiar Memória
                </>
              )}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
