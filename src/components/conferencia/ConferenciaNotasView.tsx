import { useMemo, useRef, useState, type DragEvent } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronRight, Download, FileUp, Info, Lock, Trash2, XCircle } from 'lucide-react';
import {
  FONTE_CONFERENCIA,
  LIMITES_CONFERENCIA,
  NOME_TRIBUTO,
  ROTULO_SENTIDO,
  conferirNota,
  gerarCsvConferencia,
  resumirPorMes,
  rotuloSituacao,
  type Apontamento,
  type ConferenciaNota,
  type SituacaoConta,
  type SituacaoNota,
} from '../../engines/conferenciaNotas';
import { ViewHeader } from '../shared/ViewHeader';
import { BUTTON_PRIMARY_CLASS, CARD_CLASS, INPUT_CLASS, LABEL_CLASS } from '../shared/ui';
import exemploNfe from '../../engines/__fixtures__/nfe_valido.xml?raw';
import exemploNfce from '../../engines/__fixtures__/nfce_valido.xml?raw';
import exemploNfse from '../../engines/__fixtures__/nfse_valido_com_IBSCBS.xml?raw';

const MAX_ARQUIVOS = 1000;
const MAX_TAMANHO = 5 * 1024 * 1024;

const COR_SITUACAO: Record<SituacaoConta | SituacaoNota, string> = {
  confere: 'bg-[#009C3B]/10 text-[#006B28] dark:bg-[#009C3B]/20 dark:text-[#6EE7A0]',
  arredondamento: 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200',
  atencao: 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200',
  diverge: 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300',
  nao_conferido: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

function Situacao({ s }: { s: SituacaoConta | SituacaoNota }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${COR_SITUACAO[s]}`}>
      {rotuloSituacao(s)}
    </span>
  );
}

function reais(valor: string | null): string {
  if (valor === null) return '—';
  return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function percentual(valor: string | null): string {
  return valor === null ? '—' : `${valor.replace('.', ',')}%`;
}

function dataBr(iso: string | null): string {
  if (!iso) return '—';
  const [a, m, d] = iso.split('-');
  return d ? `${d}/${m}/${a}` : `${m}/${a}`;
}

function documentoBr(doc: string | null): string {
  if (!doc) return '—';
  if (doc.length === 14) return doc.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
  if (doc.length === 11) return doc.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
  return doc;
}

function IconeApontamento({ nivel }: { nivel: Apontamento['nivel'] }) {
  if (nivel === 'erro') return <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" aria-label="Erro" />;
  if (nivel === 'alerta') return <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" aria-label="Atenção" />;
  return <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B4FB3] dark:text-[#8DB4F5]" aria-label="Informação" />;
}

function ListaApontamentos({ itens }: { itens: Apontamento[] }) {
  if (itens.length === 0) return null;
  return (
    <ul className="space-y-1">
      {itens.map((a, i) => (
        <li key={i} className="flex items-start gap-1.5 text-xs text-slate-700 dark:text-slate-300">
          <IconeApontamento nivel={a.nivel} />
          <span>{a.mensagem}</span>
        </li>
      ))}
    </ul>
  );
}

function DetalheNota({ nota }: { nota: ConferenciaNota }) {
  return (
    <div className="space-y-4 bg-slate-50 px-4 py-4 dark:bg-slate-900/50">
      <div className="grid gap-2 text-xs text-slate-600 dark:text-slate-300 sm:grid-cols-2">
        <p>
          <span className="font-semibold">Emitente:</span> {nota.emitente.nome ?? '—'} ({documentoBr(nota.emitente.documento)})
        </p>
        <p>
          <span className="font-semibold">Destinatário/tomador:</span> {nota.destinatario.nome ?? '—'} (
          {documentoBr(nota.destinatario.documento)})
        </p>
        {nota.chave && (
          <p className="break-all sm:col-span-2">
            <span className="font-semibold">Chave:</span> <span className="font-mono">{nota.chave}</span>
          </p>
        )}
      </div>
      <ListaApontamentos itens={nota.apontamentos} />
      {nota.itens.map((item) => (
        <div key={item.numero} className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-[#0D1B36]">
          <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
            Item {item.numero}
            {item.descricao ? ` — ${item.descricao}` : ''}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            CST {item.cst ?? '—'} · cClassTrib {item.cClassTrib ?? '—'}
            {item.classificacao ? ` (${item.classificacao})` : ''} · Base {reais(item.base)}
          </p>
          {item.tributos.length > 0 && (
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="text-[11px] uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-1 pr-3 font-medium">Tributo</th>
                    <th className="py-1 pr-3 font-medium">Alíquota</th>
                    <th className="py-1 pr-3 font-medium">Redução</th>
                    <th className="py-1 pr-3 font-medium">Efetiva (nota / conta)</th>
                    <th className="py-1 pr-3 font-medium">Valor na nota</th>
                    <th className="py-1 pr-3 font-medium">Valor pela conta</th>
                    <th className="py-1 font-medium">Situação</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums text-slate-800 dark:text-slate-200">
                  {item.tributos.map((t) => (
                    <tr key={t.tributo} className="border-t border-slate-100 dark:border-slate-800" title={t.mensagem}>
                      <td className="py-1.5 pr-3 font-medium">{NOME_TRIBUTO[t.tributo]}</td>
                      <td className="py-1.5 pr-3">{percentual(t.aliquota)}</td>
                      <td className="py-1.5 pr-3">{percentual(t.reducao)}</td>
                      <td className="py-1.5 pr-3">
                        {percentual(t.aliquotaEfetiva)} / {percentual(t.aliquotaEfetivaCalculada)}
                      </td>
                      <td className="py-1.5 pr-3">{reais(t.valorNota)}</td>
                      <td className="py-1.5 pr-3">{reais(t.valorCalculado)}</td>
                      <td className="py-1.5">
                        <Situacao s={t.situacao} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="mt-2 space-y-1">
            {item.tributos
              .filter((t) => t.situacao !== 'confere')
              .map((t) => (
                <p key={t.tributo} className="text-xs text-slate-700 dark:text-slate-300">
                  {t.mensagem}
                </p>
              ))}
            <ListaApontamentos itens={item.apontamentos} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ConferenciaNotasView() {
  const [notas, setNotas] = useState<ConferenciaNota[]>([]);
  const [meuDocumento, setMeuDocumento] = useState('');
  const [aberta, setAberta] = useState<string | null>(null);
  const [soProblemas, setSoProblemas] = useState(false);
  const [lendo, setLendo] = useState(false);
  const [avisoEntrada, setAvisoEntrada] = useState<string | null>(null);
  const [arrastando, setArrastando] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  // Guarda os textos para refazer a conferência se o CPF/CNPJ mudar.
  const textos = useRef<Array<{ nome: string; xml: string }>>([]);

  const reconferir = (lista: Array<{ nome: string; xml: string }>, doc: string) =>
    setNotas(lista.map((a) => conferirNota(a.xml, a.nome, { meuDocumento: doc })));

  async function lerArquivos(arquivos: FileList | File[]) {
    const lista = [...arquivos];
    const avisos: string[] = [];
    const aceitos = lista.filter((f) => {
      if (!/\.xml$/i.test(f.name)) {
        avisos.push(`${f.name}: não é .xml`);
        return false;
      }
      if (f.size > MAX_TAMANHO) {
        avisos.push(`${f.name}: maior que 5 MB`);
        return false;
      }
      return true;
    });
    const espaco = MAX_ARQUIVOS - textos.current.length;
    if (aceitos.length > espaco) avisos.push(`Limite de ${MAX_ARQUIVOS} arquivos por vez: ${aceitos.length - espaco} ficaram de fora.`);
    setLendo(true);
    try {
      const novos = await Promise.all(aceitos.slice(0, Math.max(espaco, 0)).map(async (f) => ({ nome: f.name, xml: await f.text() })));
      textos.current = [...textos.current, ...novos];
      reconferir(textos.current, meuDocumento);
    } finally {
      setLendo(false);
    }
    setAvisoEntrada(avisos.length ? `Arquivos ignorados: ${avisos.slice(0, 5).join('; ')}${avisos.length > 5 ? ` e mais ${avisos.length - 5}` : ''}.` : null);
  }

  function carregarExemplos() {
    textos.current = [
      { nome: 'exemplo-oficial-nfe.xml', xml: exemploNfe },
      { nome: 'exemplo-oficial-nfce.xml', xml: exemploNfce },
      { nome: 'exemplo-oficial-nfse.xml', xml: exemploNfse },
    ];
    setAvisoEntrada(null);
    reconferir(textos.current, meuDocumento);
  }

  function limpar() {
    textos.current = [];
    setNotas([]);
    setAberta(null);
    setAvisoEntrada(null);
    if (inputRef.current) inputRef.current.value = '';
  }

  function baixarCsv() {
    const blob = new Blob([gerarCsvConferencia(notas)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `conferencia-notas-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function aoSoltar(e: DragEvent) {
    e.preventDefault();
    setArrastando(false);
    if (e.dataTransfer.files.length) void lerArquivos(e.dataTransfer.files);
  }

  const contagem = useMemo(() => {
    const c = { confere: 0, atencao: 0, diverge: 0, nao_conferido: 0 };
    for (const n of notas) c[n.situacao] += 1;
    return c;
  }, [notas]);
  const resumo = useMemo(() => resumirPorMes(notas), [notas]);
  const visiveis = soProblemas ? notas.filter((n) => n.situacao !== 'confere') : notas;
  const temDocumento = meuDocumento.replace(/\D/g, '').length > 0;

  return (
    <div className="space-y-6">
      <ViewHeader
        titulo="Conferir notas fiscais (XML)"
        descricao="Confere CBS e IBS de várias NF-e, NFC-e e NFS-e de uma vez: todos os itens, a conta com redução e diferimento, os códigos da tabela oficial e a alíquota do ano."
        referenciaId="regime-regular"
      />

      <div className={`${CARD_CLASS} space-y-4`}>
        <div className="flex items-start gap-2 rounded-lg border border-[#009C3B]/30 bg-[#009C3B]/5 px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-200">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#009C3B]" aria-hidden="true" />
          <span>
            <strong>Os arquivos ficam no seu computador.</strong> A conferência é feita no próprio navegador; nada é enviado ao
            servidor nem guardado. Ao fechar ou recarregar a página, tudo é apagado.
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-[1fr_280px]">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setArrastando(true);
            }}
            onDragLeave={() => setArrastando(false)}
            onDrop={aoSoltar}
            className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
              arrastando
                ? 'border-[#009C3B] bg-[#009C3B]/5'
                : 'border-slate-300 dark:border-slate-700'
            }`}
          >
            <FileUp className="h-8 w-8 text-[#002776] dark:text-[#8DB4F5]" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-800 dark:text-slate-100">Arraste os arquivos XML para cá</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              ou{' '}
              <button type="button" onClick={() => inputRef.current?.click()} className="font-semibold text-[#002776] underline dark:text-[#8DB4F5]">
                escolha no computador
              </button>{' '}
              (pode selecionar vários; até {MAX_ARQUIVOS} por vez)
            </p>
            <input
              ref={inputRef}
              type="file"
              multiple
              accept=".xml,text/xml,application/xml"
              className="sr-only"
              aria-label="Escolher arquivos XML de notas fiscais"
              onChange={(e) => e.target.files && void lerArquivos(e.target.files)}
            />
            {lendo && <p className="text-xs text-slate-500">Lendo arquivos…</p>}
          </div>

          <div className="space-y-3">
            <label className={LABEL_CLASS} htmlFor="meu-documento">
              Seu CNPJ ou CPF (opcional)
              <input
                id="meu-documento"
                inputMode="numeric"
                autoComplete="off"
                value={meuDocumento}
                onChange={(e) => {
                  setMeuDocumento(e.target.value);
                  reconferir(textos.current, e.target.value);
                }}
                placeholder="Ex.: 12.345.678/0001-90"
                className={INPUT_CLASS}
              />
            </label>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Serve para separar notas <strong>emitidas</strong> e <strong>recebidas</strong>. Com só os 8 primeiros dígitos do CNPJ,
              vale para todas as filiais.
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={carregarExemplos} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
                Usar exemplos oficiais
              </button>
              {notas.length > 0 && (
                <button type="button" onClick={limpar} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800">
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Limpar
                </button>
              )}
            </div>
          </div>
        </div>

        {avisoEntrada && (
          <p role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            {avisoEntrada}
          </p>
        )}
      </div>

      {notas.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              { rotulo: 'Notas', valor: notas.length, cor: 'text-slate-900 dark:text-white', icone: null },
              { rotulo: 'Conferem', valor: contagem.confere, cor: 'text-[#009C3B]', icone: CheckCircle2 },
              { rotulo: 'Atenção', valor: contagem.atencao, cor: 'text-amber-600', icone: AlertTriangle },
              { rotulo: 'Divergem', valor: contagem.diverge, cor: 'text-red-600', icone: XCircle },
              { rotulo: 'Não lidas', valor: contagem.nao_conferido, cor: 'text-slate-500', icone: Info },
            ].map(({ rotulo, valor, cor, icone: Icone }) => (
              <div key={rotulo} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0D1B36]">
                <p className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  {Icone && <Icone className={`h-3.5 w-3.5 ${cor}`} aria-hidden="true" />}
                  {rotulo}
                </p>
                <p className={`mt-1 text-2xl font-bold tabular-nums ${cor}`}>{valor}</p>
              </div>
            ))}
          </div>

          <div className={CARD_CLASS}>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Resumo por mês</h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Valores como estão nas notas (não os recalculados). Mês de competência: na NFS-e, a data de competência; nas
              demais, a data de emissão.
            </p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="text-xs text-slate-500 dark:text-slate-400">
                  <tr className="border-b border-slate-200 dark:border-slate-700">
                    <th className="py-2 pr-3 font-medium">Mês</th>
                    {temDocumento && <th className="py-2 pr-3 font-medium">Notas</th>}
                    <th className="py-2 pr-3 text-right font-medium">Quantidade</th>
                    <th className="py-2 pr-3 text-right font-medium">CBS</th>
                    <th className="py-2 pr-3 text-right font-medium">IBS estadual</th>
                    <th className="py-2 pr-3 text-right font-medium">IBS municipal</th>
                    <th className="py-2 text-right font-medium">Com problema</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums text-slate-800 dark:text-slate-200">
                  {resumo.map((r) => (
                    <tr key={`${r.competencia}-${r.sentido}`} className="border-b border-slate-100 dark:border-slate-800">
                      <td className="py-2 pr-3">{r.competencia === 'sem data' ? 'Sem data' : dataBr(r.competencia)}</td>
                      {temDocumento && <td className="py-2 pr-3">{ROTULO_SENTIDO[r.sentido] === '—' ? 'De terceiros' : `${ROTULO_SENTIDO[r.sentido]}s`}</td>}
                      <td className="py-2 pr-3 text-right">{r.quantidade}</td>
                      <td className="py-2 pr-3 text-right">{reais(r.totais.CBS)}</td>
                      <td className="py-2 pr-3 text-right">{reais(r.totais.IBSUF)}</td>
                      <td className="py-2 pr-3 text-right">{reais(r.totais.IBSMun)}</td>
                      <td className="py-2 text-right">{r.atencao + r.diverge > 0 ? r.atencao + r.diverge : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className={CARD_CLASS}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">Notas</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Clique numa nota para ver item por item.</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                  <input type="checkbox" checked={soProblemas} onChange={(e) => setSoProblemas(e.target.checked)} />
                  Só as que têm problema
                </label>
                <button type="button" onClick={baixarCsv} className={BUTTON_PRIMARY_CLASS}>
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Baixar planilha (CSV)
                </button>
              </div>
            </div>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="text-xs text-slate-500 dark:text-slate-400">
                  <tr className="border-b border-slate-200 dark:border-slate-700">
                    <th className="py-2 pr-2 font-medium" aria-label="Abrir" />
                    <th className="py-2 pr-3 font-medium">Arquivo</th>
                    <th className="py-2 pr-3 font-medium">Tipo / nº</th>
                    <th className="py-2 pr-3 font-medium">Emissão</th>
                    {temDocumento && <th className="py-2 pr-3 font-medium">Sentido</th>}
                    <th className="py-2 pr-3 text-right font-medium">CBS</th>
                    <th className="py-2 pr-3 text-right font-medium">IBS</th>
                    <th className="py-2 font-medium">Situação</th>
                  </tr>
                </thead>
                <tbody className="text-slate-800 dark:text-slate-200">
                  {visiveis.map((n, idx) => {
                    const chave = `${n.arquivo}-${idx}`;
                    const ibs =
                      n.totais.IBSUF === null && n.totais.IBSMun === null
                        ? null
                        : (Number(n.totais.IBSUF ?? 0) + Number(n.totais.IBSMun ?? 0)).toFixed(2);
                    const estaAberta = aberta === chave;
                    return (
                      <FragmentoNota
                        key={chave}
                        nota={n}
                        aberta={estaAberta}
                        alternar={() => setAberta(estaAberta ? null : chave)}
                        ibs={ibs}
                        temDocumento={temDocumento}
                      />
                    );
                  })}
                </tbody>
              </table>
              {visiveis.length === 0 && <p className="py-6 text-center text-sm text-slate-500">Nenhuma nota com problema. 🎉</p>}
            </div>
          </div>
        </>
      )}

      <div className="space-y-1 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#0D1B36] dark:text-slate-300">
        <p>
          <strong>O que é conferido:</strong> cClassTrib na tabela oficial e CST coerente; redução de alíquota contra a tabela
          oficial; alíquota efetiva; valor = base × alíquota efetiva ÷ 100 (arredondamento HALF_EVEN) menos o diferimento; soma
          dos itens contra o total da nota; alíquota do ano — <strong>oficial em 2026</strong>, <strong>fixada pelo Senado em 2027</strong>{' '}
          e <strong>estimativa do app</strong> de 2028 em diante (de 2027 em diante, só informa).
        </p>
        <p>
          <strong>O que não é conferido:</strong> a base de cálculo, o valor do diferimento, a devolução de tributos, monofasia,
          créditos presumidos, a assinatura e a situação da nota na SEFAZ ou no Ambiente Nacional.
        </p>
        <p className="text-slate-500 dark:text-slate-400">{LIMITES_CONFERENCIA}</p>
        <p className="text-slate-500 dark:text-slate-400">Fonte: {FONTE_CONFERENCIA}</p>
      </div>
    </div>
  );
}

function FragmentoNota({
  nota: n,
  aberta,
  alternar,
  ibs,
  temDocumento,
}: {
  nota: ConferenciaNota;
  aberta: boolean;
  alternar: () => void;
  ibs: string | null;
  temDocumento: boolean;
}) {
  const Seta = aberta ? ChevronDown : ChevronRight;
  return (
    <>
      <tr className="cursor-pointer border-b border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50" onClick={alternar}>
        <td className="py-2 pr-2">
          <button type="button" aria-expanded={aberta} aria-label={`${aberta ? 'Fechar' : 'Abrir'} detalhes de ${n.arquivo}`} onClick={(e) => { e.stopPropagation(); alternar(); }}>
            <Seta className="h-4 w-4 text-slate-500" aria-hidden="true" />
          </button>
        </td>
        <td className="max-w-[220px] truncate py-2 pr-3 font-mono text-xs" title={n.arquivo}>
          {n.arquivo}
        </td>
        <td className="py-2 pr-3 whitespace-nowrap">
          {n.tipo === 'desconhecido' ? '—' : n.tipo} {n.numero ? `nº ${n.numero}` : ''}
        </td>
        <td className="py-2 pr-3 whitespace-nowrap tabular-nums">{dataBr(n.dataEmissao)}</td>
        {temDocumento && <td className="py-2 pr-3">{ROTULO_SENTIDO[n.sentido]}</td>}
        <td className="py-2 pr-3 text-right tabular-nums">{reais(n.totais.CBS)}</td>
        <td className="py-2 pr-3 text-right tabular-nums">{reais(ibs)}</td>
        <td className="py-2">
          <Situacao s={n.situacao} />
        </td>
      </tr>
      {aberta && (
        <tr>
          <td colSpan={temDocumento ? 8 : 7} className="p-0">
            <DetalheNota nota={n} />
          </td>
        </tr>
      )}
    </>
  );
}
