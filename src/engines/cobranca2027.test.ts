import assert from 'node:assert/strict';
import { test } from 'node:test';
import { avisoCobranca, soDestaque } from './cobranca2027';
import { calcularRegimeRegular } from './regimeRegular';
import { calcularSimplesNacional } from './simplesNacional';
import { resolverAliquotasNominais } from './transicao';

const regular = (dataFatoGerador: string, aliquotaImpostoSeletivo?: number) =>
  calcularRegimeRegular({
    anoCompetencia: 2027, dataFatoGerador, tipoOperacao: 'venda', ufOrigem: 'RS', ufDestino: 'RS', municipioDestino: 'Porto Alegre',
    itens: [{ id: '1', descricao: 'Item', ncmNbs: '0000.00.00', cst: '000', cClassTrib: '000001', quantidade: 1, valorUnitario: 1000, desconto: 0, aliquotaImpostoSeletivo }],
  });
const simples = (anoCompetencia: number) =>
  calcularSimplesNacional({ anoCompetencia, anexo: 'III', rbt12: 600000, valorOperacao: 10000, modalidade: 'das', ufDestino: 'SP', cClassTrib: '000001' });
const quantos = (avisos: Array<{ mensagem: string }>, r: RegExp) => avisos.filter((a) => r.test(a.mensagem)).length;

test('só janeiro e fevereiro de 2027 são destaque sem cobrança', () => {
  assert.deepEqual(
    ['2026-12-31', '2027-01-01', '2027-02-28', '2027-03-01', '2028-01-15'].map(soDestaque),
    [false, true, true, false, false]
  );
  assert.equal(avisoCobranca('2026-12-31'), null);
  assert.equal(avisoCobranca('2028-01-01'), null);
});

test('2027 usa a CBS fixada pelo Senado', () => {
  const r = resolverAliquotasNominais(2027);
  assert.deepEqual(r.aliquotas, { cbs: 10.4, ibsEstadual: 0.05, ibsMunicipal: 0.05 });
  assert.match(r.fonte, /Senado/);
  assert.doesNotMatch(resolverAliquotasNominais(2028).fonte, /Senado/);
});

test('mesmo valor antes e depois de março; muda o aviso', () => {
  const fev = regular('2027-02-28');
  const mar = regular('2027-03-01');
  for (const r of [fev, mar]) assert.deepEqual([r.resumo.cbs, r.resumo.ibs], [104, 1]);
  assert.equal(quantos(fev.meta.avisos, /não são cobrados/), 1);
  assert.equal(quantos(mar.meta.avisos, /não são cobrados/), 0);
  assert.equal(quantos(mar.meta.avisos, /STF/), 1);
});

test('Imposto Seletivo só a partir de 01/03/2027', () => {
  assert.throws(() => regular('2027-02-28', 10), { codigo: 'IS_ANTES_DA_COBRANCA' });
  assert.equal(regular('2027-03-01', 10).resumo.impostoSeletivo, 100);
});

test('Simples de 2027 avisa do STF uma vez, já com a regra de março', () => {
  assert.equal(quantos(simples(2027).meta.avisos, /STF/), 1);
  assert.equal(quantos(simples(2027).meta.avisos, /não são cobrados/), 0);
  assert.equal(quantos(simples(2028).meta.avisos, /STF/), 0);
});
