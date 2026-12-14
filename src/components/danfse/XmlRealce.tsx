/** Visualização do XML com realce simples de tags e atributos. */
export function XmlRealce({ xml, onClick }: { xml: string; onClick: () => void }) {
  return (
    <div
      onClick={onClick}
      role="region"
      aria-label="Visualização com realce de sintaxe XML"
      title="Clique para editar o XML"
      className="max-h-[410px] cursor-text overflow-auto rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100 dark:border-slate-700"
    >
      {xml.split('\n').map((linha, i) => {
        const tokens = linha.split(/(<\/?[\w:?-]+|\s+[\w:]+="[^"]*"|\/?>)/g);
        return (
          <div key={i} className="flex gap-3">
            <span className="w-6 shrink-0 select-none text-right text-slate-600 tabular-nums">{i + 1}</span>
            <span className="whitespace-pre-wrap break-all">
              {tokens.map((tok, t) => {
                if (/^<\/?[\w:?-]+$/.test(tok) || tok === '>' || tok === '/>' || tok === '?>') {
                  return (
                    <span key={t} className="text-sky-400">
                      {tok}
                    </span>
                  );
                }
                if (/^\s+[\w:]+="[^"]*"$/.test(tok)) {
                  const eq = tok.indexOf('=');
                  return (
                    <span key={t}>
                      <span className="text-amber-300">{tok.slice(0, eq)}</span>
                      <span className="text-slate-400">=</span>
                      <span className="text-emerald-300">{tok.slice(eq + 1)}</span>
                    </span>
                  );
                }
                return (
                  <span key={t} className="text-slate-200">
                    {tok}
                  </span>
                );
              })}
            </span>
          </div>
        );
      })}
    </div>
  );
}
