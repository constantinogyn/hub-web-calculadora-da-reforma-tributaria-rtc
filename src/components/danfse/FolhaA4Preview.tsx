import { AVISO_PDF_DANFSE } from '../../engines/referencias';
import { NAO_INFORMADO, type DanfseMetadata } from '../../engines/types';
import { formatCurrency } from '../../utils/formatters';

function moeda(valor: number | null): string {
  return valor === null ? NAO_INFORMADO : formatCurrency(valor);
}

function pct(valor: number | null): string {
  return valor === null ? 'n/i' : `${valor.toFixed(2)}%`;
}

/** Pré-visualização em tela do resumo da NFS-e (leiaute simplificado, não oficial). */
export function FolhaA4Preview({ meta }: { meta: DanfseMetadata }) {
  const v = meta.valores;
  const campos: Array<{ rotulo: string; valor: string; cor?: string }> = [
    { rotulo: 'Valor dos Serviços', valor: moeda(v.valorServicos) },
    { rotulo: 'Desconto Incond.', valor: moeda(v.descontoIncondicionado ?? 0) },
    { rotulo: 'Base de Cálculo (ISS)', valor: moeda(v.baseCalculo) },
    { rotulo: `ISSQN (${pct(v.aliquotaIss)})`, valor: moeda(v.valorIss) },
    { rotulo: `CBS (${pct(v.aliquotaCbs)})`, valor: moeda(v.valorCbs), cor: 'text-[#0B4FB3]' },
    { rotulo: `IBS (${pct(v.aliquotaIbs)})`, valor: moeda(v.valorIbs), cor: 'text-[#008A34]' },
  ];

  return (
    <div className="rounded-lg border border-slate-300 bg-white p-6 text-slate-900 shadow-xs">
      <div className="mb-3 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-900">
        {AVISO_PDF_DANFSE}
      </div>

      <div className="grid grid-cols-1 gap-4 border border-[#002776] bg-slate-50 p-4 sm:grid-cols-12">
        <div className="sm:col-span-8">
          <p className="text-xs font-bold tracking-wide text-[#002776]">RESUMO DA NFS-e (DOCUMENTO NÃO OFICIAL)</p>
          <p className="mt-0.5 text-[11px] text-slate-600">Leiaute simplificado do simulador · não substitui a DANFSe oficial</p>
          <p className="mt-2 break-all font-mono text-[10px] text-slate-700">Chave: {meta.chaveAcesso}</p>
        </div>
        <div className="border-t border-slate-200 pt-2 sm:col-span-4 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
          <p className="text-[10px] font-semibold text-slate-500">NÚMERO DA NFS-e</p>
          <p className="font-mono text-base font-bold tabular-nums text-slate-900">{meta.numeroNfse}</p>
          <p className="mt-1 font-mono text-[10px] text-slate-600">Verif.: {meta.codigoVerificacao}</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="border border-slate-200 p-3">
          <p className="text-[10px] font-bold text-[#002776]">1. PRESTADOR DE SERVIÇOS</p>
          <p className="mt-1 text-xs font-bold text-slate-900">{meta.prestador.razaoSocial}</p>
          <p className="mt-1 font-mono text-[11px] text-slate-600">CNPJ: {meta.prestador.cnpj}</p>
          <p className="font-mono text-[11px] text-slate-600">
            IM: {meta.prestador.inscricaoMunicipal} · {meta.prestador.municipioUf}
          </p>
        </div>
        <div className="border border-slate-200 p-3">
          <p className="text-[10px] font-bold text-[#002776]">2. TOMADOR DE SERVIÇOS</p>
          <p className="mt-1 text-xs font-bold text-slate-900">{meta.tomador.razaoSocial}</p>
          <p className="mt-1 font-mono text-[11px] text-slate-600">CPF/CNPJ: {meta.tomador.cpfCnpj}</p>
          <p className="text-[11px] text-slate-600">
            {meta.tomador.municipioUf} · {meta.tomador.email}
          </p>
        </div>
      </div>

      <div className="mt-4 border border-slate-200 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10px] font-bold text-[#002776]">3. DISCRIMINAÇÃO DOS SERVIÇOS</p>
          <p className="font-mono text-[10px] text-slate-600">
            cTribNac: {meta.servico.codigoTributacaoNacional} · cClassTrib: {meta.servico.cClassTrib}
          </p>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-800">{meta.servico.discriminacao}</p>
      </div>

      <div className="mt-4 border border-slate-200 p-3">
        <p className="text-[10px] font-bold text-[#002776]">4. VALORES LIDOS DO XML (ISSQN / CBS / IBS)</p>
        <div className="mt-2.5 grid grid-cols-2 gap-x-6 gap-y-2 text-xs sm:grid-cols-3">
          {campos.map((c) => (
            <div key={c.rotulo}>
              <span className="block text-[10px] text-slate-500">{c.rotulo}</span>
              <span className={`font-mono font-semibold tabular-nums ${c.cor ?? ''}`}>{c.valor}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-slate-200 bg-slate-50 px-3 py-2.5">
          <span className="text-xs font-bold text-[#002776]">VALOR LÍQUIDO DA NFS-e</span>
          <span className="font-mono text-base font-bold tabular-nums text-slate-900">{moeda(v.valorLiquido)}</span>
        </div>
      </div>

      <p className="mt-3 text-[10px] text-slate-500">
        Emissão: {meta.dataEmissao}.{' '}
        {meta.camposAusentes.length > 0
          ? `Campos ausentes no XML: ${meta.camposAusentes.join(', ')}.`
          : 'Todos os campos exibidos vieram do XML.'}
      </p>
    </div>
  );
}
