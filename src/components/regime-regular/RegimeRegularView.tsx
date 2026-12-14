import { useEffect, useState } from 'react';
import type {
  CompetencyYear,
  RegimeRegularRequest,
  RegimeRegularResponse,
  SavedSimulation,
} from '../../engines/types';
import { postRegimeRegular } from '../../utils/api';
import { MemoriaCalculo } from '../shared/MemoriaCalculo';
import { ViewHeader } from '../shared/ViewHeader';
import { XmlValidatorPanel } from '../views/XmlValidatorPanel';
import { ItensForm } from './ItensForm';
import { OperacaoForm } from './OperacaoForm';
import { ResultadoPanel } from './ResultadoPanel';

interface RegimeRegularViewProps {
  competencyYear: CompetencyYear;
  initialPayload?: RegimeRegularRequest | null;
  onSaveSimulation: (sim: SavedSimulation) => void;
  defaultSubTab?: 'simulador' | 'validador';
}

function requisicaoPadrao(ano: CompetencyYear): RegimeRegularRequest {
  return {
    anoCompetencia: ano,
    dataFatoGerador: `${ano}-11-23`,
    tipoOperacao: 'venda',
    ufOrigem: 'SP',
    ufDestino: 'SP',
    municipioDestino: 'São Paulo',
    codigoIbgeDestino: '3550308',
    itens: [
      {
        id: 'item-1',
        descricao: 'Servidor Rack Enterprise 2U',
        ncmNbs: '8471.30.12',
        cst: '000',
        cClassTrib: '000001',
        quantidade: 1,
        valorUnitario: 10000,
        desconto: 0,
      },
    ],
  };
}

const ABA_CLASSE = (ativa: boolean) =>
  `rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
    ativa
      ? 'bg-white text-slate-900 shadow-xs dark:bg-[#111827] dark:text-white'
      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
  }`;

export function RegimeRegularView({
  competencyYear,
  initialPayload,
  onSaveSimulation,
  defaultSubTab = 'simulador',
}: RegimeRegularViewProps) {
  const [subTab, setSubTab] = useState<'simulador' | 'validador'>(defaultSubTab);
  const [form, setForm] = useState<RegimeRegularRequest>(() =>
    initialPayload ? { ...initialPayload } : requisicaoPadrao(competencyYear)
  );
  const [result, setResult] = useState<RegimeRegularResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Ano de competência escolhido no topo da página.
  useEffect(() => {
    setForm((prev) => {
      if (prev.anoCompetencia === competencyYear) return prev;
      const mesDia = prev.dataFatoGerador.slice(4) || '-11-23';
      return {
        ...prev,
        anoCompetencia: competencyYear,
        dataFatoGerador: `${competencyYear}${mesDia}`,
        // Em 2026 a base oficial define as alíquotas; IS só existe a partir de 2027.
        aliquotasNominais: competencyYear === 2026 ? undefined : prev.aliquotasNominais,
        itens:
          competencyYear === 2026
            ? prev.itens.map((i) => ({ ...i, aliquotaImpostoSeletivo: undefined }))
            : prev.itens,
      };
    });
  }, [competencyYear]);

  useEffect(() => {
    if (initialPayload) {
      setForm({ ...initialPayload });
      setSubTab('simulador');
    }
  }, [initialPayload]);

  // Recalcula a cada alteração (com pequeno atraso).
  useEffect(() => {
    if (subTab !== 'simulador') return;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        setResult(await postRegimeRegular(form));
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro no cálculo.');
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [form, subTab]);

  const salvar = () => {
    if (!result || error) return;
    const primeira = form.itens[0]?.descricao ?? 'Operação';
    const extras = form.itens.length > 1 ? ` (+${form.itens.length - 1})` : '';
    onSaveSimulation({
      id: `reg-${Date.now()}`,
      tipo: 'Regime Regular',
      titulo: `${primeira}${extras} · ${form.ufOrigem} → ${form.ufDestino}`,
      anoCompetencia: form.anoCompetencia as CompetencyYear,
      valorOperacao: result.resumo.valorOperacao,
      totalTributos: result.resumo.totalTributos,
      cargaEfetivaPercentual: result.resumo.cargaEfetivaPercentual,
      origemAliquotas: result.meta.origemAliquotas,
      criadoEm: new Date().toISOString(),
      payload: form,
    });
  };

  return (
    <div className="space-y-6">
      <ViewHeader
        titulo="Calculadora — Regime Regular"
        descricao="Simulação de CBS, IBS (estadual e municipal) e Imposto Seletivo, com memória de cálculo por item."
        referenciaId="regime-regular"
      >
        <div
          role="tablist"
          aria-label="Modos do Regime Regular"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80"
        >
          <button type="button" role="tab" aria-selected={subTab === 'simulador'} onClick={() => setSubTab('simulador')} className={ABA_CLASSE(subTab === 'simulador')}>
            Simulador de Cálculo
          </button>
          <button type="button" role="tab" aria-selected={subTab === 'validador'} onClick={() => setSubTab('validador')} className={ABA_CLASSE(subTab === 'validador')}>
            Validador de Documento XML
          </button>
        </div>
      </ViewHeader>

      {subTab === 'validador' ? (
        <XmlValidatorPanel />
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <OperacaoForm form={form} setForm={setForm} />
            <ItensForm form={form} setForm={setForm} />
          </div>

          <aside className="space-y-6 lg:sticky lg:top-22 lg:col-span-5">
            <ResultadoPanel
              ano={form.anoCompetencia}
              ufDestino={form.ufDestino}
              result={result}
              loading={loading}
              error={error}
              onSave={salvar}
            />
            {result && !error && (
              <MemoriaCalculo passos={result.memoriaCalculo} subtitulo={result.meta.politicaArredondamento} />
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
