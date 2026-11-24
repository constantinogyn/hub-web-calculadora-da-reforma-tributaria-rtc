import { useEffect, useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import {
  CLASS_TRIB_CATALOG,
  CST_OPTIONS,
  UF_LIST,
  findClassTrib,
} from '../../engines/catalog';
import type {
  CompetencyYear,
  CstCodigo,
  OperacaoTipo,
  RegimeRegularItemInput,
  RegimeRegularRequest,
  RegimeRegularResponse,
  SavedSimulation,
} from '../../engines/types';
import { postRegimeRegular } from '../../utils/api';
import { downloadTextFile, formatCurrency, formatPercent } from '../../utils/formatters';
import { XmlValidatorPanel } from './XmlValidatorPanel';

interface RegimeRegularViewProps {
  competencyYear: CompetencyYear;
  initialPayload?: RegimeRegularRequest | null;
  onSaveSimulation: (sim: SavedSimulation) => void;
  defaultSubTab?: 'simulador' | 'validador';
}

function buildDefaultRequest(year: CompetencyYear): RegimeRegularRequest {
  return {
    anoCompetencia: year,
    dataFatoGerador: `${year}-11-23`,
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

export function RegimeRegularView({
  competencyYear,
  initialPayload,
  onSaveSimulation,
  defaultSubTab = 'simulador',
}: RegimeRegularViewProps) {
  const [subTab, setSubTab] = useState<'simulador' | 'validador'>(defaultSubTab);
  const [form, setForm] = useState<RegimeRegularRequest>(() =>
    initialPayload ? { ...initialPayload } : buildDefaultRequest(competencyYear)
  );
  const [result, setResult] = useState<RegimeRegularResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [memoryOpen, setMemoryOpen] = useState(true);
  const [copied, setCopied] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [classSearch, setClassSearch] = useState('');
  const [openPickerItemId, setOpenPickerItemId] = useState<string | null>(null);

  // Sync external competencyYear change
  useEffect(() => {
    setForm((prev) => {
      if (prev.anoCompetencia === competencyYear) return prev;
      const monthDay = prev.dataFatoGerador.slice(4) || '-11-23';
      return {
        ...prev,
        anoCompetencia: competencyYear,
        dataFatoGerador: `${competencyYear}${monthDay}`,
      };
    });
  }, [competencyYear]);

  // Sync reopened simulation payload
  useEffect(() => {
    if (initialPayload) {
      setForm({ ...initialPayload });
      setSubTab('simulador');
    }
  }, [initialPayload]);

  // Real-time BFF calculation with slight debounce
  useEffect(() => {
    if (subTab !== 'simulador') return;

    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await postRegimeRegular(form);
        setResult(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro no cálculo tributário.');
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [form, subTab]);

  const ufDestinoObj = useMemo(
    () => UF_LIST.find((u) => u.sigla === form.ufDestino) ?? UF_LIST[0],
    [form.ufDestino]
  );

  const filteredClassTrib = useMemo(() => {
    const q = classSearch.trim().toLowerCase();
    if (!q) return CLASS_TRIB_CATALOG;
    return CLASS_TRIB_CATALOG.filter(
      (c) =>
        c.codigo.includes(q) ||
        c.descricao.toLowerCase().includes(q) ||
        c.categoria.toLowerCase().includes(q) ||
        c.ncmNbsExemplo.toLowerCase().includes(q)
    );
  }, [classSearch]);

  const updateItem = (id: string, patch: Partial<RegimeRegularItemInput>) => {
    setForm((prev) => ({
      ...prev,
      itens: prev.itens.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const addItem = () => {
    const nextIndex = form.itens.length + 1;
    const newItem: RegimeRegularItemInput = {
      id: `item-${Date.now()}-${nextIndex}`,
      descricao: `Serviço ou Produto ${nextIndex}`,
      ncmNbs: '1.2301.11.00',
      cst: '200',
      cClassTrib: '200028',
      quantidade: 1,
      valorUnitario: 2500,
      desconto: 0,
    };
    setForm((prev) => ({ ...prev, itens: [...prev.itens, newItem] }));
  };

  const removeItem = (id: string) => {
    if (form.itens.length <= 1) return;
    setForm((prev) => ({
      ...prev,
      itens: prev.itens.filter((item) => item.id !== id),
    }));
  };

  const handleSave = () => {
    if (!result) return;
    const firstDesc = form.itens[0]?.descricao ?? 'Operação RTC';
    const extraCount = form.itens.length > 1 ? ` (+${form.itens.length - 1})` : '';
    onSaveSimulation({
      id: `reg-${Date.now()}`,
      tipo: 'Regime Regular',
      titulo: `${firstDesc}${extraCount} · ${form.ufOrigem} → ${form.ufDestino}`,
      anoCompetencia: form.anoCompetencia as CompetencyYear,
      valorOperacao: result.resumo.valorOperacao,
      totalTributos: result.resumo.totalTributos,
      cargaEfetivaPercentual: result.resumo.cargaEfetivaPercentual,
      criadoEm: new Date().toISOString(),
      payload: form,
    });
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2000);
  };

  const handleExportJson = () => {
    if (!result) return;
    downloadTextFile(
      `rtc-regime-regular-${form.anoCompetencia}.json`,
      JSON.stringify(result, null, 2),
      'application/json'
    );
  };

  const handleExportCsv = () => {
    if (!result) return;
    const headers = [
      'Item',
      'NCM/NBS',
      'CST',
      'cClassTrib',
      'Base Calculo (R$)',
      'CBS (R$)',
      'IBS Estadual (R$)',
      'IBS Municipal (R$)',
      'Imposto Seletivo (R$)',
      'Total Tributos (R$)',
    ];
    const rows = result.itens.map((it) => [
      `"${it.descricao.replace(/"/g, '""')}"`,
      it.ncmNbs,
      it.cst,
      it.cClassTrib,
      it.baseCalculo.toFixed(2),
      it.cbs.valor.toFixed(2),
      it.ibsEstadual.valor.toFixed(2),
      it.ibsMunicipal.valor.toFixed(2),
      it.impostoSeletivo.valor.toFixed(2),
      it.totalTributos.toFixed(2),
    ]);
    const csv = [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    downloadTextFile(
      `rtc-regime-regular-${form.anoCompetencia}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
  };

  const handleCopyMemory = async () => {
    if (!result) return;
    const lines = [
      `MEMÓRIA DE CÁLCULO RTC — REGIME REGULAR (${form.anoCompetencia})`,
      `Motor: ${result.meta.engine} (${result.meta.commitSha})`,
      `Valor da Operação: ${formatCurrency(result.resumo.valorOperacao)}`,
      `CBS: ${formatCurrency(result.resumo.cbs.valor)} (${formatPercent(result.resumo.cbs.aliquota)})`,
      `IBS Estadual: ${formatCurrency(result.resumo.ibsEstadual.valor)} (${formatPercent(result.resumo.ibsEstadual.aliquota)})`,
      `IBS Municipal: ${formatCurrency(result.resumo.ibsMunicipal.valor)} (${formatPercent(result.resumo.ibsMunicipal.aliquota)})`,
      `Imposto Seletivo: ${formatCurrency(result.resumo.impostoSeletivo.valor)}`,
      `Total de Tributos: ${formatCurrency(result.resumo.totalTributos)} (${formatPercent(result.resumo.cargaEfetivaPercentual, true)})`,
      '',
      ...result.memoriaCalculo.map(
        (m) =>
          `[${m.tributo}] ${m.itemDescricao ? m.itemDescricao + ' — ' : ''}${m.formula} = ${formatCurrency(m.valor)} (${m.fundamentacaoLegal})`
      ),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored in non-HTTPS test environments
    }
  };

  const chartData = useMemo(() => {
    if (!result) return [];
    const items = [
      { name: 'Valor Líquido', value: result.resumo.valorOperacao, color: '#94A3B8' },
      { name: 'CBS (Federal)', value: result.resumo.cbs.valor, color: '#2563EB' },
      { name: 'IBS Estadual', value: result.resumo.ibsEstadual.valor, color: '#059669' },
      { name: 'IBS Municipal', value: result.resumo.ibsMunicipal.valor, color: '#0EA5E9' },
      { name: 'Imposto Seletivo', value: result.resumo.impostoSeletivo.valor, color: '#D97706' },
    ];
    return items.filter((d) => d.value > 0);
  }, [result]);

  return (
    <div className="space-y-6">
      {/* Header + Sub-tabs */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs text-[#2563EB] dark:text-[#60A5FA]">
            ReceitaFederal/calculadora-rtc-regime-regular · commit f1eebd7
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Calculadora — Regime Regular
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Apuração de CBS, IBS (Estadual e Municipal) e Imposto Seletivo com memória legal por item.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Modos do Regime Regular"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'simulador'}
            onClick={() => setSubTab('simulador')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'simulador'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#111827] dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            Simulador de Cálculo
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'validador'}
            onClick={() => setSubTab('validador')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'validador'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#111827] dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            Validador de Documento XML
          </button>
        </div>
      </div>

      {subTab === 'validador' ? (
        <XmlValidatorPanel />
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Esquerda (7 cols): Formulário da Operação e Itens */}
          <div className="space-y-6 lg:col-span-7">
            {/* Dados da Operação */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                1. Dados da Operação
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Pelo princípio do destino (LC 214/2025 Art. 11), a UF e o município de destino definem o IBS.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label
                    htmlFor="rr-data"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Data do Fato Gerador
                  </label>
                  <input
                    id="rr-data"
                    type="date"
                    value={form.dataFatoGerador}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, dataFatoGerador: e.target.value }))
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-[#3B82F6]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="rr-tipo"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Tipo de Operação
                  </label>
                  <select
                    id="rr-tipo"
                    value={form.tipoOperacao}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        tipoOperacao: e.target.value as OperacaoTipo,
                      }))
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-[#3B82F6]"
                  >
                    <option value="venda">Venda de Mercadoria</option>
                    <option value="servico">Prestação de Serviço</option>
                    <option value="importacao">Importação</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="rr-uf-origem"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    UF Origem
                  </label>
                  <select
                    id="rr-uf-origem"
                    value={form.ufOrigem}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, ufOrigem: e.target.value }))
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-[#3B82F6]"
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
                    htmlFor="rr-uf-destino"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    UF Destino (IBS Estadual)
                  </label>
                  <select
                    id="rr-uf-destino"
                    value={form.ufDestino}
                    onChange={(e) => {
                      const nextUf = UF_LIST.find((u) => u.sigla === e.target.value) ?? UF_LIST[0];
                      setForm((prev) => ({
                        ...prev,
                        ufDestino: nextUf.sigla,
                        municipioDestino: nextUf.capital,
                        codigoIbgeDestino: nextUf.codigoIbgeCapital,
                      }));
                    }}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-[#3B82F6]"
                  >
                    {UF_LIST.map((u) => (
                      <option key={u.sigla} value={u.sigla}>
                        {u.sigla} — {u.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="rr-municipio-destino"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Município Destino (IBS Municipal · IBGE)
                  </label>
                  <select
                    id="rr-municipio-destino"
                    value={form.municipioDestino}
                    onChange={(e) => {
                      const mun = ufDestinoObj.municipios.find((m) => m.nome === e.target.value);
                      setForm((prev) => ({
                        ...prev,
                        municipioDestino: e.target.value,
                        codigoIbgeDestino: mun?.ibge ?? ufDestinoObj.codigoIbgeCapital,
                      }));
                    }}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-[#3B82F6]"
                  >
                    {ufDestinoObj.municipios.map((m) => (
                      <option key={m.ibge} value={m.nome}>
                        {m.nome} (IBGE {m.ibge})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* Itens / Produtos / Serviços */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    2. Itens, NCM/NBS e Classificação Tributária (cClassTrib)
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Tabela sincronizada com calculadora-pro.db (LC 214/2025).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addItem}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3A8A] bg-white px-3 py-2 text-xs font-semibold text-[#1E3A8A] transition-colors hover:bg-blue-50 dark:border-[#3B82F6] dark:bg-slate-900 dark:text-[#60A5FA] dark:hover:bg-blue-950/40 whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Adicionar Item
                </button>
              </div>

              <div className="mt-5 divide-y divide-slate-200 dark:divide-slate-800">
                {form.itens.map((item, idx) => {
                  const classInfo = findClassTrib(item.cClassTrib);
                  const isPickerOpen = openPickerItemId === item.id;
                  return (
                    <div key={item.id} className="space-y-4 py-5 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                          Item {String(idx + 1).padStart(2, '0')} · {classInfo.categoria}
                        </span>
                        {form.itens.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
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
                          <label
                            htmlFor={`desc-${item.id}`}
                            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                          >
                            Descrição do Produto ou Serviço
                          </label>
                          <input
                            id={`desc-${item.id}`}
                            type="text"
                            value={item.descricao}
                            onChange={(e) => updateItem(item.id, { descricao: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          />
                        </div>

                        <div className="sm:col-span-5">
                          <label
                            htmlFor={`ncm-${item.id}`}
                            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                          >
                            NCM / NBS
                          </label>
                          <input
                            id={`ncm-${item.id}`}
                            type="text"
                            value={item.ncmNbs}
                            onChange={(e) => updateItem(item.id, { ncmNbs: e.target.value })}
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          />
                        </div>

                        {/* cClassTrib com busca autocomplete */}
                        <div className="relative sm:col-span-8">
                          <label
                            htmlFor={`classtrib-btn-${item.id}`}
                            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                          >
                            Classificação Tributária (cClassTrib)
                          </label>
                          <button
                            id={`classtrib-btn-${item.id}`}
                            type="button"
                            aria-expanded={isPickerOpen}
                            onClick={() => {
                              setOpenPickerItemId(isPickerOpen ? null : item.id);
                              setClassSearch('');
                            }}
                            className="mt-1 flex w-full items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-left text-sm text-slate-900 hover:border-slate-400 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          >
                            <span className="truncate">
                              <span className="font-mono font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                                {classInfo.codigo}
                              </span>
                              <span className="mx-1.5 text-slate-400">·</span>
                              <span>{classInfo.descricao}</span>
                            </span>
                            <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                          </button>

                          {isPickerOpen && (
                            <div className="absolute left-0 right-0 z-20 mt-1.5 rounded-xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-[#111827]">
                              <div className="relative">
                                <Search
                                  className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400"
                                  aria-hidden="true"
                                />
                                <input
                                  type="text"
                                  value={classSearch}
                                  onChange={(e) => setClassSearch(e.target.value)}
                                  placeholder="Buscar por código, NCM, saúde, cesta básica, IS..."
                                  aria-label="Filtrar classificação tributária"
                                  autoFocus
                                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                                />
                              </div>
                              <ul className="mt-1.5 max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                                {filteredClassTrib.map((ct) => (
                                  <li key={ct.codigo}>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        updateItem(item.id, {
                                          cClassTrib: ct.codigo,
                                          cst: ct.cstPadrao,
                                          ncmNbs: ct.ncmNbsExemplo,
                                        });
                                        setOpenPickerItemId(null);
                                      }}
                                      className="flex w-full flex-col px-2.5 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800"
                                    >
                                      <div className="flex items-center justify-between gap-2 text-xs">
                                        <span className="font-mono font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                                          {ct.codigo} · {ct.categoria}
                                        </span>
                                        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                                          CST {ct.cstPadrao}
                                        </span>
                                      </div>
                                      <span className="mt-0.5 text-xs text-slate-800 dark:text-slate-200">
                                        {ct.descricao}
                                      </span>
                                    </button>
                                  </li>
                                ))}
                                {filteredClassTrib.length === 0 && (
                                  <li className="px-3 py-4 text-center text-xs text-slate-500">
                                    Nenhuma classificação encontrada.
                                  </li>
                                )}
                              </ul>
                            </div>
                          )}
                        </div>

                        <div className="sm:col-span-4">
                          <label
                            htmlFor={`cst-${item.id}`}
                            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                          >
                            CST (IBS/CBS)
                          </label>
                          <select
                            id={`cst-${item.id}`}
                            value={item.cst}
                            onChange={(e) =>
                              updateItem(item.id, { cst: e.target.value as CstCodigo })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          >
                            {CST_OPTIONS.map((c) => (
                              <option key={c.codigo} value={c.codigo}>
                                {c.descricao}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-3">
                          <label
                            htmlFor={`qtd-${item.id}`}
                            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                          >
                            Quantidade
                          </label>
                          <input
                            id={`qtd-${item.id}`}
                            type="number"
                            min={1}
                            step="1"
                            value={item.quantidade}
                            onChange={(e) =>
                              updateItem(item.id, {
                                quantidade: Math.max(0, Number(e.target.value)),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          />
                        </div>

                        <div className="sm:col-span-5">
                          <label
                            htmlFor={`vunit-${item.id}`}
                            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                          >
                            Valor Unitário (R$)
                          </label>
                          <input
                            id={`vunit-${item.id}`}
                            type="number"
                            min={0}
                            step="0.01"
                            value={item.valorUnitario}
                            onChange={(e) =>
                              updateItem(item.id, {
                                valorUnitario: Math.max(0, Number(e.target.value)),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          />
                        </div>

                        <div className="sm:col-span-4">
                          <label
                            htmlFor={`desc-val-${item.id}`}
                            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                          >
                            Desconto (R$)
                          </label>
                          <input
                            id={`desc-val-${item.id}`}
                            type="number"
                            min={0}
                            step="0.01"
                            value={item.desconto}
                            onChange={(e) =>
                              updateItem(item.id, {
                                desconto: Math.max(0, Number(e.target.value)),
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Direita (5 cols — Sticky): Resultado em Tempo Real */}
          <aside className="space-y-6 lg:sticky lg:top-22 lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    Apuração em Tempo Real ({form.anoCompetencia})
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {loading ? 'Recalculando no motor RFB...' : 'Cálculo sincronizado via BFF'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={!result}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-50 dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] whitespace-nowrap"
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

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
                >
                  {error}
                </div>
              )}

              {result && (
                <>
                  {/* Destaque Principal: Total de Tributos e Carga Efetiva */}
                  <div className="mt-5 grid grid-cols-2 gap-4 border-y border-slate-100 py-4 dark:border-slate-800">
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Total de Tributos RTC
                      </div>
                      <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                        {formatCurrency(result.resumo.totalTributos)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Carga Tributária Efetiva
                      </div>
                      <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#2563EB] dark:text-[#60A5FA]">
                        {formatPercent(result.resumo.cargaEfetivaPercentual, true)}
                      </div>
                    </div>
                  </div>

                  {/* Grade de Tributos */}
                  <dl className="mt-4 space-y-2.5 text-sm">
                    <div className="flex items-center justify-between">
                      <dt className="text-slate-600 dark:text-slate-400">Base de Cálculo (Líquida)</dt>
                      <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatCurrency(result.resumo.valorOperacao)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-slate-600 dark:text-slate-400">
                        CBS (Federal){' '}
                        <span className="font-mono text-xs text-slate-500">
                          · {formatPercent(result.resumo.cbs.aliquota)}
                        </span>
                      </dt>
                      <dd className="font-mono font-semibold tabular-nums text-[#2563EB] dark:text-[#60A5FA]">
                        {formatCurrency(result.resumo.cbs.valor)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-slate-600 dark:text-slate-400">
                        IBS Estadual ({form.ufDestino}){' '}
                        <span className="font-mono text-xs text-slate-500">
                          · {formatPercent(result.resumo.ibsEstadual.aliquota)}
                        </span>
                      </dt>
                      <dd className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatCurrency(result.resumo.ibsEstadual.valor)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-slate-600 dark:text-slate-400">
                        IBS Municipal{' '}
                        <span className="font-mono text-xs text-slate-500">
                          · {formatPercent(result.resumo.ibsMunicipal.aliquota)}
                        </span>
                      </dt>
                      <dd className="font-mono font-semibold tabular-nums text-sky-700 dark:text-sky-400">
                        {formatCurrency(result.resumo.ibsMunicipal.valor)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-slate-600 dark:text-slate-400">
                        Imposto Seletivo (IS){' '}
                        <span className="font-mono text-xs text-slate-500">
                          · {formatPercent(result.resumo.impostoSeletivo.aliquota)}
                        </span>
                      </dt>
                      <dd className="font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                        {formatCurrency(result.resumo.impostoSeletivo.valor)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-slate-800">
                      <dt className="font-semibold text-slate-900 dark:text-white">
                        Valor Total com Tributos
                      </dt>
                      <dd className="font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white">
                        {formatCurrency(result.resumo.valorTotalComTributos)}
                      </dd>
                    </div>
                  </dl>

                  {/* Gráfico Donut + Barra Empilhada de Composição */}
                  {chartData.length > 0 && (
                    <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                      <div className="flex items-center justify-between text-xs">
                        <p className="font-semibold text-slate-700 dark:text-slate-300">
                          Composição Preço Final vs. Tributos
                        </p>
                        <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                          {formatCurrency(result.resumo.valorTotalComTributos)}
                        </span>
                      </div>

                      {/* Barra Empilhada */}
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
                            <span
                              className="h-2.5 w-2.5 rounded-xs"
                              style={{ backgroundColor: d.color }}
                              aria-hidden="true"
                            />
                            {d.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Ações de Exportação */}
                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={handleExportJson}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      JSON
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopyMemory()}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      {copied ? (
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

            {/* Acordeão — Memória de Cálculo e Fundamentação Legal */}
            {result && (
              <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
                <button
                  type="button"
                  aria-expanded={memoryOpen}
                  onClick={() => setMemoryOpen((v) => !v)}
                  className="flex w-full items-center justify-between px-6 py-4 text-left"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Memória de Cálculo e Fundamentação Legal
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {result.memoriaCalculo.length} demonstrações · {result.meta.politicaArredondamento}
                    </p>
                  </div>
                  {memoryOpen ? (
                    <ChevronUp className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  )}
                </button>

                {memoryOpen && (
                  <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto border-t border-slate-100 px-6 py-3 dark:divide-slate-800 dark:border-slate-800">
                    {result.memoriaCalculo.map((step, i) => (
                      <div key={`${step.tributo}-${i}`} className="py-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {step.tributo}
                            {step.itemDescricao ? (
                              <span className="font-normal text-slate-500 dark:text-slate-400">
                                {' '}
                                · {step.itemDescricao}
                              </span>
                            ) : null}
                          </span>
                          <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                            {formatCurrency(step.valor)}
                          </span>
                        </div>
                        <p className="mt-1 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                          {step.formula}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {step.fundamentacaoLegal}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
