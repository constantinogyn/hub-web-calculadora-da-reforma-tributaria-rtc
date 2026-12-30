import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { fetchHealth } from './api';

const original = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = original;
});
const responder = (corpo: string, status: number) => {
  globalThis.fetch = async () => new Response(corpo, { status });
};

test('resposta em HTML vira mensagem em português', async () => {
  responder('<html>Bad Gateway</html>', 502);
  await assert.rejects(fetchHealth(), /não respondeu como esperado/);
  responder('<html>Payload Too Large</html>', 413);
  await assert.rejects(fetchHealth(), /grande demais/);
});

test('erro em JSON mantém a mensagem do servidor', async () => {
  responder('{"error":"Falhou aqui."}', 500);
  await assert.rejects(fetchHealth(), /Falhou aqui\./);
});
