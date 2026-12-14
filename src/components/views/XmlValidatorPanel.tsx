import { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileCode2,
  FileUp,
  Play,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  SAMPLE_NFE_RTC_INVALID,
  SAMPLE_NFE_RTC_VALID,
} from '../../engines/xmlTools';
import type { XmlValidationResponse } from '../../engines/types';
import { postValidarXml } from '../../utils/api';

export function XmlValidatorPanel() {
  const [xmlContent, setXmlContent] = useState(SAMPLE_NFE_RTC_VALID);
  const [result, setResult] = useState<XmlValidationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleValidate = async (xmlToCheck?: string) => {
    const content = xmlToCheck ?? xmlContent;
    if (!content.trim()) {
      setError('Cole ou carregue um documento XML antes de executar a validação.');
      setResult(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await postValidarXml(content);
      setResult(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao validar XML.');
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setXmlContent(text);
      void handleValidate(text);
    };
    reader.readAsText(file);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Entrada XML */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827] lg:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Documento Fiscal XML (NF-e / NFC-e / NFS-e)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Confere a presença do grupo &lt;IBSCBS&gt;, CST e cClassTrib na tabela oficial e a conta base × alíquota. Não valida contra o esquema (XSD) nem as regras de rejeição oficiais.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setXmlContent(SAMPLE_NFE_RTC_VALID);
              void handleValidate(SAMPLE_NFE_RTC_VALID);
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
          >
            Carregar XML Conforme
          </button>
          <button
            type="button"
            onClick={() => {
              setXmlContent(SAMPLE_NFE_RTC_INVALID);
              void handleValidate(SAMPLE_NFE_RTC_INVALID);
            }}
            className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-950 whitespace-nowrap"
          >
            Carregar XML com Divergências
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
            Subir .xml
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xml,text/xml,application/xml"
            className="sr-only"
            aria-label="Enviar arquivo XML para validação"
            onChange={(e) => handleFileUpload(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => {
              setXmlContent('');
              setResult(null);
              setError(null);
            }}
            aria-label="Limpar editor XML"
            className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200 whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Limpar
          </button>
        </div>

        <div>
          <label htmlFor="rtc-xml-textarea" className="sr-only">
            Conteúdo XML do Documento Fiscal
          </label>
          <textarea
            id="rtc-xml-textarea"
            value={xmlContent}
            onChange={(e) => setXmlContent(e.target.value)}
            rows={15}
            spellCheck={false}
            placeholder="Cole aqui o conteúdo XML da NF-e, NFC-e ou NFS-e..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs leading-relaxed text-slate-800 focus:border-[#1E3A8A] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:border-[#3B82F6]"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={() => void handleValidate()}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-60 dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          {loading ? 'Validando...' : 'Validar Documento XML'}
        </button>
      </div>

      {/* Resultado da Validação */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827] lg:col-span-6">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <FileCode2 className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Relatório da Conferência
            </h2>
          </div>
          {result && (
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              Validador simplificado (não oficial)
            </span>
          )}
        </div>

        {!result ? (
          <div className="flex min-h-[340px] flex-col items-center justify-center text-center">
            <FileCode2 className="h-10 w-10 text-slate-300 dark:text-slate-700" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-200">
              Aguardando validação do XML
            </p>
            <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              Clique em &ldquo;Validar Documento XML&rdquo; para conferir estrutura, CST, cClassTrib e
              cálculo matemático de CBS e IBS.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Banner resumo */}
            <div
              className={`rounded-lg border p-4 ${
                result.valido
                  ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/30'
                  : 'border-red-200 bg-red-50/70 dark:border-red-900/60 dark:bg-red-950/30'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-2.5">
                  {result.valido ? (
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle
                      className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400"
                      aria-hidden="true"
                    />
                  )}
                  <div>
                    <p
                      className={`text-sm font-bold ${
                        result.valido
                          ? 'text-emerald-900 dark:text-emerald-200'
                          : 'text-red-900 dark:text-red-200'
                      }`}
                    >
                      {result.valido
                        ? 'Documento em conformidade com o leiaute RTC'
                        : 'Divergências fiscais identificadas no XML'}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                      {result.tipoDocumento}
                    </p>
                  </div>
                </div>
                <div className="text-right font-mono text-xs tabular-nums">
                  <div className="text-emerald-700 dark:text-emerald-400">
                    {result.resumoContagem.conformes} conformes
                  </div>
                  <div className="text-amber-700 dark:text-amber-400">
                    {result.resumoContagem.alertas} alertas
                  </div>
                  <div className="text-red-700 dark:text-red-400">
                    {result.resumoContagem.erros} erros
                  </div>
                </div>
              </div>
              {result.chaveAcesso && (
                <p className="mt-2 truncate font-mono text-[11px] text-slate-600 dark:text-slate-400">
                  Chave: {result.chaveAcesso}
                </p>
              )}
            </div>

            {/* Lista de regras */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {result.regras.map((regra) => (
                <div key={regra.codigo} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      {regra.status === 'conforme' && (
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                          aria-hidden="true"
                        />
                      )}
                      {regra.status === 'alerta' && (
                        <AlertTriangle
                          className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                          aria-hidden="true"
                        />
                      )}
                      {regra.status === 'erro' && (
                        <XCircle
                          className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400"
                          aria-hidden="true"
                        />
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-semibold text-slate-900 dark:text-white">
                            {regra.codigo}
                          </span>
                          <span className="text-slate-400" aria-hidden="true">·</span>
                          <span className="font-mono text-slate-700 dark:text-slate-300">
                            {regra.campo}
                          </span>
                          <span className="text-slate-400" aria-hidden="true">·</span>
                          <span
                            className={
                              regra.status === 'conforme'
                                ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                                : regra.status === 'alerta'
                                  ? 'font-semibold text-amber-700 dark:text-amber-400'
                                  : 'font-semibold text-red-700 dark:text-red-400'
                            }
                          >
                            {regra.status === 'conforme'
                              ? 'Conforme'
                              : regra.status === 'alerta'
                                ? 'Alerta'
                                : 'Erro'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                          {regra.mensagem}
                        </p>
                        {(regra.valorEncontrado || regra.valorEsperado) && (
                          <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            Encontrado: <strong className="text-slate-700 dark:text-slate-200">{regra.valorEncontrado}</strong>
                            {' · '}
                            Esperado: <strong className="text-slate-700 dark:text-slate-200">{regra.valorEsperado}</strong>
                          </p>
                        )}
                        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                          {regra.fundamentacaoLegal}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
