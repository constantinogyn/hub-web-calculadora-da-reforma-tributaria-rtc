import { useEffect, useState } from 'react';
import { BookmarkPlus, Check, Copy, Download } from 'lucide-react';
import type { CompetencyYear, SavedSimulation, SimplesNacionalRequest, SimplesNacionalResponse } from '../../engines/types';
import { postSimplesNacional } from '../../utils/api';
import { textoMemoriaSimples } from '../../utils/exportacao';
import { downloadTextFile, formatCurrency } from '../../utils/formatters';
import { MemoriaCalculo } from '../shared/MemoriaCalculo';
import { ViewHeader } from '../shared/ViewHeader';
import { SimplesForm } from './SimplesForm';
import { SimplesResultado } from './SimplesResultado';

interface SimplesNacionalViewProps {
  competencyYear: CompetencyYear;
  initialPayload?: SimplesNacionalRequest | null;
  onSaveSimulation: (sim: SavedSimulation) => void;
}

function requisicaoPadrao(ano: CompetencyYear): SimplesNacionalRequest {
  return {
    anoCompetencia: ano,
    anexo: 'III',
    rbt12: 600000,
    valorOperacao: 25000,
    modalidade: 'das',
    ufDestino: 'SP',
    cClassTrib: '000001',
  };
}

const BOTAO_SECUNDARIO =
  'inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap';

export function SimplesNacionalView({ competencyYear, initialPayload, onSaveSimulation }: SimplesNacionalViewProps) {
  const [form, setForm] = useState<SimplesNacionalRequest>(() =>
    initialPayload ? { ...initialPayload } : requisicaoPadrao(competencyYear)
  );
  const [result, setResult] = useState<SimplesNacionalResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [salvo, setSalvo] = useState(false);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    setForm((prev) =>
      prev.anoCompetencia === competencyYear
        ? prev
        : {
            ...prev,
            anoCompetencia: competencyYear,
            aliquotasNominais: competencyYear === 2026 ? undefined : prev.aliquotasNominais,
          }
    );
  }, [competencyYear]);

  useEffect(() => {
    if (initialPayload) setForm({ ...initialPayload });
  }, [initialPayload]);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        setResult(await postSimplesNacional(form));
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro no cálculo do Simples Nacional.');
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [form]);

  const salvar = () => {
    if (!result || error) return;
    onSaveSimulation({
      id: `sn-${Date.now()}`,
      tipo: 'Simples Nacional',
      titulo: `Anexo ${form.anexo} · RBT12 ${formatCurrency(form.rbt12)} (${form.modalidade === 'das' ? 'DAS' : 'por fora'})`,
      anoCompetencia: form.anoCompetencia as CompetencyYear,
      valorOperacao: form.valorOperacao,
      totalTributos: result.selecionado.totalRecolher,
      cargaEfetivaPercentual: result.selecionado.aliquotaEfetivaTotalPct,
      origemAliquotas: result.selecionado.origemCbsIbs,
      criadoEm: new Date().toISOString(),
      payload: form,
    });
    setSalvo(true);
    setTimeout(() => setSalvo(false), 2000);
  };

  const copiar = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(textoMemoriaSimples(result));
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // A área de transferência pode não estar disponível fora de HTTPS/localhost.
    }
  };

  const valido = result !== null && error === null;

  return (
    <div className="space-y-6">
      <ViewHeader
        titulo="Calculadora — Simples Nacional"
        descricao="Compare CBS e IBS dentro do DAS e por fora, e o crédito que o cliente pode aproveitar. Valores estimados, salvo quando você informa as alíquotas."
        referenciaId="simples-nacional"
      >
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={() => void copiar()} disabled={!valido} className={BOTAO_SECUNDARIO}>
            {copiado ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
            {copiado ? 'Copiado' : 'Copiar Memória'}
          </button>
          <button
            type="button"
            onClick={() =>
              result &&
              downloadTextFile(
                `simulacao-simples-nacional-${form.anoCompetencia}-${result.selecionado.origemCbsIbs}.json`,
                JSON.stringify(result, null, 2),
                'application/json'
              )
            }
            disabled={!valido}
            className={BOTAO_SECUNDARIO}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Exportar JSON
          </button>
          <button
            type="button"
            onClick={salvar}
            disabled={!valido}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#008A34] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#006F2A] disabled:opacity-50 whitespace-nowrap"
          >
            {salvo ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />}
            {salvo ? 'Salvo' : 'Salvar Simulação'}
          </button>
        </div>
      </ViewHeader>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <SimplesForm form={form} setForm={setForm} />

        <div className="space-y-6 lg:col-span-6">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              {error}
            </div>
          )}
          {result && !error && (
            <>
              <SimplesResultado ano={form.anoCompetencia} result={result} loading={loading} />
              <MemoriaCalculo passos={result.memoriaCalculo} subtitulo={result.meta.politicaArredondamento} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
