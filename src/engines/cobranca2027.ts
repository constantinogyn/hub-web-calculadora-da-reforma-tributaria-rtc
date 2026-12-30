/** Adiamento da cobrança em 2027 e origem da alíquota do ano. Rever quando o plenário do STF julgar. */
export const INICIO_COBRANCA = '2027-03-01';

export const FONTE_ALIQUOTA_2027 =
  'CBS de 10,4%: referência de 10,5% fixada pelo Senado (Resolução 61/2026) menos 0,1 ponto, por causa do IBS, conforme o comunicado da Receita e do Comitê Gestor do IBS de 23/12/2026. A base da Receita Federal ainda não traz esse valor.';

export const AVISO_STF_2027 =
  'A cobrança da CBS, das novas alíquotas do IBS e do Imposto Seletivo começa em 01/03/2027, por acordo homologado no STF em 21/12/2026 (ADIs 8.053 e 8.071). O plenário ainda vai julgar, e a data pode mudar.';

/** Janeiro e fevereiro de 2027: CBS e IBS aparecem na nota, mas não são cobrados. */
export function soDestaque(data: string): boolean {
  return data.startsWith('2027-') && data < INICIO_COBRANCA;
}

export function avisoCobranca(data: string): string | null {
  if (!data.startsWith('2027-')) return null;
  return soDestaque(data)
    ? `Nesta data, os valores de CBS e IBS são só para destaque na nota: não são cobrados. PIS, Cofins e IPI continuam valendo e não entram nesta conta. ${AVISO_STF_2027}`
    : AVISO_STF_2027;
}
