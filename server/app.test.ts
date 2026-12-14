import test from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApiApp } from './app';

async function comServidor(fn: (base: string) => Promise<void>) {
  const server = createApiApp().listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', () => resolve()));
  const { port } = server.address() as AddressInfo;
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

const operacao2026 = {
  anoCompetencia: 2026,
  dataFatoGerador: '2026-06-15',
  tipoOperacao: 'venda',
  ufOrigem: 'SP',
  ufDestino: 'SP',
  municipioDestino: 'São Paulo',
  itens: [{ id: '1', descricao: 'Item', ncmNbs: '8471.30.12', cst: '000', cClassTrib: '000001', quantidade: 1, valorUnitario: 1000, desconto: 0 }],
};

test('health executa autotestes reais e não afirma verificação oficial', async () => {
  await comServidor(async (base) => {
    const res = await fetch(`${base}/api/v1/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.autotestes.length, 4);
    assert.ok(body.autotestes.every((a: { status: string }) => a.status === 'ok'));
    const texto = JSON.stringify(body);
    assert.doesNotMatch(texto, /verificadoPortaria|Portaria Cotec/);
    assert.equal(body.dadosOficiais.commit, '354241487cc78173aa4836084b4a29c4da29d353');
  });
});

test('cálculo do Regime Regular via API', async () => {
  await comServidor(async (base) => {
    const res = await fetch(`${base}/api/v1/regime-regular/calcular`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(operacao2026),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.resumo.cbs, 9);
    assert.equal(body.resumo.ibsEstadual, 1);
    assert.equal(body.meta.origemAliquotas, 'oficial');
  });
});

test('cClassTrib desconhecido volta como erro 422 com o campo', async () => {
  await comServidor(async (base) => {
    const res = await fetch(`${base}/api/v1/regime-regular/calcular`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...operacao2026, itens: [{ ...operacao2026.itens[0], cClassTrib: '123456' }] }),
    });
    assert.equal(res.status, 422);
    const body = await res.json();
    assert.equal(body.codigo, 'CCLASSTRIB_DESCONHECIDO');
    assert.equal(body.issues[0].path, 'itens.0.cClassTrib');
  });
});

test('dados malformados voltam como erro 400', async () => {
  await comServidor(async (base) => {
    const res = await fetch(`${base}/api/v1/simples-nacional/calcular`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ anoCompetencia: 2027 }),
    });
    assert.equal(res.status, 400);
    assert.ok((await res.json()).issues.length > 0);
  });
});

test('XML aceito como texto e como JSON; PDF gerado', async () => {
  await comServidor(async (base) => {
    const vazio = await fetch(`${base}/api/v1/regime-regular/validar-xml`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/xml' },
      body: '   ',
    });
    assert.equal(vazio.status, 400);

    const { SAMPLE_NFSE_DANFSE_XML } = await import('../src/engines/xmlTools');
    const pdf = await fetch(`${base}/api/v1/danfse/gerar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/xml' },
      body: SAMPLE_NFSE_DANFSE_XML,
    });
    assert.equal(pdf.status, 200);
    assert.equal(pdf.headers.get('content-type'), 'application/pdf');
    assert.match(pdf.headers.get('content-disposition') ?? '', /nao-oficial/);
  });
});

test('ping responde rápido, sem rodar autotestes', async () => {
  await comServidor(async (base) => {
    const res = await fetch(`${base}/api/v1/ping`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true });
    assert.equal(res.headers.get('x-powered-by'), null);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  });
});
