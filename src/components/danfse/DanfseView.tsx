import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, FileText, Printer } from 'lucide-react';
import { SAMPLE_NFSE_DANFSE_XML, parseNfseXml } from '../../engines/xmlTools';
import { postGerarDanfsePdf } from '../../utils/api';
import { formatCurrency } from '../../utils/formatters';
import { ViewHeader } from '../shared/ViewHeader';
import { FolhaA4Preview } from './FolhaA4Preview';
import { XmlEntrada, type ArquivoXml } from './XmlEntrada';

const EXEMPLO: ArquivoXml = { id: 'sample-1', filename: 'NFSe-exemplo-ficticio.xml', xml: SAMPLE_NFSE_DANFSE_XML };

const ABA = (ativa: boolean) =>
  `rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
    ativa ? 'bg-white text-slate-900 shadow-xs dark:bg-[#0D1B36] dark:text-white' : 'text-slate-600 dark:text-slate-300'
  }`;

function lerArquivo(file: File): Promise<ArquivoXml> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve({
        id: `${Date.now()}-${file.name}`,
        filename: file.name,
        xml: typeof reader.result === 'string' ? reader.result : '',
      });
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

export function DanfseView() {
  const [xml, setXml] = useState(SAMPLE_NFSE_DANFSE_XML);
  const [arquivos, setArquivos] = useState<ArquivoXml[]>([EXEMPLO]);
  const [arquivoAtivo, setArquivoAtivo] = useState<string>(EXEMPLO.id);
  const [modoPreview, setModoPreview] = useState<'a4' | 'pdf'>('a4');
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [erroPdf, setErroPdf] = useState<string | null>(null);

  const parsed = useMemo(() => parseNfseXml(xml), [xml]);
  const meta = parsed.metadata;

  const trocarUrl = (url: string | null) =>
    setPdfUrl((anterior) => {
      if (anterior) URL.revokeObjectURL(anterior);
      return url;
    });

  const gerarPdf = useCallback(async (conteudo: string) => {
    setPdfLoading(true);
    setErroPdf(null);
    try {
      trocarUrl(URL.createObjectURL(await postGerarDanfsePdf(conteudo)));
    } catch (err) {
      setErroPdf(err instanceof Error ? err.message : 'Falha ao gerar o PDF.');
      trocarUrl(null);
    } finally {
      setPdfLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!parsed.valido) {
      trocarUrl(null);
      setErroPdf(null);
      return;
    }
    const timer = setTimeout(() => void gerarPdf(xml), 250);
    return () => clearTimeout(timer);
  }, [xml, parsed.valido, gerarPdf]);

  useEffect(() => () => {
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
  }, [pdfUrl]);

  const adicionarArquivos = (lista: FileList | null) => {
    if (!lista || lista.length === 0) return;
    const files = Array.from(lista).filter((f) => f.name.toLowerCase().endsWith('.xml'));
    if (files.length === 0) {
      setErroPdf('Envie apenas arquivos com extensão .xml de NFS-e.');
      return;
    }
    Promise.all(files.map(lerArquivo))
      .then((carregados) => {
        setArquivos((prev) => [...carregados, ...prev]);
        setArquivoAtivo(carregados[0].id);
        setXml(carregados[0].xml);
      })
      .catch(() => setErroPdf('Não foi possível ler o arquivo XML.'));
  };

  const baixarPdf = async () => {
    if (!parsed.valido || !meta) return;
    const url = pdfUrl ?? URL.createObjectURL(await postGerarDanfsePdf(xml));
    const link = document.createElement('a');
    link.href = url;
    link.download = `resumo-nfse-${meta.numeroNfse}-nao-oficial.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const carregarExemplo = () => {
    setXml(SAMPLE_NFSE_DANFSE_XML);
    setArquivoAtivo(EXEMPLO.id);
    if (!arquivos.some((f) => f.id === EXEMPLO.id)) setArquivos((prev) => [EXEMPLO, ...prev]);
  };

  return (
    <div className="space-y-6">
      <div className="no-print">
        <ViewHeader
          titulo="Resumo da NFS-e em PDF (XML → PDF)"
          descricao="Gera um documento auxiliar SIMPLIFICADO a partir do XML da NFS-e. Não segue o leiaute oficial da DANFSe e não tem valor fiscal."
          referenciaId="gerador-danfse"
        >
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={carregarExemplo}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Carregar XML de Exemplo
            </button>
            <button
              type="button"
              onClick={() => void baixarPdf()}
              disabled={!parsed.valido || pdfLoading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#8A6A00] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#715600] disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {pdfLoading ? 'Gerando PDF...' : 'Baixar PDF'}
            </button>
          </div>
        </ViewHeader>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <XmlEntrada
          xml={xml}
          onXmlChange={setXml}
          arquivos={arquivos}
          arquivoAtivo={arquivoAtivo}
          onSelecionarArquivo={(a) => {
            setArquivoAtivo(a.id);
            setXml(a.xml);
          }}
          onArquivosAdicionados={adicionarArquivos}
          onLimpar={() => {
            setXml('');
            setErroPdf(null);
            setArquivoAtivo('');
          }}
          parsed={parsed}
          erroPdf={erroPdf}
        />

        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0D1B36] lg:col-span-6">
          <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div role="tablist" aria-label="Modo de visualização" className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              <button type="button" role="tab" aria-selected={modoPreview === 'a4'} onClick={() => setModoPreview('a4')} className={ABA(modoPreview === 'a4')}>
                Folha A4 (prévia)
              </button>
              <button type="button" role="tab" aria-selected={modoPreview === 'pdf'} onClick={() => setModoPreview('pdf')} className={ABA(modoPreview === 'pdf')}>
                PDF gerado
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                disabled={!parsed.valido}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                Imprimir
              </button>
              <button
                type="button"
                onClick={() => void baixarPdf()}
                disabled={!parsed.valido || pdfLoading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#8A6A00] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#715600] disabled:opacity-50 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Baixar PDF
              </button>
            </div>
          </div>

          {!meta ? (
            <div className="flex min-h-[460px] flex-col items-center justify-center text-center">
              <FileText className="h-10 w-10 text-slate-300 dark:text-slate-700" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">Nenhum documento pronto para pré-visualização</p>
              <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                Carregue um XML de NFS-e ou clique em &ldquo;Carregar XML de Exemplo&rdquo;.
              </p>
              <button
                type="button"
                onClick={carregarExemplo}
                className="mt-4 rounded-lg bg-[#8A6A00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#715600]"
              >
                Carregar XML de Exemplo
              </button>
            </div>
          ) : (
            <>
              <div className="no-print grid grid-cols-2 gap-3 border-b border-slate-100 pb-4 text-xs dark:border-slate-800 sm:grid-cols-4">
                {[
                  { rotulo: 'Nº NFS-e', valor: meta.numeroNfse },
                  { rotulo: 'Competência', valor: meta.competencia },
                  { rotulo: 'Valor Serviços', valor: meta.valores.valorServicos === null ? 'Não informado' : formatCurrency(meta.valores.valorServicos) },
                  {
                    rotulo: 'CBS + IBS (do XML)',
                    valor:
                      meta.valores.valorCbs === null || meta.valores.valorIbs === null
                        ? 'Não informado'
                        : formatCurrency(meta.valores.valorCbs + meta.valores.valorIbs),
                  },
                ].map((c) => (
                  <div key={c.rotulo}>
                    <div className="text-slate-500 dark:text-slate-400">{c.rotulo}</div>
                    <div className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900 dark:text-white">{c.valor}</div>
                  </div>
                ))}
              </div>
              {modoPreview === 'pdf' && pdfUrl ? (
                <iframe
                  title={`Pré-visualização do PDF da NFS-e ${meta.numeroNfse}`}
                  src={pdfUrl}
                  className="h-[620px] w-full rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-700"
                />
              ) : (
                <FolhaA4Preview meta={meta} />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
