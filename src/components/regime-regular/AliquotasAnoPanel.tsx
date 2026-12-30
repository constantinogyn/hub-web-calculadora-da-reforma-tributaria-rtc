import { aliquotasOficiais, ALIQUOTAS_ESTIMADAS, fonteAliquotas } from '../../engines/transicao';
import type { AliquotasNominaisInput, CompetencyYear } from '../../engines/types';
import { formatPercentPoints } from '../../utils/formatters';
import { OrigemBadge } from '../shared/OrigemBadge';
import { INPUT_MONO_CLASS, LABEL_CLASS } from '../shared/ui';

interface AliquotasAnoPanelProps {
  ano: CompetencyYear;
  valor: AliquotasNominaisInput | undefined;
  onChange: (valor: AliquotasNominaisInput | undefined) => void;
  idPrefixo: string;
}

const CAMPOS: Array<{ chave: keyof AliquotasNominaisInput; rotulo: string }> = [
  { chave: 'cbs', rotulo: 'CBS (%)' },
  { chave: 'ibsEstadual', rotulo: 'IBS estadual (%)' },
  { chave: 'ibsMunicipal', rotulo: 'IBS municipal (%)' },
];

/**
 * Mostra de onde vêm as alíquotas nominais do ano. Em 2026 são as oficiais;
 * de 2027 em diante o usuário escolhe entre a estimativa do app e informar
 * as próprias alíquotas.
 */
export function AliquotasAnoPanel({ ano, valor, onChange, idPrefixo }: AliquotasAnoPanelProps) {
  const oficiais = aliquotasOficiais(ano);
  if (oficiais) {
    return (
      <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
        <div className="flex flex-wrap items-center gap-2">
          <OrigemBadge origem="oficial" />
          <span>
            {ano}: CBS {formatPercentPoints(oficiais.cbs)} · IBS estadual {formatPercentPoints(oficiais.ibsEstadual)} · IBS municipal{' '}
            {formatPercentPoints(oficiais.ibsMunicipal)} (alíquotas de referência da base oficial).
          </span>
        </div>
      </div>
    );
  }

  const estimada = ALIQUOTAS_ESTIMADAS[ano as Exclude<CompetencyYear, 2026>];
  const informando = valor !== undefined;
  return (
    <fieldset className="mt-4 rounded-lg border border-amber-300 bg-amber-50/60 px-3.5 py-3 text-xs dark:border-amber-800/70 dark:bg-amber-950/30">
      <legend className="px-1 font-semibold text-amber-900 dark:text-amber-200">Alíquotas de CBS/IBS para {ano}</legend>
      <p className="text-amber-900 dark:text-amber-200">{fonteAliquotas(ano)}</p>
      <div className="mt-2.5 flex flex-wrap gap-4 text-slate-800 dark:text-slate-200">
        <label className="inline-flex items-center gap-1.5">
          <input
            type="radio"
            name={`${idPrefixo}-origem`}
            checked={!informando}
            onChange={() => onChange(undefined)}
          />
          {ano === 2027 ? 'Usar alíquotas de 2027' : 'Usar estimativa do app'} (CBS {formatPercentPoints(estimada.cbs)}, IBS {formatPercentPoints(estimada.ibsEstadual)} +{' '}
          {formatPercentPoints(estimada.ibsMunicipal)})
        </label>
        <label className="inline-flex items-center gap-1.5">
          <input
            type="radio"
            name={`${idPrefixo}-origem`}
            checked={informando}
            onChange={() => onChange({ ...estimada })}
          />
          Informar alíquotas
        </label>
      </div>
      {informando && (
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {CAMPOS.map(({ chave, rotulo }) => (
            <div key={chave}>
              <label htmlFor={`${idPrefixo}-${chave}`} className={LABEL_CLASS}>
                {rotulo}
              </label>
              <input
                id={`${idPrefixo}-${chave}`}
                type="number"
                min={0}
                max={100}
                step="0.0001"
                value={valor[chave]}
                onChange={(e) => onChange({ ...valor, [chave]: Math.max(0, Number(e.target.value)) })}
                className={INPUT_MONO_CLASS}
              />
            </div>
          ))}
        </div>
      )}
    </fieldset>
  );
}
