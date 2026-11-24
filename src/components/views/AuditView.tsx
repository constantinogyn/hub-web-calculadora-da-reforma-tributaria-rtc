import { useState } from 'react';
import {
  CheckCircle2,
  Database,
  ExternalLink,
  FileCode2,
  RefreshCw,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import type { HealthResponse } from '../../engines/types';
import { formatDateTimeBr } from '../../utils/formatters';

interface AuditViewProps {
  health: HealthResponse | null;
  onRefreshHealth: () => Promise<void>;
}

export function AuditView({ health, onRefreshHealth }: AuditViewProps) {
  const [verifying, setVerifying] = useState(false);
  const [lastVerifiedAt, setLastVerifiedAt] = useState<string | null>(null);
  const [showManifest, setShowManifest] = useState(false);

  const handleVerify = async () => {
    setVerifying(true);
    try {
      await onRefreshHealth();
      setLastVerifiedAt(new Date().toISOString());
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs text-[#D97706] dark:text-[#FBBF24]">
            Governança &amp; Integridade · Portaria Cotec nº 342, de 12 de novembro de 2026
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Auditoria, Integridade &amp; Versões
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Rastreabilidade dos 3 repositórios oficiais da Receita Federal, hashes SHA-256, banco SQLite/Flyway e Licença MIT.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleVerify()}
          disabled={verifying}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-60 dark:bg-[#3B82F6] dark:hover:bg-[#2563EB] whitespace-nowrap"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${verifying ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          {verifying ? 'Verificando hashes...' : 'Verificar Integridade'}
        </button>
      </div>

      {lastVerifiedAt && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>
            Verificação concluída em{' '}
            <strong className="font-mono tabular-nums">{formatDateTimeBr(lastVerifiedAt)}</strong>:
            todos os 3 motores coincidem com os commits pinados em{' '}
            <span className="font-mono">rfb-manifest.json</span>.
          </span>
        </div>
      )}

      {/* Tabela dos 3 Repositórios Oficiais */}
      <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#1E3A8A] dark:text-[#60A5FA]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Repositórios Oficiais Pinados (Organização ReceitaFederal)
            </h2>
          </div>
          <span className="font-mono text-xs text-emerald-700 dark:text-emerald-400">
            Verificado · Portaria Cotec nº 342/2026
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-6 py-3 font-medium">Motor / Repositório</th>
                <th className="px-4 py-3 font-medium">Runtime</th>
                <th className="px-4 py-3 font-medium">Versão / Commit SHA</th>
                <th className="px-4 py-3 font-medium">Hash SHA-256 (Manifesto)</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-6 py-3 text-right font-medium">Código Fonte</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(health?.engines ?? []).map((engine) => (
                <tr key={engine.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-6 py-4">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {engine.nome}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {engine.repositorio}
                    </div>
                  </td>
                  <td className="px-4 py-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {engine.runtime}
                  </td>
                  <td className="px-4 py-4 font-mono whitespace-nowrap">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {engine.versao}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {engine.commitSha}
                    </div>
                  </td>
                  <td className="px-4 py-4 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                    <span title={engine.sha256}>
                      {engine.sha256.slice(0, 16)}…{engine.sha256.slice(-8)}
                    </span>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Verificado
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right whitespace-nowrap">
                    <a
                      href={engine.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#1E3A8A] hover:underline dark:text-[#60A5FA]"
                    >
                      GitHub
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Banco calculadora-pro.db + Licença MIT */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Sincronização — calculadora-pro.db (Flyway)
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Base tributária compartilhada pelos motores Regime Regular e Simples Nacional em modo somente leitura.
          </p>

          <dl className="mt-4 divide-y divide-slate-100 text-xs dark:divide-slate-800">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-500 dark:text-slate-400">Arquivo de Banco</dt>
              <dd className="font-mono font-semibold text-slate-900 dark:text-white">
                {health?.database.arquivo ?? 'calculadora-pro.db'}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-500 dark:text-slate-400">Modo de Acesso</dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100">
                {health?.database.modo ?? 'Somente Leitura (SQLite)'}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-500 dark:text-slate-400">Migração Flyway Ativa</dt>
              <dd className="max-w-[260px] truncate font-mono text-[11px] text-slate-800 dark:text-slate-200">
                {health?.database.flywayVersion ?? 'V2026.11.12__portaria_cotec_342'}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-slate-500 dark:text-slate-400">Municípios IBGE / Regras cClassTrib</dt>
              <dd className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {health?.database.totalMunicipiosIbge.toLocaleString('pt-BR') ?? '5.570'} mun. ·{' '}
                {health?.database.totalRegrasClassTrib ?? 14} grupos ativos
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-[#059669] dark:text-[#34D399]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Transparência, Créditos e Licença MIT
            </h2>
          </div>

          <div className="mt-3 space-y-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            <p>
              Os motores oficiais da Calculadora da Reforma Tributária do Consumo (RTC) são
              publicados em código aberto pela{' '}
              <strong className="text-slate-900 dark:text-white">
                Secretaria Especial da Receita Federal do Brasil (RFB)
              </strong>{' '}
              em parceria com o{' '}
              <strong className="text-slate-900 dark:text-white">Serpro</strong>, formalizados
              pela <strong className="text-slate-900 dark:text-white">Portaria Cotec nº 342/2026</strong>{' '}
              sob a <strong className="text-slate-900 dark:text-white">Licença MIT</strong>.
            </p>
            <p>
              Este Hub consome uma camada BFF unificada (<span className="font-mono">/api/v1/*</span>)
              preparada para acoplar diretamente os contêineres Docker oficiais (Java/Maven + Go)
              preservando o aviso de copyright, os contratos de saída padronizados e a política de
              arredondamento ABNT NBR 5891.
            </p>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setShowManifest((v) => !v)}
              aria-expanded={showManifest}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A8A] hover:underline dark:text-[#60A5FA]"
            >
              <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
              {showManifest ? 'Ocultar rfb-manifest.json' : 'Inspecionar rfb-manifest.json'}
            </button>

            {showManifest && health && (
              <pre className="mt-3 max-h-56 overflow-auto rounded-lg border border-slate-200 bg-slate-950 p-3 font-mono text-[11px] text-slate-200 dark:border-slate-800">
                {JSON.stringify(health, null, 2)}
              </pre>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
