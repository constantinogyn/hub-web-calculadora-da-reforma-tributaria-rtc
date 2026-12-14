import test from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { REFERENCIAS_OFICIAIS } from '../src/engines/referencias';
import { createApiApp } from './app';
import { compararVersoes, consultarAtualizacoes, criarVerificadorAtualizacoes, partesVersao } from './atualizacoes';

/** fetch falso: responde com as tags dadas para cada repositório. */
function fetchCom(tagsPorRepo: Record<string, string[]>, status = 200): typeof fetch {
  return (async (url: string | URL | Request) => {
    const repo = String(url).match(/repos\/(.+?)\/tags/)?.[1] ?? '';
    const tags = (tagsPorRepo[repo] ?? []).map((name) => ({ name }));
    return new Response(JSON.stringify(status === 200 ? tags : { message: 'erro' }), { status });
  }) as typeof fetch;
}

const TAGS_ATUAIS = Object.fromEntries(REFERENCIAS_OFICIAIS.map((r) => [r.repositorio, ['0.9.0', r.tag, 'snapshot']]));

test('comparação de versões numéricas', () => {
  assert.deepEqual(partesVersao('v1.7.3'), [1, 7, 3]);
  assert.equal(partesVersao('snapshot'), null);
  assert.ok(compararVersoes([1, 10, 0], [1, 9, 9]) > 0);
  assert.equal(compararVersoes([1, 7], [1, 7, 0]), 0);
});

test('mesma versão do app: "atualizado"', async () => {
  const r = await consultarAtualizacoes(fetchCom(TAGS_ATUAIS));
  assert.equal(r.repositorios.length, REFERENCIAS_OFICIAIS.length);
  for (const repo of r.repositorios) assert.equal(repo.situacao, 'atualizado');
});

test('tag mais nova no GitHub: "nova_versao", sem mudar a versão usada', async () => {
  const regime = REFERENCIAS_OFICIAIS.find((r) => r.id === 'regime-regular')!;
  const r = await consultarAtualizacoes(fetchCom({ ...TAGS_ATUAIS, [regime.repositorio]: ['1.7.3', '1.10.0', '1.8.1'] }));
  const situacao = r.repositorios.find((x) => x.id === 'regime-regular')!;
  assert.equal(situacao.situacao, 'nova_versao');
  assert.equal(situacao.tagMaisRecente, '1.10.0');
  assert.equal(situacao.tagUsada, regime.tag);
  assert.match(situacao.detalhe, /não mudam sozinhos/);
});

test('sem internet ou com limite da API: "nao_verificado", nunca "atualizado"', async () => {
  const semRede = (async () => {
    throw new TypeError('fetch failed');
  }) as typeof fetch;
  for (const r of [await consultarAtualizacoes(semRede), await consultarAtualizacoes(fetchCom({}, 403))]) {
    for (const repo of r.repositorios) {
      assert.equal(repo.situacao, 'nao_verificado');
      assert.equal(repo.tagMaisRecente, null);
    }
  }
});

test('o resultado fica guardado: não consulta o GitHub a cada abertura', async () => {
  let chamadas = 0;
  const contar = (async (url: string | URL | Request) => {
    chamadas++;
    return fetchCom(TAGS_ATUAIS)(url);
  }) as typeof fetch;
  const verificar = criarVerificadorAtualizacoes(contar);
  await verificar();
  await verificar();
  assert.equal(chamadas, REFERENCIAS_OFICIAIS.length);
});

test('rota /api/v1/atualizacoes responde com a situação de cada repositório', async () => {
  const server = createApiApp({ fetchGithub: fetchCom(TAGS_ATUAIS) }).listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', () => resolve()));
  try {
    const { port } = server.address() as AddressInfo;
    const res = await fetch(`http://127.0.0.1:${port}/api/v1/atualizacoes`);
    assert.equal(res.status, 200);
    const corpo = await res.json();
    assert.equal(corpo.repositorios.length, REFERENCIAS_OFICIAIS.length);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('RTC_GITHUB_TOKEN, se definido, vai no cabeçalho Authorization', async () => {
  const vistos: (string | null)[] = [];
  const fetchEspiao = (async (_url: string | URL | Request, init?: RequestInit) => {
    vistos.push(new Headers(init?.headers).get('authorization'));
    return new Response('[]', { status: 200 });
  }) as typeof fetch;
  const anterior = process.env.RTC_GITHUB_TOKEN;
  try {
    delete process.env.RTC_GITHUB_TOKEN;
    await consultarAtualizacoes(fetchEspiao);
    assert.ok(vistos.every((v) => v === null));
    vistos.length = 0;
    process.env.RTC_GITHUB_TOKEN = 'token-de-teste';
    await consultarAtualizacoes(fetchEspiao);
    assert.ok(vistos.length > 0 && vistos.every((v) => v === 'Bearer token-de-teste'));
  } finally {
    if (anterior === undefined) delete process.env.RTC_GITHUB_TOKEN;
    else process.env.RTC_GITHUB_TOKEN = anterior;
  }
});
