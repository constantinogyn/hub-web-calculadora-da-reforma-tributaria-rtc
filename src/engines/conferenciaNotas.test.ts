import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { conferirNota, gerarCsvConferencia, resumirPorMes, type ConferenciaNota, type TributoNota } from './conferenciaNotas';
import { validarXmlRtc } from './xmlTools';

const fixture = (nome: string) => readFileSync(new URL(`./__fixtures__/${nome}`, import.meta.url), 'utf8');

function tributo(nota: ConferenciaNota, item: number, t: TributoNota) {
  const achado = nota.itens[item].tributos.find((x) => x.tributo === t);
  assert.ok(achado, `tributo ${t} do item ${item + 1}`);
  return achado;
}

// ---- Exemplos oficiais (repositório da Receita Federal, tag 1.7.3)

test('NF-e oficial: redução de 100% (pAliqEfet 0) confere em todos os tributos', () => {
  const nota = conferirNota(fixture('nfe_valido.xml'), 'nfe_valido.xml');
  assert.equal(nota.tipo, 'NF-e');
  assert.equal(nota.chave, '21250911111111000111558890000000051003360290');
  assert.equal(nota.competencia, '2025-09');
  assert.equal(nota.itens.length, 1);
  for (const t of ['CBS', 'IBSUF', 'IBSMun'] as const) {
    assert.equal(tributo(nota, 0, t).situacao, 'confere');
    assert.equal(tributo(nota, 0, t).valorCalculado, '0.00');
  }
  // antes de 2026 não há vigência na tabela oficial: só informa, não acusa
  assert.ok(nota.itens[0].apontamentos.some((a) => a.nivel === 'info' && /anterior a 2026/.test(a.mensagem)));
  assert.equal(nota.situacao, 'confere');
});

test('validador antigo deixa de acusar erro na NF-e oficial com redução de 100%', () => {
  const r = validarXmlRtc(fixture('nfe_valido.xml'));
  for (const codigo of ['RTC-004', 'RTC-005', 'RTC-006']) {
    assert.equal(r.regras.find((x) => x.codigo === codigo)?.status, 'conforme', codigo);
  }
});

test('NFS-e oficial de 2026: valores e alíquotas oficiais conferem (950 × 0,9% = 8,55; 950 × 0,1% = 0,95)', () => {
  const nota = conferirNota(fixture('nfse_valido_com_IBSCBS.xml'), 'nfse.xml');
  assert.equal(nota.tipo, 'NFS-e');
  assert.equal(nota.competencia, '2026-04'); // dCompet, não a data de emissão (maio)
  assert.equal(nota.dataEmissao, '2026-05-18');
  assert.equal(tributo(nota, 0, 'CBS').valorCalculado, '8.55');
  assert.equal(tributo(nota, 0, 'IBSUF').valorCalculado, '0.95');
  assert.equal(tributo(nota, 0, 'IBSMun').valorCalculado, '0.00');
  assert.deepEqual(nota.totais, { CBS: '8.55', IBSUF: '0.95', IBSMun: '0.00' });
  assert.equal(nota.itens[0].cClassTrib, '000001');
  assert.equal(nota.itens[0].cst, '000');
  assert.deepEqual(nota.itens[0].apontamentos, []);
  assert.equal(nota.situacao, 'confere');
});

test('NFC-e oficial (números ilustrativos): divergências apontadas pela fórmula do leiaute', () => {
  const nota = conferirNota(fixture('nfce_valido.xml'), 'nfce.xml');
  assert.equal(nota.tipo, 'NFC-e');
  const cbs = tributo(nota, 0, 'CBS');
  // arred2(800 × 1,50% ) − vDif 8 = 4,00; a nota traz 130
  assert.equal(cbs.valorCalculado, '4.00');
  assert.equal(cbs.valorNota, '130.00');
  assert.equal(cbs.situacao, 'diverge');
  // 2% × (1 − 1%) = 1,98%, e a nota traz 1,50%
  assert.equal(cbs.aliquotaEfetivaCalculada, '1.98');
  assert.match(cbs.mensagem, /alíquota efetiva da nota \(1,5%\)/);
  assert.ok(nota.apontamentos.some((a) => /Total de CBS/.test(a.mensagem)));
  assert.ok(nota.itens[0].apontamentos.some((a) => a.nivel === 'alerta' && /referência oficial de 2026 \(0,9%\)/.test(a.mensagem)));
  assert.equal(nota.situacao, 'diverge');
});

// ---- Notas montadas para o teste (valores calculados à mão pela fórmula)

interface ItemTeste {
  cst?: string;
  cClassTrib?: string;
  vBC: string;
  pCBS: string;
  pIBSUF?: string;
  pIBSMun?: string;
  red?: { pRedAliq: string; pAliqEfet: string };
  vCBS: string;
  vIBSUF?: string;
  vIBSMun?: string;
}

function grupo(tag: string, p: string, v: string, pTag: string, vTag: string, red?: ItemTeste['red']) {
  const gRed = red ? `<gRed><pRedAliq>${red.pRedAliq}</pRedAliq><pAliqEfet>${red.pAliqEfet}</pAliqEfet></gRed>` : '';
  return `<${tag}><${pTag}>${p}</${pTag}>${gRed}<${vTag}>${v}</${vTag}></${tag}>`;
}

function nfe(dhEmi: string, itens: ItemTeste[], emit = '11111111000111', dest = '22222222000122') {
  const dets = itens
    .map(
      (it, i) => `<det nItem="${i + 1}"><prod><xProd>Produto ${i + 1}</xProd></prod><imposto><IBSCBS>
<CST>${it.cst ?? '000'}</CST><cClassTrib>${it.cClassTrib ?? '000001'}</cClassTrib><gIBSCBS><vBC>${it.vBC}</vBC>
${grupo('gIBSUF', it.pIBSUF ?? '0.10', it.vIBSUF ?? '0.00', 'pIBSUF', 'vIBSUF', it.red && { pRedAliq: it.red.pRedAliq, pAliqEfet: '0.0400' })}
${grupo('gIBSMun', it.pIBSMun ?? '0.00', it.vIBSMun ?? '0.00', 'pIBSMun', 'vIBSMun', it.red && { pRedAliq: it.red.pRedAliq, pAliqEfet: '0.0000' })}
${grupo('gCBS', it.pCBS, it.vCBS, 'pCBS', 'vCBS', it.red)}
</gIBSCBS></IBSCBS></imposto></det>`
    )
    .join('');
  // total da nota = soma dos itens (como numa nota real)
  const soma = (f: (it: ItemTeste) => string | undefined) =>
    itens.reduce((acc, it) => acc + Math.round(Number(f(it) ?? '0') * 100), 0) / 100;
  const tot = `<total><IBSCBSTot><vBCIBSCBS>0</vBCIBSCBS><gIBS><gIBSUF><vIBSUF>${soma((i) => i.vIBSUF).toFixed(2)}</vIBSUF></gIBSUF>
<gIBSMun><vIBSMun>${soma((i) => i.vIBSMun).toFixed(2)}</vIBSMun></gIBSMun></gIBS><gCBS><vCBS>${soma((i) => i.vCBS).toFixed(2)}</vCBS></gCBS></IBSCBSTot></total>`;
  return `<?xml version="1.0"?><NFe xmlns="http://www.portalfiscal.inf.br/nfe"><infNFe Id="NFe35260611111111000111550010000000011000000010" versao="4.00">
<ide><mod>55</mod><nNF>1</nNF><dhEmi>${dhEmi}</dhEmi></ide>
<emit><CNPJ>${emit}</CNPJ><xNome>Emitente</xNome></emit><dest><CNPJ>${dest}</CNPJ><xNome>Destinatario</xNome></dest>
${dets}${tot}</infNFe></NFe>`;
}

test('NF-e com vários itens: confere cada item (não só o primeiro)', () => {
  const xml = nfe('2026-06-10T10:00:00-03:00', [
    // 1000 × 0,90% = 9,00 ; 1000 × 0,10% = 1,00
    { vBC: '1000.00', pCBS: '0.90', vCBS: '9.00', vIBSUF: '1.00' },
    // 333,33 × 0,90% = 2,99997 → 3,00; nota com 2,99 (1 centavo)
    { vBC: '333.33', pCBS: '0.90', vCBS: '2.99', vIBSUF: '0.33' },
    // 500 × 0,90% = 4,50; nota com 45,00
    { vBC: '500.00', pCBS: '0.90', vCBS: '45.00', vIBSUF: '0.50' },
  ]);
  const nota = conferirNota(xml, 'tres-itens.xml');
  assert.equal(nota.itens.length, 3);
  assert.equal(tributo(nota, 0, 'CBS').situacao, 'confere');
  assert.equal(tributo(nota, 1, 'CBS').valorCalculado, '3.00');
  assert.equal(tributo(nota, 1, 'CBS').situacao, 'arredondamento');
  assert.equal(tributo(nota, 2, 'CBS').valorCalculado, '4.50');
  assert.equal(tributo(nota, 2, 'CBS').situacao, 'diverge');
  assert.equal(nota.situacao, 'diverge');

  // a API antiga também passa a olhar todos os itens
  const regra = validarXmlRtc(xml).regras.find((r) => r.codigo === 'RTC-004');
  assert.equal(regra?.status, 'erro');
  assert.match(regra?.mensagem ?? '', /3 itens conferidos/);
  assert.match(regra?.mensagem ?? '', /itens com apontamento: 3, 2/);
});

test('redução oficial de 60% (cClassTrib 200034): 0,90% × 40% = 0,36%; 1000 × 0,36% = 3,60', () => {
  const ok = conferirNota(
    nfe('2026-03-01T08:00:00-03:00', [
      { cst: '200', cClassTrib: '200034', vBC: '1000.00', pCBS: '0.90', red: { pRedAliq: '60.00', pAliqEfet: '0.3600' }, vCBS: '3.60', vIBSUF: '0.40' },
    ]),
    'reducao.xml'
  );
  const cbs = tributo(ok, 0, 'CBS');
  assert.equal(cbs.aliquotaEfetivaCalculada, '0.36');
  assert.equal(cbs.situacao, 'confere');
  assert.ok(!ok.itens[0].apontamentos.some((a) => /redução na nota/.test(a.mensagem)));

  // mesma nota sem o grupo de redução: a tabela oficial prevê 60%
  const semReducao = conferirNota(
    nfe('2026-03-01T08:00:00-03:00', [{ cst: '200', cClassTrib: '200034', vBC: '1000.00', pCBS: '0.90', vCBS: '9.00', vIBSUF: '1.00' }]),
    'sem-reducao.xml'
  );
  assert.ok(semReducao.itens[0].apontamentos.some((a) => a.nivel === 'alerta' && /prevê 60%/.test(a.mensagem)));
  assert.equal(semReducao.situacao, 'atencao');
});

test('CST incoerente e cClassTrib inexistente são erros', () => {
  const nota = conferirNota(
    nfe('2026-03-01T08:00:00-03:00', [
      { cst: '200', cClassTrib: '000001', vBC: '100.00', pCBS: '0.90', vCBS: '0.90', vIBSUF: '0.10' },
      { cClassTrib: '999999', vBC: '100.00', pCBS: '0.90', vCBS: '0.90', vIBSUF: '0.10' },
    ]),
    'codigos.xml'
  );
  assert.ok(nota.itens[0].apontamentos.some((a) => a.nivel === 'erro' && /pela tabela oficial o CST é 000/.test(a.mensagem)));
  assert.ok(nota.itens[1].apontamentos.some((a) => a.nivel === 'erro' && /999999 não existe/.test(a.mensagem)));
  assert.equal(nota.situacao, 'diverge');
});

const notaComAliquotas = (data: string, cbs: string, uf: string, mun: string) =>
  conferirNota(
    nfe(data, [{ vBC: '100.00', pCBS: cbs, vCBS: cbs, pIBSUF: uf, vIBSUF: uf, pIBSMun: mun, vIBSMun: mun }]),
    'aliquotas.xml'
  );

test('alíquota diferente da ESTIMATIVA (2028 em diante) só informa, não acusa', () => {
  const nota = notaComAliquotas('2028-02-01T08:00:00-03:00', '9.00', '0.05', '0.05');
  const avisos = nota.itens[0].apontamentos.filter((a) => /ESTIMATIVA/.test(a.mensagem));
  assert.equal(avisos.length, 1);
  assert.equal(avisos[0].nivel, 'info');
  assert.equal(nota.situacao, 'confere');
});

test('2027: compara com a alíquota fixada; a de 2026 é aceita só até fevereiro', () => {
  const mensagens = (data: string, cbs: string, uf: string, mun: string) =>
    notaComAliquotas(data, cbs, uf, mun).itens[0].apontamentos.map((a) => `${a.nivel}: ${a.mensagem}`);
  assert.deepEqual(mensagens('2027-01-10T08:00:00-03:00', '10.40', '0.05', '0.05'), []);
  const fev = mensagens('2027-02-28T08:00:00-03:00', '0.90', '0.10', '0.00');
  assert.equal(fev.length, 3);
  assert.ok(fev.every((m) => /^info: .*aceita até 28\/02\/2027/.test(m)));
  const mar = mensagens('2027-03-01T08:00:00-03:00', '0.90', '0.10', '0.00');
  assert.ok(mar.length === 3 && mar.every((m) => /^info: .*diferente da fixada para 2027/.test(m)));
});

test('sentido emitida/recebida pelo CNPJ (completo ou raiz) de quem confere', () => {
  const xml = nfe('2026-06-10T10:00:00-03:00', [{ vBC: '100.00', pCBS: '0.90', vCBS: '0.90', vIBSUF: '0.10' }]);
  assert.equal(conferirNota(xml, 'a', { meuDocumento: '11.111.111/0001-11' }).sentido, 'emitida');
  assert.equal(conferirNota(xml, 'a', { meuDocumento: '22.222.222' }).sentido, 'recebida');
  assert.equal(conferirNota(xml, 'a', { meuDocumento: '33333333000133' }).sentido, 'nao_identificado');
  assert.equal(conferirNota(xml, 'a').sentido, 'nao_identificado');
});

test('arquivo que não é nota vira "não conferido", sem quebrar', () => {
  const texto = conferirNota('isto não é xml', 'texto.txt');
  assert.equal(texto.lida, false);
  assert.equal(texto.situacao, 'nao_conferido');
  const outro = conferirNota('<?xml version="1.0"?><cteProc></cteProc>', 'cte.xml');
  assert.equal(outro.tipo, 'desconhecido');
  assert.match(outro.apontamentos[0].mensagem, /não reconhecido/);
});

test('resumo por mês soma os valores das notas', () => {
  const um = nfe('2026-06-10T10:00:00-03:00', [{ vBC: '1000.00', pCBS: '0.90', vCBS: '9.00', vIBSUF: '1.00' }]);
  const dois = nfe('2026-06-20T10:00:00-03:00', [{ vBC: '500.00', pCBS: '0.90', vCBS: '45.00', vIBSUF: '0.50' }]);
  const tres = nfe('2026-07-01T10:00:00-03:00', [{ vBC: '100.00', pCBS: '0.90', vCBS: '0.90', vIBSUF: '0.10' }]);
  const notas = [um, dois, tres].map((x, i) => conferirNota(x, `n${i}`, { meuDocumento: '11111111000111' }));
  const resumo = resumirPorMes([...notas, conferirNota('lixo', 'lixo')]);
  assert.equal(resumo.length, 2);
  assert.deepEqual(resumo[0], {
    competencia: '2026-06',
    sentido: 'emitida',
    quantidade: 2,
    confere: 1,
    atencao: 0,
    diverge: 1,
    naoConferido: 0,
    totais: { CBS: '54.00', IBSUF: '1.50', IBSMun: '0.00' },
  });
  assert.equal(resumo[1].competencia, '2026-07');
});

test('CSV para Excel: ";" como separador, vírgula decimal, uma linha por tributo', () => {
  const nota = conferirNota(fixture('nfse_valido_com_IBSCBS.xml'), 'nfse.xml');
  const csv = gerarCsvConferencia([nota, conferirNota('x', 'ruim.txt')]);
  assert.ok(csv.startsWith('﻿'));
  const linhas = csv.trim().split('\r\n');
  assert.equal(linhas.length, 1 + 3 + 1);
  const cbs = linhas.find((l) => l.includes(';CBS;'))!.split(';');
  assert.equal(cbs[15], '950,00'); // base
  assert.equal(cbs[21], '8,55'); // valor na nota
  assert.equal(cbs[22], '8,55'); // valor calculado
  assert.equal(cbs[23], 'Confere');
  assert.match(linhas[4], /^ruim\.txt;/);
  assert.equal(linhas[4].split(';').length, linhas[0].split(';').length);
});
