import { useRef, useState } from 'react';
import { CheckCircle2, FileCode2, FileUp, Trash2, XCircle } from 'lucide-react';
import type { DanfseParseResult } from '../../engines/xmlTools';
import { XmlRealce } from './XmlRealce';

export interface ArquivoXml {
  id: string;
  filename: string;
  xml: string;
}

interface XmlEntradaProps {
  xml: string;
  onXmlChange: (xml: string) => void;
  arquivos: ArquivoXml[];
  arquivoAtivo: string;
  onSelecionarArquivo: (arquivo: ArquivoXml) => void;
  onArquivosAdicionados: (files: FileList | null) => void;
  onLimpar: () => void;
  parsed: DanfseParseResult;
  erroPdf: string | null;
}

const ABA = (ativa: boolean) =>
  `rounded px-2.5 py-1 text-[11px] font-semibold transition-colors ${
    ativa ? 'bg-white text-slate-900 shadow-xs dark:bg-[#0D1B36] dark:text-white' : 'text-slate-600 dark:text-slate-400'
  }`;

export function XmlEntrada({
  xml,
  onXmlChange,
  arquivos,
  arquivoAtivo,
  onSelecionarArquivo,
  onArquivosAdicionados,
  onLimpar,
  parsed,
  erroPdf,
}: XmlEntradaProps) {
  const [arrastando, setArrastando] = useState(false);
  const [modoEditor, setModoEditor] = useState<'realce' | 'editar'>('realce');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const meta = parsed.metadata;

  return (
    <div className="no-print space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0D1B36] lg:col-span-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Entrada XML da NFS-e</h2>
        <button
          type="button"
          onClick={onLimpar}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Limpar
        </button>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setArrastando(true);
        }}
        onDragLeave={() => setArrastando(false)}
        onDrop={(e) => {
          e.preventDefault();
          setArrastando(false);
          onArquivosAdicionados(e.dataTransfer.files);
        }}
        className={`rounded-xl border border-dashed p-5 text-center transition-colors ${
          arrastando
            ? 'border-[#8A6A00] bg-yellow-50/70 dark:border-[#FFDF00] dark:bg-yellow-950/30'
            : 'border-slate-300 bg-slate-50/70 dark:border-slate-700 dark:bg-slate-900/50'
        }`}
      >
        <FileUp className="mx-auto h-6 w-6 text-[#8A6A00] dark:text-[#FFDF00]" aria-hidden="true" />
        <p className="mt-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
          Arraste arquivos .xml de NFS-e aqui (um ou vários)
        </p>
        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
          Leitura simplificada de campos do leiaute nacional, incluindo o grupo IBSCBS
        </p>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Selecionar arquivos .xml
        </button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".xml,application/xml,text/xml"
          className="sr-only"
          aria-label="Selecionar arquivos XML de NFS-e"
          onChange={(e) => onArquivosAdicionados(e.target.files)}
        />
      </div>

      {arquivos.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {arquivos.map((item) => {
            const ativo = arquivoAtivo === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelecionarArquivo(item)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                  ativo
                    ? 'border-[#8A6A00] bg-yellow-50 text-[#8A6A00] dark:border-[#FFDF00] dark:bg-yellow-950/40 dark:text-[#FFDF00]'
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
              <span className="font-semibold">Campos mínimos encontrados</span> — NFS-e nº{' '}
              <span className="font-mono">{meta?.numeroNfse}</span>. Esta leitura não valida o XML contra o esquema oficial.
              {meta && meta.camposAusentes.length > 0 && (
                <span className="mt-1 block">Campos ausentes (aparecem como "Não informado"): {meta.camposAusentes.join(', ')}.</span>
              )}
            </div>
          </>
        ) : (
          <>
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <div>
              <span className="font-semibold">Pendência:</span> {parsed.erros.join(' ')}
            </div>
          </>
        )}
      </div>

      {erroPdf && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {erroPdf}
        </div>
      )}

      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <label htmlFor="danfse-xml-editor" className="text-xs font-medium text-slate-700 dark:text-slate-300">
            Editor XML (edição em tempo real)
          </label>
          <div className="inline-flex items-center gap-1 rounded-md bg-slate-100 p-0.5 dark:bg-slate-800">
            <button type="button" onClick={() => setModoEditor('realce')} className={ABA(modoEditor === 'realce')}>
              Realce XML
            </button>
            <button type="button" onClick={() => setModoEditor('editar')} className={ABA(modoEditor === 'editar')}>
              Editar Texto
            </button>
          </div>
        </div>
        {modoEditor === 'realce' && xml ? (
          <XmlRealce xml={xml} onClick={() => setModoEditor('editar')} />
        ) : (
          <textarea
            id="danfse-xml-editor"
            value={xml}
            onChange={(e) => onXmlChange(e.target.value)}
            rows={18}
            spellCheck={false}
            placeholder="Cole aqui o XML da NFS-e..."
            className="w-full rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100 focus:border-[#8A6A00] focus:outline-none dark:border-slate-700"
          />
        )}
      </div>
    </div>
  );
}
