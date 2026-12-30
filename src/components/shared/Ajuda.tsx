/**
 * Explicações curtas dos termos técnicos, em linguagem simples.
 * Ficam num só lugar para manter o mesmo texto em todas as telas.
 */
export const GLOSSARIO = {
  cClassTrib:
    'Código de Classificação Tributária (6 dígitos) da tabela oficial. Diz se a venda tem tributação integral, redução, isenção etc. Escolha o que descreve o seu produto ou serviço.',
  cst: 'Código de Situação Tributária do IBS/CBS (3 dígitos). Cada cClassTrib já tem um CST certo; o app preenche sozinho ao escolher o cClassTrib.',
  ncmNbs:
    'NCM é o código do produto (8 dígitos); NBS é o código do serviço (9 dígitos). Aparecem na nota fiscal.',
  fatoGerador: 'Dia em que a venda ou o serviço aconteceu. Precisa estar dentro do ano escolhido no topo da tela.',
  anoOperacao:
    'Ano em que a operação acontece. A reforma muda as alíquotas ano a ano de 2026 a 2033; só 2026 tem alíquotas oficiais publicadas.',
  impostoSeletivo:
    'Imposto Seletivo (IS): cobrado sobre produtos prejudiciais à saúde ou ao meio ambiente, a partir de 1º de março de 2027. Não há alíquota oficial publicada; deixe vazio se não houver IS.',
  rbt12: 'Receita Bruta dos últimos 12 meses (RBT12): tudo o que a empresa faturou nos 12 meses anteriores. Define a faixa e a alíquota do Simples.',
  anexo:
    'Os Anexos I a V da LC 123/2006 separam as atividades: comércio (I), indústria (II) e três grupos de serviços (III, IV e V). Cada um tem sua tabela de alíquotas.',
  das: 'DAS é a guia única do Simples Nacional. "Dentro do DAS": CBS e IBS vão na guia. "Por fora": a empresa paga CBS e IBS pelas regras do regime regular, e o cliente aproveita mais crédito.',
  pgdas:
    'Se você já tem as alíquotas efetivas de CBS e IBS calculadas pelo PGDAS-D (programa do Simples), informe-as: o app usa a fórmula oficial em vez de estimar.',
} as const;

interface AjudaProps {
  termo: keyof typeof GLOSSARIO;
}

/** Ícone "?" que mostra a explicação ao passar o mouse ou ao focar com o teclado. */
export function Ajuda({ termo }: AjudaProps) {
  const texto = GLOSSARIO[termo];
  return (
    <span className="group relative ml-1 inline-flex align-middle">
      <span
        tabIndex={0}
        role="img"
        aria-label={`Ajuda: ${texto}`}
        className="flex h-4 w-4 cursor-help items-center justify-center rounded-full bg-[#002776]/10 text-[10px] font-bold text-[#002776] outline-none focus-visible:ring-2 focus-visible:ring-[#FFDF00] dark:bg-white/15 dark:text-[#FFDF00]"
      >
        ?
      </span>
      <span
        role="tooltip"
        className="pointer-events-none invisible absolute bottom-full left-1/2 z-40 mb-2 w-64 -translate-x-1/2 rounded-lg bg-[#002776] px-3 py-2 text-left text-xs font-normal normal-case leading-relaxed tracking-normal text-white opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
      >
        {texto}
      </span>
    </span>
  );
}
