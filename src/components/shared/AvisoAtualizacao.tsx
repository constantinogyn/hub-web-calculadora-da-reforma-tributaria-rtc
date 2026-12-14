import { Info, X } from 'lucide-react';
import type { VerificacaoAtualizacoes } from '../../engines/types';

interface AvisoAtualizacaoProps {
  verificacao: VerificacaoAtualizacoes | null;
  onFechar: () => void;
  onVerDetalhes: () => void;
}

/**
 * Aviso de que a Receita Federal publicou versão mais nova de um repositório
 * de referência. Só informa: os dados do app não mudam sozinhos.
 */
export function AvisoAtualizacao({ verificacao, onFechar, onVerDetalhes }: AvisoAtualizacaoProps) {
  const novas = verificacao?.repositorios.filter((r) => r.situacao === 'nova_versao') ?? [];
  if (novas.length === 0) return null;
  return (
    <div
      role="status"
      className="no-print mb-6 flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-semibold">A Receita Federal publicou versão mais nova dos dados de referência.</p>
        <ul className="list-disc pl-4">
          {novas.map((r) => (
            <li key={r.id}>
              <span className="font-mono">{r.repositorio}</span>: versão {r.tagMaisRecente} (o app usa {r.tagUsada}).
            </li>
          ))}
        </ul>
        <p>
          Os dados do app <strong>não mudam sozinhos</strong>. Para atualizar, siga a seção &ldquo;Atualizar os dados
          oficiais&rdquo; do README e revise o resultado dos testes.{' '}
          <button type="button" onClick={onVerDetalhes} className="font-semibold underline">
            Ver detalhes
          </button>
        </p>
      </div>
      <button
        type="button"
        onClick={onFechar}
        aria-label="Fechar aviso de versão nova"
        className="rounded-md p-1 hover:bg-blue-100 dark:hover:bg-blue-900/50"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
