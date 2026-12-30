import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anoInicial } from './transicao';
import { atributo, extractAllTags, extractAllTagsComAbertura, extractTag, parseDecimal } from './xmlLeitura';
import { generateDanfsePdf } from './danfsePdf';
import { parseNfseXml, validarXmlRtc } from './xmlTools';

test('lê tags com prefixo, atributos, maiúsculas e quebras de linha', () => {
  const xml = '<a><nfe:det nItem="1">\n x \n</nfe:det><DET nItem="2">y</DET><detalhe>z</detalhe></a>';
  assert.deepEqual(extractAllTags(xml, 'det'), ['x', 'y']);
  assert.deepEqual(extractAllTagsComAbertura(xml, 'det').map((t) => atributo(t.abertura, 'nItem')), ['1', '2']);
  assert.equal(extractTag(xml, 'detalhe'), 'z');
  assert.equal(extractTag(xml, 'nada'), undefined);
  assert.equal(extractTag('<det>sem fechamento', 'det'), undefined);
});

test('XML malformado de 5 MB não trava a leitura', () => {
  const inicio = performance.now();
  for (const pedaco of ['<IBSCBS>', '<IBSCBS ', '<IBSCBS', '</IBSCBS>', '<a:']) {
    validarXmlRtc(`<NFSe>${pedaco.repeat(Math.floor(5_000_000 / pedaco.length))}`);
  }
  assert.ok(performance.now() - inicio < 5000);
});

test('número do XML tem limite de dígitos', () => {
  assert.equal(parseDecimal('9'.repeat(1_000_000)), null);
  assert.equal(parseDecimal('1e1000000'), null);
  assert.equal(parseDecimal('1234567890123,45')?.toString(), '1234567890123.45');
});

test('o app abre no ano atual, dentro de 2026 a 2033', () => {
  const ano = (a: number) => anoInicial(new Date(a, 5, 1));
  assert.deepEqual([2025, 2026, 2027, 2033, 2040].map(ano), [2026, 2026, 2027, 2033, 2033]);
});

test('textos gigantes no XML não travam a geração do PDF', async () => {
  const linhas = `a ${'b'.repeat(84)} `.repeat(30_000);
  const aninhado = `<cVerif><dhProc><dCompet>${linhas}</dCompet></dhProc></cVerif>`;
  const { metadata } = parseNfseXml(`<NFSe><infNFSe><nNFSe>1</nNFSe><emit><xNome>Teste</xNome></emit>${aninhado}<DPS><infDPS><valores><vServ>10.00</vServ></valores><serv><xDescServ>${linhas}</xDescServ></serv></infDPS></DPS></infNFSe></NFSe>`);
  assert.ok(metadata, 'o XML de teste precisa ser aceito para o PDF ser medido');
  const inicio = performance.now();
  await generateDanfsePdf(metadata);
  assert.ok(performance.now() - inicio < 5000);
});
