import { ArrowUpRight, Scale } from 'lucide-react';
import type { SimplesComparativoModalidade, SimplesNacionalResponse } from '../../engines/types';
import { formatCurrency, formatPercentPoints } from '../../utils/formatters';
import { AvisosCalculo } from '../shared/AvisosCalculo';
import { OrigemBadge } from '../shared/OrigemBadge';

interface SimplesResultadoProps {
  ano: number;
  result: SimplesNacionalResponse;
  loading: boolean;
}

const CELULA = 'px-3 py-2.5 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100';

function Linha({
  rotulo,
  campo,
  result,
}: {
  rotulo: string;
  campo: keyof Pick<SimplesComparativoModalidade, 'valorDasDemaisTributos' | 'valorTributosAntigos' | 'valorCbs' | 'valorIbs'>;
  result: SimplesNacionalResponse;
}) {
  return (
    <tr>
      <td className="py-2.5 pr-3 text-slate-700 dark:text-slate-300">{rotulo}</td>
      <td className={CELULA}>{formatCurrency(result.comparativo.das[campo])}</td>
      <td className={`${CELULA} pl-3 pr-0`}>{formatCurrency(result.comparativo.porFora[campo])}</td>
    </tr>
  );
}

export function SimplesResultado({ ano, result, loading }: SimplesResultadoProps) {
  const sel = result.selecionado;
  const { das, porFora } = result.comparativo;
  return (
    <>
      <section className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-6 dark:border-emerald-900/60 dark:bg-emerald-950/25">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#008A34] dark:text-[#4FD488]">
              Crédito para o cliente (empresa do Regime Regular · {ano})
            </p>
            <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">{sel.titulo}</h2>
          </div>
          <ArrowUpRight className="h-5 w-5 shrink-0 text-[#008A34] dark:text-[#4FD488]" aria-hidden="true" />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <span>CBS/IBS desta opção:</span>
          <OrigemBadge origem={sel.origemCbsIbs} />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <div className="text-xs text-slate-600 dark:text-slate-400">Crédito aproveitável pelo cliente</div>
            <div className="mt-1 font-mono text-3xl font-bold tabular-nums text-[#008A34] dark:text-[#4FD488]">
              {formatCurrency(sel.creditoTransferivelAdquirente)}
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {sel.aproveitaCreditoInsumos
                ? 'A empresa também pode se creditar de CBS/IBS sobre insumos.'
                : 'Sem crédito de CBS/IBS sobre insumos para a empresa.'}
            </p>
          </div>
          <div className="border-t border-emerald-200/70 pt-3 dark:border-emerald-900/50 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
            <div className="text-xs text-slate-600 dark:text-slate-400">Diferença de crédito: por fora − dentro do DAS</div>
            <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {result.comparativo.diferencaCreditoB2B >= 0 ? '+' : ''}
              {formatCurrency(result.comparativo.diferencaCreditoB2B)}
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Diferença na carga da empresa: {result.comparativo.diferencaCargaPropria >= 0 ? '+' : ''}
              {formatCurrency(result.comparativo.diferencaCargaPropria)}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0D1B36]">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Parcelas — {result.enquadramento.descricaoAnexo}
          </h3>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
            {loading ? 'Atualizando...' : `Faixa ${result.enquadramento.faixa}`}
          </span>
        </div>

        <AvisosCalculo avisos={result.meta.avisos} />

        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { rotulo: 'Alíquota efetiva do DAS', valor: formatPercentPoints(result.enquadramento.aliquotaEfetivaDasPct), cor: 'text-slate-900 dark:text-white' },
            { rotulo: 'CBS', valor: formatCurrency(sel.valorCbs), cor: 'text-[#0B4FB3] dark:text-[#8DB4F5]' },
            { rotulo: 'IBS', valor: formatCurrency(sel.valorIbs), cor: 'text-[#008A34] dark:text-[#4FD488]' },
            { rotulo: 'Total a recolher', valor: formatCurrency(sel.totalRecolher), cor: 'text-slate-900 dark:text-white' },
          ].map((c) => (
            <div key={c.rotulo} className="border-t border-slate-200 pt-2.5 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400">{c.rotulo}</div>
              <div className={`mt-1 font-mono text-base font-bold tabular-nums ${c.cor}`}>{c.valor}</div>
            </div>
          ))}
        </div>

        <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
          <div className="mb-3 flex items-center gap-2">
            <Scale className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Comparativo: dentro do DAS × por fora</h4>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-3 font-medium">Componente</th>
                  <th className="px-3 py-2 text-right font-medium">
                    Dentro do DAS <OrigemBadge origem={das.origemCbsIbs} />
                  </th>
                  <th className="py-2 pl-3 text-right font-medium">
                    Por fora <OrigemBadge origem={porFora.origemCbsIbs} />
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                <Linha rotulo="Demais tributos do DAS (IRPJ, CSLL, CPP, IPI)" campo="valorDasDemaisTributos" result={result} />
                <Linha rotulo="PIS/Cofins, ICMS/ISS ainda no DAS" campo="valorTributosAntigos" result={result} />
                <Linha rotulo="CBS" campo="valorCbs" result={result} />
                <Linha rotulo="IBS" campo="valorIbs" result={result} />
                <tr className="font-semibold">
                  <td className="py-2.5 pr-3 text-slate-900 dark:text-white">Total recolhido</td>
                  <td className={CELULA}>
                    {formatCurrency(das.totalRecolher)} ({formatPercentPoints(das.aliquotaEfetivaTotalPct)})
                  </td>
                  <td className={`${CELULA} pl-3 pr-0`}>
                    {formatCurrency(porFora.totalRecolher)} ({formatPercentPoints(porFora.aliquotaEfetivaTotalPct)})
                  </td>
                </tr>
                <tr className="bg-emerald-50/40 font-semibold dark:bg-emerald-950/20">
                  <td className="py-2.5 pr-3 text-[#008A34] dark:text-[#4FD488]">Crédito para o cliente</td>
                  <td className={CELULA}>{formatCurrency(das.creditoTransferivelAdquirente)}</td>
                  <td className={`${CELULA} pl-3 pr-0 text-[#008A34] dark:text-[#4FD488]`}>
                    {formatCurrency(porFora.creditoTransferivelAdquirente)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-[11px] text-slate-500 dark:text-slate-400">
            Alíquota efetiva do DAS: ((RBT12 × {formatPercentPoints(result.enquadramento.aliquotaNominalPct)}) −{' '}
            {formatCurrency(result.enquadramento.parcelaDeduzir)}) ÷ RBT12 · Arredondamento: {result.meta.politicaArredondamento}.
          </p>
        </div>
      </section>
    </>
  );
}
