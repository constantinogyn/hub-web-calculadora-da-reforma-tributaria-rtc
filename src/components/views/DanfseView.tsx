import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileCode2,
  FileText,
  FileUp,
  Printer,
  Trash2,
  XCircle,
} from 'lucide-react';
import { SAMPLE_NFSE_DANFSE_XML, parseNfseXml } from '../../engines/xmlTools';
import { postGerarDanfsePdf } from '../../utils/api';
import { formatCurrency } from '../../utils/formatters';

interface BatchXmlItem {
  id: string;
  filename: string;
  xml: string;
}

export function DanfseView() {
  const [xmlContent, setXmlContent] = useState(SAMPLE_NFSE_DANFSE_XML);
  const [batchFiles, setBatchFiles] = useState<BatchXmlItem[]>([
    { id: 'sample-1', filename: 'NFSe-20260000482-exemplo.xml', xml: SAMPLE_NFSE_DANFSE_XML },
  ]);
  const [activeFileId, setActiveFileId] = useState<string>('sample-1');
  const [previewMode, setPreviewMode] = useState<'a4' | 'pdf'>('a4');
  const [editorMode, setEditorMode] = useState<'highlight' | 'edit'>('highlight');
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const parsed = useMemo(() => parseNfseXml(xmlContent), [xmlContent]);

  // Generate real PDF stream from BFF whenever valid XML updates
  const generatePdf = useCallback(async (xml: string) => {
    setPdfLoading(true);
    setPdfError(null);
    try {
      const blob = await postGerarDanfsePdf(xml);
      const nextUrl = URL.createObjectURL(blob);
      setPdfUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : 'Falha ao gerar PDF da DANFSe.');
      setPdfUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    } finally {
      setPdfLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!parsed.valido) {
      setPdfUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setPdfError(null);
      return;
    }

    const timer = setTimeout(() => {
      void generatePdf(xmlContent);
    }, 250);

    return () => clearTimeout(timer);
  }, [xmlContent, parsed.valido, generatePdf]);

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  const handleFilesAdded = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).filter((f) => f.name.toLowerCase().endsWith('.xml'));
    if (files.length === 0) {
      setPdfError('Envie apenas arquivos com extensão .xml de NFS-e.');
      return;
    }

    Promise.all(
      files.map(
        (file) =>
          new Promise<BatchXmlItem>((resolve) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve({
                id: `${Date.now()}-${file.name}`,
                filename: file.name,
                xml: typeof reader.result === 'string' ? reader.result : '',
              });
            reader.readAsText(file);
          })
      )
    ).then((loaded) => {
      setBatchFiles((prev) => [...loaded, ...prev]);
      setActiveFileId(loaded[0].id);
      setXmlContent(loaded[0].xml);
    });
  };

  const handleDownloadPdf = async () => {
    if (!parsed.valido || !parsed.metadata) return;
    let urlToDownload = pdfUrl;
    if (!urlToDownload) {
      const blob = await postGerarDanfsePdf(xmlContent);
      urlToDownload = URL.createObjectURL(blob);
    }
    const link = document.createElement('a');
    link.href = urlToDownload;
    link.download = `DANFSe-${parsed.metadata.numeroNfse}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleClear = () => {
    setXmlContent('');
    setPdfError(null);
    setActiveFileId('');
  };

  const handleLoadSample = () => {
    setXmlContent(SAMPLE_NFSE_DANFSE_XML);
    setActiveFileId('sample-1');
    if (!batchFiles.some((f) => f.id === 'sample-1')) {
      setBatchFiles((prev) => [
        { id: 'sample-1', filename: 'NFSe-20260000482-exemplo.xml', xml: SAMPLE_NFSE_DANFSE_XML },
        ...prev,
      ]);
    }
  };

  const meta = parsed.metadata;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs text-[#7C3AED] dark:text-[#A78BFA]">
            ReceitaFederal/calculadora-rtc-gerador-danfse · commit 3d9b6f0
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Gerador de DANFSe (XML → PDF)
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Converta arquivos XML de NFS-e Padrão Nacional em Documento Auxiliar PDF com validação estrutural instantânea.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleLoadSample}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            Carregar XML de Exemplo
          </button>
          <button
            type="button"
            onClick={() => void handleDownloadPdf()}
            disabled={!parsed.valido || pdfLoading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#7C3AED] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#6D28D9] disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {pdfLoading ? 'Gerando PDF...' : 'Baixar PDF'}
          </button>
        </div>
      </div>

      {/* Split View 50/50 */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Esquerda (6 cols): Drag & Drop + Editor XML */}
        <div className="no-print space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827] lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Entrada XML da NFS-e
            </h2>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Limpar
            </button>
          </div>

          {/* Drag & Drop Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFilesAdded(e.dataTransfer.files);
            }}
            className={`rounded-xl border border-dashed p-5 text-center transition-colors ${
              isDragging
                ? 'border-[#7C3AED] bg-violet-50/70 dark:border-[#A78BFA] dark:bg-violet-950/30'
                : 'border-slate-300 bg-slate-50/70 dark:border-slate-700 dark:bg-slate-900/50'
            }`}
          >
            <FileUp className="mx-auto h-6 w-6 text-[#7C3AED] dark:text-[#A78BFA]" aria-hidden="true" />
            <p className="mt-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
              Arraste arquivos .xml de NFS-e aqui (único ou em lote)
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Compatível com o leiaute Padrão Nacional + tags CBS/IBS da LC 214/2025
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Selecionar arquivos .xml
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".xml,application/xml,text/xml"
              className="sr-only"
              aria-label="Selecionar arquivos XML de NFS-e"
              onChange={(e) => handleFilesAdded(e.target.files)}
            />
          </div>

          {/* Fila de lote se houver arquivos */}
          {batchFiles.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {batchFiles.map((item) => {
                const isSelected = activeFileId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveFileId(item.id);
                      setXmlContent(item.xml);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                      isSelected
                        ? 'border-[#7C3AED] bg-violet-50 text-[#7C3AED] dark:border-[#A78BFA] dark:bg-violet-950/40 dark:text-[#A78BFA]'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
                    }`}
                  >
                    <FileCode2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="max-w-[180px] truncate">{item.filename}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Feedback de validação estrutural em tempo real */}
          <div
            role="status"
            className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs ${
              parsed.valido
                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200'
                : 'border-amber-200 bg-amber-50/70 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200'
            }`}
          >
            {parsed.valido ? (
              <>
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <div>
                  <span className="font-semibold">XML estruturalmente válido</span> — NFS-e nº{' '}
                  <span className="font-mono">{meta?.numeroNfse}</span> pronta para renderização PDF.
                </div>
              </>
            ) : (
              <>
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <div>
                  <span className="font-semibold">Pendência estrutural:</span>{' '}
                  {parsed.erros.join(' ')}
                </div>
              </>
            )}
          </div>

          {pdfError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              {pdfError}
            </div>
          )}

          {/* Editor XML com Realce de Sintaxe */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label
                htmlFor="danfse-xml-editor"
                className="text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Editor XML (edição em tempo real)
              </label>
              <div className="inline-flex items-center gap-1 rounded-md bg-slate-100 p-0.5 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setEditorMode('highlight')}
                  className={`rounded px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    editorMode === 'highlight'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-[#111827] dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Realce XML
                </button>
                <button
                  type="button"
                  onClick={() => setEditorMode('edit')}
                  className={`rounded px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    editorMode === 'edit'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-[#111827] dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Editar Texto
                </button>
              </div>
            </div>

            {editorMode === 'highlight' && xmlContent ? (
              <div
                onClick={() => setEditorMode('edit')}
                role="region"
                aria-label="Visualização com realce de sintaxe XML"
                title="Clique para editar o XML"
                className="max-h-[410px] cursor-text overflow-auto rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100 dark:border-slate-700"
              >
                {xmlContent.split('\n').map((line, lineIdx) => {
                  const tokens = line.split(/(<\/?[\w:?-]+|\s+[\w:]+="[^"]*"|\/?>)/g);
                  return (
                    <div key={lineIdx} className="flex gap-3">
                      <span className="w-6 shrink-0 select-none text-right text-slate-600 tabular-nums">
                        {lineIdx + 1}
                      </span>
                      <span className="whitespace-pre-wrap break-all">
                        {tokens.map((tok, tIdx) => {
                          if (/^<\/?[\w:?-]+$/.test(tok) || tok === '>' || tok === '/>' || tok === '?>') {
                            return (
                              <span key={tIdx} className="text-sky-400">
                                {tok}
                              </span>
                            );
                          }
                          if (/^\s+[\w:]+="[^"]*"$/.test(tok)) {
                            const eq = tok.indexOf('=');
                            return (
                              <span key={tIdx}>
                                <span className="text-amber-300">{tok.slice(0, eq)}</span>
                                <span className="text-slate-400">=</span>
                                <span className="text-emerald-300">{tok.slice(eq + 1)}</span>
                              </span>
                            );
                          }
                          return (
                            <span key={tIdx} className="text-slate-200">
                              {tok}
                            </span>
                          );
                        })}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <textarea
                id="danfse-xml-editor"
                value={xmlContent}
                onChange={(e) => setXmlContent(e.target.value)}
                rows={18}
                spellCheck={false}
                placeholder="Cole aqui o XML da NFS-e..."
                className="w-full rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100 focus:border-[#7C3AED] focus:outline-none dark:border-slate-700"
              />
            )}
          </div>
        </div>

        {/* Direita (6 cols): Metadados + Barra de Ações + Pré-visualização DANFSe */}
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827] lg:col-span-6">
          <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div
              role="tablist"
              aria-label="Modo de visualização da DANFSe"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
            >
              <button
                type="button"
                role="tab"
                aria-selected={previewMode === 'a4'}
                onClick={() => setPreviewMode('a4')}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  previewMode === 'a4'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#111827] dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Folha A4 (DANFSe)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={previewMode === 'pdf'}
                onClick={() => setPreviewMode('pdf')}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  previewMode === 'pdf'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#111827] dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Stream PDF Nativo
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                disabled={!parsed.valido}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                Imprimir
              </button>
              <button
                type="button"
                onClick={() => void handleDownloadPdf()}
                disabled={!parsed.valido || pdfLoading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#7C3AED] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#6D28D9] disabled:opacity-50 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Baixar PDF
              </button>
            </div>
          </div>

          {!meta ? (
            <div className="flex min-h-[460px] flex-col items-center justify-center text-center">
              <FileText className="h-10 w-10 text-slate-300 dark:text-slate-700" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                Nenhum documento pronto para pré-visualização
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                Carregue um XML de NFS-e válido ou clique em &ldquo;Carregar XML de Exemplo&rdquo;.
              </p>
              <button
                type="button"
                onClick={handleLoadSample}
                className="mt-4 rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6D28D9]"
              >
                Carregar XML de Exemplo
              </button>
            </div>
          ) : (
            <>
              {/* Metadados Extraídos */}
              <div className="no-print grid grid-cols-2 gap-3 border-b border-slate-100 pb-4 text-xs dark:border-slate-800 sm:grid-cols-4">
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Nº NFS-e</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-white">
                    {meta.numeroNfse}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Competência</div>
                  <div className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-white">
                    {meta.competencia}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Valor Serviços</div>
                  <div className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                    {formatCurrency(meta.valores.valorServicos)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">CBS + IBS</div>
                  <div className="mt-0.5 font-mono font-semibold tabular-nums text-[#7C3AED] dark:text-[#A78BFA]">
                    {formatCurrency(meta.valores.valorCbs + meta.valores.valorIbs)}
                  </div>
                </div>
              </div>

              {previewMode === 'pdf' && pdfUrl ? (
                <iframe
                  title={`Pré-visualização PDF DANFSe ${meta.numeroNfse}`}
                  src={pdfUrl}
                  className="h-[620px] w-full rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-700"
                />
              ) : (
                /* Folha A4 Fiel ao Padrão Nacional DANFSe */
                <div className="rounded-lg border border-slate-300 bg-white p-6 text-slate-900 shadow-xs">
                  {/* Cabeçalho Oficial DANFSe */}
                  <div className="grid grid-cols-1 gap-4 border border-[#1E3A8A] bg-slate-50 p-4 sm:grid-cols-12">
                    <div className="sm:col-span-8">
                      <p className="text-xs font-bold tracking-wide text-[#1E3A8A]">
                        DANFSe — DOCUMENTO AUXILIAR DA NFS-e
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-600">
                        Padrão Nacional · Reforma Tributária do Consumo (LC 214/2025)
                      </p>
                      <p className="mt-2 break-all font-mono text-[10px] text-slate-700">
                        Chave: {meta.chaveAcesso}
                      </p>
                    </div>
                    <div className="border-t border-slate-200 pt-2 sm:col-span-4 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                      <p className="text-[10px] font-semibold text-slate-500">NÚMERO DA NFS-e</p>
                      <p className="font-mono text-base font-bold tabular-nums text-slate-900">
                        {meta.numeroNfse}
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-slate-600">
                        Verif.: {meta.codigoVerificacao}
                      </p>
                    </div>
                  </div>

                  {/* Prestador & Tomador */}
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="border border-slate-200 p-3">
                      <p className="text-[10px] font-bold text-[#1E3A8A]">1. PRESTADOR DE SERVIÇOS</p>
                      <p className="mt-1 text-xs font-bold text-slate-900">
                        {meta.prestador.razaoSocial}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-slate-600">
                        CNPJ: {meta.prestador.cnpj}
                      </p>
                      <p className="font-mono text-[11px] text-slate-600">
                        IM: {meta.prestador.inscricaoMunicipal} · {meta.prestador.municipioUf}
                      </p>
                    </div>

                    <div className="border border-slate-200 p-3">
                      <p className="text-[10px] font-bold text-[#1E3A8A]">2. TOMADOR DE SERVIÇOS</p>
                      <p className="mt-1 text-xs font-bold text-slate-900">
                        {meta.tomador.razaoSocial}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-slate-600">
                        CPF/CNPJ: {meta.tomador.cpfCnpj}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        {meta.tomador.municipioUf} · {meta.tomador.email}
                      </p>
                    </div>
                  </div>

                  {/* Discriminação */}
                  <div className="mt-4 border border-slate-200 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[10px] font-bold text-[#1E3A8A]">
                        3. DISCRIMINAÇÃO DOS SERVIÇOS
                      </p>
                      <p className="font-mono text-[10px] text-slate-600">
                        cTribNac: {meta.servico.codigoTributacaoNacional} · cClassTrib:{' '}
                        {meta.servico.cClassTrib}
                      </p>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-800">
                      {meta.servico.discriminacao}
                    </p>
                  </div>

                  {/* Valores e Tributos RTC */}
                  <div className="mt-4 border border-slate-200 p-3">
                    <p className="text-[10px] font-bold text-[#1E3A8A]">
                      4. VALORES E TRIBUTAÇÃO RTC (ISSQN / CBS / IBS)
                    </p>
                    <div className="mt-2.5 grid grid-cols-2 gap-x-6 gap-y-2 text-xs sm:grid-cols-3">
                      <div>
                        <span className="block text-[10px] text-slate-500">Valor dos Serviços</span>
                        <span className="font-mono font-semibold tabular-nums">
                          {formatCurrency(meta.valores.valorServicos)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500">Desconto Incond.</span>
                        <span className="font-mono font-semibold tabular-nums">
                          {formatCurrency(meta.valores.descontoIncondicionado)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500">Base de Cálculo</span>
                        <span className="font-mono font-semibold tabular-nums">
                          {formatCurrency(meta.valores.baseCalculo)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500">
                          ISSQN ({meta.valores.aliquotaIss.toFixed(2)}%)
                        </span>
                        <span className="font-mono font-semibold tabular-nums">
                          {formatCurrency(meta.valores.valorIss)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500">
                          CBS ({meta.valores.aliquotaCbs.toFixed(2)}%)
                        </span>
                        <span className="font-mono font-semibold tabular-nums text-[#2563EB]">
                          {formatCurrency(meta.valores.valorCbs)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500">
                          IBS ({meta.valores.aliquotaIbs.toFixed(2)}%)
                        </span>
                        <span className="font-mono font-semibold tabular-nums text-[#059669]">
                          {formatCurrency(meta.valores.valorIbs)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-200 bg-slate-50 px-3 py-2.5">
                      <span className="text-xs font-bold text-[#1E3A8A]">
                        VALOR LÍQUIDO DA NFS-e
                      </span>
                      <span className="font-mono text-base font-bold tabular-nums text-slate-900">
                        {formatCurrency(meta.valores.valorLiquido)}
                      </span>
                    </div>
                  </div>

                  <p className="mt-3 text-[10px] text-slate-500">
                    Documento auxiliar compatível com ReceitaFederal/calculadora-rtc-gerador-danfse
                    (Portaria Cotec nº 342/2026 · Licença MIT). Emissão: {meta.dataEmissao}.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
