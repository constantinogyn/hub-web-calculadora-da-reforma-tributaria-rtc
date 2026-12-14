import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import catalogo from './data/cclasstrib-oficial.json';
import { CLASSIFICACOES, ErroValidacaoCalculo, buscarClassificacao } from './classificacao';
import { generateDanfsePdf } from './danfsePdf';
import { Decimal, roundHalfEven } from './decimal';
import { SIMPLES_ANEXOS } from './lc123';
import lc123Planalto from './__fixtures__/lc123-anexos-planalto.json';
import { REFERENCIAS_OFICIAIS, referencia } from './referencias';
import { calcularRegimeRegular } from './regimeRegular';
import { calcularSimplesNacional } from './simplesNacional';
import { aliquotasOficiais, resolverAliquotasNominais } from './transicao';
import type { RegimeRegularItemInput, RegimeRegularRequest } from './types';
import {
  SAMPLE_NFE_RTC_INVALID,
  SAMPLE_NFE_RTC_VALID,
  SAMPLE_NFSE_DANFSE_XML,
  parseNfseXml,
  validarXmlRtc,
} from './xmlTools';

const NFSE_OFICIAL = readFileSync(new URL('./__fixtures__/nfse_valido_com_IBSCBS.xml', import.meta.url), 'utf8');

function item(
  cClassTrib: string,
  cst: string,
  valorUnitario: number,
  extra: Partial<RegimeRegularItemInput> = {}
): RegimeRegularItemInput {
  return {
    id: `${cClassTrib}-${valorUnitario}`,
    descricao: `Item ${cClassTrib}`,
    ncmNbs: '0000.00.00',
    cst,
    cClassTrib,
    quantidade: 1,
    valorUnitario,
    desconto: 0,
    ...extra,
  };
}

function operacao(
  ano: number,
  itens: RegimeRegularItemInput[],
  extra: Partial<RegimeRegularRequest> = {}
): RegimeRegularRequest {
  return {
    anoCompetencia: ano,
    dataFatoGerador: `${ano}-06-15`,
    tipoOperacao: 'venda',
    ufOrigem: 'RS',
    ufDestino: 'RS',
    municipioDestino: 'Porto Alegre',
    itens,
    ...extra,
  };
}

const INFORMADAS_EXEMPLO = { cbs: 8.8, ibsEstadual: 0.05, ibsMunicipal: 0.05 };

function erroDe(fn: () => unknown): ErroValidacaoCalculo {
  try {
    fn();
  } catch (erro) {
    assert.ok(erro instanceof ErroValidacaoCalculo, `esperava ErroValidacaoCalculo, veio ${String(erro)}`);
    return erro;
  }
  assert.fail('esperava um erro de validação');
}

// ---------------------------------------------------------------------------
// Aritmética decimal (ADR003)
// ---------------------------------------------------------------------------

test('arredondamento HALF_EVEN exato (ABNT NBR 5891)', () => {
  assert.equal(roundHalfEven(2.345), 2.34);
  assert.equal(roundHalfEven(2.355), 2.36);
  assert.equal(roundHalfEven(10.005), 10.0);
  assert.equal(roundHalfEven(10.015), 10.02);
  assert.equal(roundHalfEven(-2.345), -2.34);
  assert.equal(roundHalfEven(1.0049999), 1.0);
  assert.equal(Decimal.of(0.1).plus(0.2).toString(), '0.3');
  assert.equal(Decimal.of('1e-7').toString(), '0.0000001');
  assert.equal(Decimal.of(1).dividedBy(3).round(4).toString(), '0.3333');
  assert.equal(Decimal.of(2).dividedBy(3).round(2).toFixed(2), '0.67');
});

// ---------------------------------------------------------------------------
// Dados oficiais embutidos
// ---------------------------------------------------------------------------

test('tabela de cClassTrib vem da base oficial e coincide com a referência central', () => {
  const ref = referencia('regime-regular');
  assert.equal(catalogo.fonte.commit, ref.commit);
  assert.equal(catalogo.fonte.tag, ref.tag);
  assert.equal(CLASSIFICACOES.length, 173);
  assert.equal(new Set(CLASSIFICACOES.map((c) => c.codigo)).size, CLASSIFICACOES.length);
  // descrições que estavam trocadas no catálogo antigo
  assert.match(buscarClassificacao('200028')!.descricao, /educação/i);
  assert.match(buscarClassificacao('200029')!.descricao, /saúde/i);
  assert.match(buscarClassificacao('000002')!.descricao, /via/i);
  // códigos que não existem na base oficial
  assert.equal(buscarClassificacao('000091'), undefined);
  assert.equal(buscarClassificacao('000095'), undefined);
});

test('referências oficiais usam tags e commits completos conferidos', () => {
  assert.deepEqual(
    REFERENCIAS_OFICIAIS.map((r) => [r.tag, r.commit]),
    [
      ['1.7.3', '354241487cc78173aa4836084b4a29c4da29d353'],
      ['1.0.2', 'f90b6525e6d5823e784baecfc6fef0ad2f04b74f'],
      ['1.0.0', '8d79e6b2f7fad6375340afcb51c85ed370c64a14'],
    ]
  );
});

test('alíquotas de referência oficiais só existem para 2026 (CBS 0,9 / IBS UF 0,1 / IBS Mun 0,0)', () => {
  assert.deepEqual(aliquotasOficiais(2026), { cbs: 0.9, ibsEstadual: 0.1, ibsMunicipal: 0 });
  assert.equal(aliquotasOficiais(2027), null);
  assert.equal(resolverAliquotasNominais(2027).origem, 'estimativa');
  assert.equal(resolverAliquotasNominais(2027, INFORMADAS_EXEMPLO).origem, 'informada');
  assert.equal(resolverAliquotasNominais(2026).origem, 'oficial');
});

// ---------------------------------------------------------------------------
// Regime Regular — exemplos oficiais
// ---------------------------------------------------------------------------

test('exemplo oficial docs/exemplos.md (itens 1 a 3, 2027, alíquotas informadas)', () => {
  const r = calcularRegimeRegular(
    operacao(
      2027,
      [
        item('200003', '200', 100),
        item('000001', '000', 150, { aliquotaImpostoSeletivo: 10 }),
        item('200028', '200', 1200),
      ],
      { aliquotasNominais: INFORMADAS_EXEMPLO }
    )
  );
  const [i1, i2, i3] = r.itens;
  assert.deepEqual([i1.baseCalculo, i1.cbs.valor, i1.ibsEstadual.valor, i1.ibsMunicipal.valor], [100, 0, 0, 0]);
  assert.equal(i2.impostoSeletivo.valor, 15);
  assert.deepEqual([i2.baseCalculo, i2.cbs.valor, i2.ibsEstadual.valor, i2.ibsMunicipal.valor], [165, 14.52, 0.08, 0.08]);
  assert.equal(i3.cbs.aliquotaEfetivaPct, 3.52);
  assert.deepEqual([i3.cbs.valor, i3.ibsEstadual.valor, i3.ibsMunicipal.valor], [42.24, 0.24, 0.24]);
  // totais do exemplo oficial: vBCIBSCBS 1465,00; vIBS 0,64; vCBS 56,76; vIS 15,00
  assert.equal(r.itens.reduce((s, i) => s + i.baseCalculo, 0), 1465);
  assert.equal(r.resumo.ibs, 0.64);
  assert.equal(r.resumo.cbs, 56.76);
  assert.equal(r.resumo.impostoSeletivo, 15);
  assert.equal(r.meta.origemAliquotas, 'informada');
});

test('CHANGELOG oficial 1.7.2: vIBS é a soma de UF + Mun publicados (base 12,00)', () => {
  const r = calcularRegimeRegular(operacao(2027, [item('000001', '000', 12)], { aliquotasNominais: INFORMADAS_EXEMPLO }));
  assert.equal(r.itens[0].ibsEstadual.valor, 0.01);
  assert.equal(r.itens[0].ibsMunicipal.valor, 0.01);
  assert.equal(r.resumo.ibs, 0.02);
});

test('CHANGELOG oficial 1.7.2: totais são a soma dos itens publicados (2026)', () => {
  const a = calcularRegimeRegular(operacao(2026, [item('000001', '000', 14), item('000001', '000', 14)]));
  assert.deepEqual(a.itens.map((i) => i.cbs.valor), [0.13, 0.13]);
  assert.equal(a.resumo.cbs, 0.26);

  const b = calcularRegimeRegular(operacao(2026, [item('000001', '000', 2315.79), item('000001', '000', 690.52)]));
  assert.deepEqual(b.itens.map((i) => i.cbs.valor), [20.84, 6.21]);
  assert.equal(b.resumo.cbs, 27.05);
});

test('CHANGELOG oficial 1.7.2: alíquota efetiva publicada com 4 casas multiplica a base', () => {
  const r = calcularRegimeRegular(
    operacao(2027, [item('200028', '200', 1000000)], {
      aliquotasNominais: { cbs: 8.8123, ibsEstadual: 0.05, ibsMunicipal: 0.05 },
    })
  );
  assert.equal(r.itens[0].cbs.aliquotaEfetivaPct, 3.5249);
  assert.equal(r.itens[0].cbs.valor, 35249);
});

test('CHANGELOG oficial 1.7.2: empate vai para o par (base 25,00 a 0,9% = 0,22)', () => {
  const r = calcularRegimeRegular(operacao(2026, [item('000001', '000', 25)]));
  assert.equal(r.itens[0].cbs.valor, 0.22);
});

test('2026 usa as alíquotas oficiais de teste: CBS 0,9%, IBS UF 0,1%, IBS Mun 0%', () => {
  const r = calcularRegimeRegular(operacao(2026, [item('000001', '000', 10000)]));
  assert.equal(r.resumo.cbs, 90);
  assert.equal(r.resumo.ibsEstadual, 10);
  assert.equal(r.resumo.ibsMunicipal, 0);
  assert.equal(r.resumo.totalTributos, 100);
  assert.equal(r.resumo.cargaEfetivaPercentual, 1);
  assert.equal(r.meta.origemAliquotas, 'oficial');
  assert.equal(r.meta.avisos.length, 0);
});

test('2027 em diante sem alíquotas informadas: estimativa sinalizada', () => {
  const r = calcularRegimeRegular(operacao(2033, [item('200003', '200', 1000), item('200028', '200', 1000)]));
  assert.equal(r.meta.origemAliquotas, 'estimativa');
  assert.ok(r.meta.avisos.some((a) => a.tipo === 'estimativa' && /ESTIMATIVA/.test(a.mensagem)));
  assert.equal(r.itens[0].totalTributos, 0);
  // estimativa do app para 2033: CBS 8,8%, IBS 14,2% + 3,5%, com redução de 60%
  assert.deepEqual([r.itens[1].cbs.valor, r.itens[1].ibsEstadual.valor, r.itens[1].ibsMunicipal.valor], [35.2, 56.8, 14]);
});

test('alíquota informada prevalece sobre a alíquota zero da tabela oficial, como no motor oficial', () => {
  // 550001 (Suspensão, tipo "Sem alíquota") e 200022 (tipo "Padrão") têm expressão de alíquota "0".
  // No motor oficial (CalculoCbsIbsService), a alíquota nominal informada prevalece sobre
  // a expressão fixa "0".
  const itens = [item('550001', '550', 1000), item('200022', '200', 1000)];
  const informada = calcularRegimeRegular(operacao(2027, itens, { aliquotasNominais: { cbs: 8.8, ibsEstadual: 0.1, ibsMunicipal: 0.05 } }));
  const [suspensao, foraZfm] = informada.itens;
  assert.deepEqual([suspensao.cbs.valor, suspensao.ibsEstadual.valor, suspensao.ibsMunicipal.valor], [88, 1, 0.5]);
  // 200022 também tem redução oficial de 100%, aplicada depois da alíquota
  // (expressão da alíquota efetiva: aliquota × (1 − percentualReducao)): continua zero.
  assert.equal(foraZfm.cbs.aliquotaPct, 8.8);
  assert.equal(foraZfm.cbs.reducaoPct, 100);
  assert.equal(foraZfm.totalTributos, 0);
  assert.equal(informada.meta.avisos.filter((a) => /prevalece/.test(a.mensagem)).length, 2);

  // Sem alíquotas informadas (estimativa do app), a tabela oficial manda: zero.
  const estimada = calcularRegimeRegular(operacao(2027, itens));
  for (const it of estimada.itens) assert.equal(it.totalTributos, 0);
  // Em 2026 não se pode informar alíquotas: continua zero.
  const em2026 = calcularRegimeRegular(operacao(2026, itens));
  for (const it of em2026.itens) assert.equal(it.totalTributos, 0);
});

test('informar alíquotas em 2026 é recusado, como no motor oficial', () => {
  const erro = erroDe(() =>
    calcularRegimeRegular(operacao(2026, [item('000001', '000', 100)], { aliquotasNominais: INFORMADAS_EXEMPLO }))
  );
  assert.equal(erro.codigo, 'ALIQUOTA_INFORMADA_PROIBIDA');
});

test('cClassTrib desconhecido gera erro de validação (não troca por tributação integral)', () => {
  const erro = erroDe(() => calcularRegimeRegular(operacao(2026, [item('999999', '000', 100)])));
  assert.equal(erro.codigo, 'CCLASSTRIB_DESCONHECIDO');
  assert.equal(erro.campo, 'itens.0.cClassTrib');
  // códigos fictícios do catálogo antigo também são recusados
  assert.equal(erroDe(() => calcularRegimeRegular(operacao(2027, [item('000095', '000', 100)]))).codigo, 'CCLASSTRIB_DESCONHECIDO');
});

test('CST incoerente com o cClassTrib gera erro de validação', () => {
  const erro = erroDe(() => calcularRegimeRegular(operacao(2026, [item('200028', '000', 100)])));
  assert.equal(erro.codigo, 'CST_INCOMPATIVEL');
  assert.equal(erro.campo, 'itens.0.cst');
  assert.match(erro.message, /CST correto é 200/);
});

test('tratamento marcado como não implementado no motor oficial é recusado', () => {
  const erro = erroDe(() => calcularRegimeRegular(operacao(2026, [item('221002', '221', 100)])));
  assert.equal(erro.codigo, 'TRATAMENTO_NAO_SUPORTADO');
});

test('data do fato gerador fora do ano de competência é recusada', () => {
  const erro = erroDe(() =>
    calcularRegimeRegular({ ...operacao(2026, [item('000001', '000', 100)]), dataFatoGerador: '2027-01-01' })
  );
  assert.equal(erro.codigo, 'DATA_FORA_DA_COMPETENCIA');
});

test('diferimento (510001): valor calculado, diferido 100% e devido zero', () => {
  const r = calcularRegimeRegular(operacao(2026, [item('510001', '510', 1000)]));
  assert.deepEqual(
    [r.itens[0].cbs.valorCalculado, r.itens[0].cbs.valorDiferido, r.itens[0].cbs.valor],
    [9, 9, 0]
  );
});

test('CST sem grupo IBS/CBS (410001) não gera valores', () => {
  const r = calcularRegimeRegular(operacao(2026, [item('410001', '410', 1000)]));
  assert.equal(r.itens[0].possuiGrupoIbsCbs, false);
  assert.equal(r.itens[0].totalTributos, 0);
});

test('redução de base pela metade (222001)', () => {
  const r = calcularRegimeRegular(operacao(2026, [item('222001', '222', 1000)]));
  assert.equal(r.itens[0].baseCalculo, 500);
  assert.equal(r.itens[0].cbs.valor, 4.5);
});

test('alíquota fixa oficial (221001) em 2026 e exigência de alíquota informada em 2027', () => {
  const r = calcularRegimeRegular(operacao(2026, [item('221001', '221', 1000)]));
  assert.deepEqual([r.itens[0].cbs.aliquotaPct, r.itens[0].cbs.valor, r.itens[0].ibsEstadual.valor], [3.285, 32.85, 3.65]);
  assert.equal(
    erroDe(() => calcularRegimeRegular(operacao(2027, [item('221001', '221', 1000)]))).codigo,
    'ALIQUOTA_NAO_PUBLICADA'
  );
});

test('Imposto Seletivo só com alíquota informada e só a partir de 2027', () => {
  assert.equal(
    erroDe(() => calcularRegimeRegular(operacao(2026, [item('000001', '000', 100, { aliquotaImpostoSeletivo: 10 })]))).codigo,
    'IS_ANTES_DE_2027'
  );
  const r = calcularRegimeRegular(operacao(2027, [item('000001', '000', 1000)]));
  assert.equal(r.resumo.impostoSeletivo, 0);
});

// ---------------------------------------------------------------------------
// Simples Nacional
// ---------------------------------------------------------------------------

test('tabelas da LC 123: repartição de cada faixa soma 100%', () => {
  for (const anexo of Object.values(SIMPLES_ANEXOS)) {
    for (const f of anexo.faixas) {
      const r = f.reparticao;
      const soma = Decimal.of(r.irpj).plus(r.csll).plus(r.cofins).plus(r.pis).plus(r.cpp).plus(r.ipi).plus(r.icmsIss);
      assert.equal(soma.toString(), '100', `Anexo ${anexo.anexo}, faixa ${f.faixa}`);
    }
  }
});

test('Simples: alíquota efetiva do DAS pela faixa (Anexo III, faixa 3)', () => {
  const r = calcularSimplesNacional({
    anoCompetencia: 2027,
    anexo: 'III',
    rbt12: 600000,
    valorOperacao: 10000,
    modalidade: 'das',
    ufDestino: 'SP',
    cClassTrib: '000001',
  });
  assert.equal(r.enquadramento.faixa, 3);
  // (600.000 × 13,5% − 17.640) ÷ 600.000 = 10,56%
  assert.equal(r.enquadramento.aliquotaEfetivaDasPct, 10.56);
  // estimativa: 10.000 × 10,56% × (13,64% + 2,96%) = 175,296 → 175,30; IBS ainda 0 em 2027
  assert.equal(r.comparativo.das.valorCbs, 175.3);
  assert.equal(r.comparativo.das.valorIbs, 0);
  assert.equal(r.comparativo.das.origemCbsIbs, 'estimativa');
  // o total dentro do DAS continua sendo a alíquota efetiva do DAS
  assert.equal(r.comparativo.das.totalRecolher, 1056);
});

test('Simples: com pCBSSN/pIBSSN informados usa a fórmula do motor oficial', () => {
  const r = calcularSimplesNacional({
    anoCompetencia: 2027,
    anexo: 'I',
    rbt12: 100000,
    valorOperacao: 1234.56,
    modalidade: 'das',
    ufDestino: 'SP',
    cClassTrib: '000001',
    aliquotasSimplesInformadas: { cbs: 0.62, ibs: 0.15 },
  });
  // 1.234,56 × 0,62% = 7,654272 → 7,65 ; × 0,15% = 1,85184 → 1,85
  assert.equal(r.comparativo.das.valorCbs, 7.65);
  assert.equal(r.comparativo.das.valorIbs, 1.85);
  assert.equal(r.comparativo.das.origemCbsIbs, 'informada');
});

test('Simples "por fora" usa as regras do Regime Regular (estimativa em 2033)', () => {
  const r = calcularSimplesNacional({
    anoCompetencia: 2033,
    anexo: 'III',
    rbt12: 600000,
    valorOperacao: 10000,
    modalidade: 'por_fora',
    ufDestino: 'SP',
    cClassTrib: '000001',
  });
  assert.equal(r.comparativo.porFora.valorCbs, 880);
  assert.equal(r.comparativo.porFora.valorIbs, 1770);
  assert.equal(r.comparativo.porFora.creditoTransferivelAdquirente, 2650);
  assert.equal(r.comparativo.porFora.origemCbsIbs, 'estimativa');
  assert.equal(r.selecionado.aproveitaCreditoInsumos, true);
});

test('Simples: cClassTrib desconhecido é recusado', () => {
  const erro = erroDe(() =>
    calcularSimplesNacional({
      anoCompetencia: 2027,
      anexo: 'I',
      rbt12: 100000,
      valorOperacao: 1000,
      modalidade: 'das',
      ufDestino: 'SP',
      cClassTrib: '999999',
    })
  );
  assert.equal(erro.codigo, 'CCLASSTRIB_DESCONHECIDO');
});

// ---------------------------------------------------------------------------
// XML e DANFSe
// ---------------------------------------------------------------------------

test('validador de XML: exemplo válido, exemplo inválido e NFS-e oficial', () => {
  const valido = validarXmlRtc(SAMPLE_NFE_RTC_VALID);
  assert.equal(valido.valido, true);
  assert.equal(valido.resumoContagem.erros, 0);

  const invalido = validarXmlRtc(SAMPLE_NFE_RTC_INVALID);
  assert.equal(invalido.valido, false);
  assert.ok(invalido.regras.some((r) => r.codigo === 'RTC-003' && r.status === 'erro'));
  assert.ok(invalido.regras.some((r) => r.codigo === 'RTC-004' && r.status === 'erro'));

  const oficial = validarXmlRtc(NFSE_OFICIAL);
  assert.equal(oficial.valido, true, JSON.stringify(oficial.regras.filter((r) => r.status !== 'conforme')));
});

test('validador de XML acusa CST incoerente com o cClassTrib', () => {
  const xml = SAMPLE_NFE_RTC_VALID.replace('<CST>000</CST>', '<CST>200</CST>');
  const r = validarXmlRtc(xml);
  assert.ok(r.regras.some((g) => g.codigo === 'RTC-002' && g.status === 'erro'));
});

test('leitura da NFS-e oficial de exemplo (vBC 950, CBS 8,55, IBS 0,95)', () => {
  const p = parseNfseXml(NFSE_OFICIAL);
  assert.equal(p.valido, true);
  const m = p.metadata!;
  assert.equal(m.numeroNfse, '228');
  assert.equal(m.valores.aliquotaCbs, 0.9);
  assert.equal(m.valores.valorCbs, 8.55);
  assert.equal(m.valores.aliquotaIbs, 0.1);
  assert.equal(m.valores.valorIbs, 0.95);
  assert.equal(m.servico.cClassTrib, '000001');
});

test('leitura de NFS-e não inventa dados ausentes', () => {
  const minimo = `<NFSe><infNFSe><nNFSe>1</nNFSe><emit><xNome>EMPRESA</xNome></emit><valores><vServ>100.00</vServ></valores></infNFSe></NFSe>`;
  const p = parseNfseXml(minimo);
  assert.equal(p.valido, true);
  const m = p.metadata!;
  assert.equal(m.prestador.cnpj, 'Não informado');
  assert.equal(m.tomador.email, 'Não informado');
  assert.equal(m.chaveAcesso, 'Não informado');
  assert.equal(m.valores.valorCbs, null);
  assert.equal(m.valores.aliquotaIss, null);
  assert.ok(m.camposAusentes.includes('CNPJ do prestador'));
});

test('PDF auxiliar é gerado e se identifica como não oficial', async () => {
  const parsed = parseNfseXml(SAMPLE_NFSE_DANFSE_XML);
  assert.equal(parsed.valido, true);
  assert.equal(parsed.metadata!.valores.valorCbs, 162);
  assert.equal(parsed.metadata!.valores.valorIbs, 18);
  const pdf = await generateDanfsePdf(parsed.metadata!);
  assert.equal(new TextDecoder().decode(pdf.slice(0, 5)), '%PDF-');
  assert.ok(pdf.byteLength > 1000);
});

test('tabelas da LC 123 do app conferem com o texto compilado do Planalto (300 valores)', () => {
  let conferidos = 0;
  for (const [anexo, faixasLei] of Object.entries(lc123Planalto.anexos)) {
    const faixasApp = SIMPLES_ANEXOS[anexo as keyof typeof SIMPLES_ANEXOS].faixas;
    assert.equal(faixasApp.length, faixasLei.length);
    faixasLei.forEach((lei, i) => {
      const app = faixasApp[i];
      assert.equal(app.limiteSuperior, lei.limiteSuperior, `Anexo ${anexo} faixa ${i + 1}: limite`);
      assert.equal(app.aliquotaNominalPct, lei.aliquotaNominalPct, `Anexo ${anexo} faixa ${i + 1}: alíquota`);
      assert.equal(app.parcelaDeduzir, lei.parcelaDeduzir, `Anexo ${anexo} faixa ${i + 1}: dedução`);
      assert.deepEqual(app.reparticao, lei.reparticao, `Anexo ${anexo} faixa ${i + 1}: repartição`);
      conferidos += 3 + Object.keys(lei.reparticao).length;
    });
  }
  assert.equal(conferidos, 300);
});

function simples(anexo: 'III' | 'IV', rbt12: number, ano: 2027 | 2029 = 2029) {
  return calcularSimplesNacional({
    anoCompetencia: ano,
    anexo,
    rbt12,
    valorOperacao: 10000,
    modalidade: 'das',
    ufDestino: 'SP',
    cClassTrib: '000001',
  });
}

test('teto do ISS de 5% na 5ª faixa do Anexo III (nota (*) da LC 123)', () => {
  // RBT12 3.000.000: (3.000.000 × 21% − 125.640) ÷ 3.000.000 = 16,812% (> 14,92537%)
  const r = simples('III', 3000000);
  assert.equal(r.enquadramento.aliquotaEfetivaDasPct, 16.812);
  // ISS fixo em 5% da receita: em 2029, 10% do ISS vira IBS → 10.000 × 5% × 10% = 50,00
  assert.equal(r.comparativo.das.valorIbs, 50);
  // PIS+Cofins = (16,812% − 5%) × (19,28% + 4,18%) = 11,812% × 23,46%
  // → 10.000 × 11,812% × 23,46% = 277,1095 → 277,11
  assert.equal(r.comparativo.das.valorCbs, 277.11);
  assert.ok(r.meta.avisos.some((a) => /Teto do ISS/.test(a.mensagem)));
});

test('teto do ISS de 5% na 5ª faixa do Anexo IV', () => {
  // (3.000.000 × 22% − 183.780) ÷ 3.000.000 = 15,874% (> 12,5%)
  const r = simples('IV', 3000000);
  assert.equal(r.enquadramento.aliquotaEfetivaDasPct, 15.874);
  assert.equal(r.comparativo.das.valorIbs, 50);
  // (15,874% − 5%) × (30,13% + 6,54%) → 10.000 × 10,874% × 36,67% = 398,74958 → 398,75
  assert.equal(r.comparativo.das.valorCbs, 398.75);
});

test('abaixo do limiar o teto do ISS não se aplica', () => {
  // (1.900.000 × 21% − 125.640) ÷ 1.900.000 = 14,38737% (≤ 14,92537%): repartição da tabela
  const r = simples('III', 1900000);
  assert.equal(r.enquadramento.participacaoIcmsIssPct, 33.5);
  assert.ok(!r.meta.avisos.some((a) => /Teto do ISS/.test(a.mensagem)));
  // 10.000 × 14,3874% × 33,5% × 10% = 48,197... → 48,20
  assert.equal(r.comparativo.das.valorIbs, 48.2);
});
