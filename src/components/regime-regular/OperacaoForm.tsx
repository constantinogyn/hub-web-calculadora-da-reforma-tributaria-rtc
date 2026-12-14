import { useMemo } from 'react';
import { UF_LIST } from '../../engines/localidades';
import type { CompetencyYear, RegimeRegularRequest } from '../../engines/types';
import { CARD_CLASS, INPUT_CLASS, INPUT_MONO_CLASS, LABEL_CLASS } from '../shared/ui';
import { AliquotasAnoPanel } from './AliquotasAnoPanel';
import { Ajuda } from '../shared/Ajuda';

interface OperacaoFormProps {
  form: RegimeRegularRequest;
  setForm: (updater: (prev: RegimeRegularRequest) => RegimeRegularRequest) => void;
}

export function OperacaoForm({ form, setForm }: OperacaoFormProps) {
  const ufDestino = useMemo(() => UF_LIST.find((u) => u.sigla === form.ufDestino) ?? UF_LIST[0], [form.ufDestino]);

  return (
    <section className={CARD_CLASS}>
      <h2 className="text-base font-semibold text-slate-900 dark:text-white">1. Dados da Operação</h2>
      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
        UF e município de destino são registrados na operação. Hoje a base oficial não tem alíquotas próprias por UF ou município: vale a
        alíquota de referência nacional.
      </p>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label htmlFor="rr-data" className={LABEL_CLASS}>
            Data da operação (fato gerador)
            <Ajuda termo="fatoGerador" />
          </label>
          <input
            id="rr-data"
            type="date"
            value={form.dataFatoGerador}
            onChange={(e) => setForm((prev) => ({ ...prev, dataFatoGerador: e.target.value }))}
            className={INPUT_MONO_CLASS}
          />
        </div>

        <div>
          <label htmlFor="rr-tipo" className={LABEL_CLASS}>
            Tipo de Operação
          </label>
          <select
            id="rr-tipo"
            value={form.tipoOperacao}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, tipoOperacao: e.target.value as RegimeRegularRequest['tipoOperacao'] }))
            }
            className={INPUT_CLASS}
          >
            <option value="venda">Venda de Mercadoria</option>
            <option value="servico">Prestação de Serviço</option>
            <option value="importacao">Importação</option>
          </select>
        </div>

        <div>
          <label htmlFor="rr-uf-origem" className={LABEL_CLASS}>
            UF Origem
          </label>
          <select
            id="rr-uf-origem"
            value={form.ufOrigem}
            onChange={(e) => setForm((prev) => ({ ...prev, ufOrigem: e.target.value }))}
            className={INPUT_CLASS}
          >
            {UF_LIST.map((u) => (
              <option key={u.sigla} value={u.sigla}>
                {u.sigla} — {u.nome}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="rr-uf-destino" className={LABEL_CLASS}>
            UF Destino
          </label>
          <select
            id="rr-uf-destino"
            value={form.ufDestino}
            onChange={(e) => {
              const uf = UF_LIST.find((u) => u.sigla === e.target.value) ?? UF_LIST[0];
              setForm((prev) => ({
                ...prev,
                ufDestino: uf.sigla,
                municipioDestino: uf.capital,
                codigoIbgeDestino: uf.codigoIbgeCapital,
              }));
            }}
            className={INPUT_CLASS}
          >
            {UF_LIST.map((u) => (
              <option key={u.sigla} value={u.sigla}>
                {u.sigla} — {u.nome}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="rr-municipio-destino" className={LABEL_CLASS}>
            Município Destino (código IBGE)
          </label>
          <select
            id="rr-municipio-destino"
            value={form.municipioDestino}
            onChange={(e) => {
              const mun = ufDestino.municipios.find((m) => m.nome === e.target.value);
              setForm((prev) => ({
                ...prev,
                municipioDestino: e.target.value,
                codigoIbgeDestino: mun?.ibge ?? ufDestino.codigoIbgeCapital,
              }));
            }}
            className={INPUT_CLASS}
          >
            {ufDestino.municipios.map((m) => (
              <option key={m.ibge} value={m.nome}>
                {m.nome} (IBGE {m.ibge})
              </option>
            ))}
          </select>
        </div>
      </div>

      <AliquotasAnoPanel
        ano={form.anoCompetencia as CompetencyYear}
        valor={form.aliquotasNominais}
        onChange={(aliquotasNominais) => setForm((prev) => ({ ...prev, aliquotasNominais }))}
        idPrefixo="rr-aliq"
      />
    </section>
  );
}
