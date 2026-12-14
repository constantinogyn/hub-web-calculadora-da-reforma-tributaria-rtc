import express from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { createApiApp } from './server/app';

/**
 * Ponto de entrada.
 * - `npm run dev`: API + front-end com Vite (recarregamento automático).
 * - `npm start` (flag --production): API + arquivos já gerados em dist/
 *   (rode `npm run build` antes).
 * A flag substitui NODE_ENV=production, que não funciona no Prompt do Windows.
 */
const producao = process.argv.includes('--production') || process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT ?? 3000);
// No Render (que define RENDER=true) o app precisa aceitar conexões de fora;
// no seu computador, por segurança, só do próprio computador.
const HOST = process.env.HOST ?? (process.env.RENDER ? '0.0.0.0' : '127.0.0.1');

async function iniciar() {
  const app = createApiApp();

  if (producao) {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    if (!existsSync(path.join(distDir, 'index.html'))) {
      throw new Error('Pasta dist/ não encontrada. Rode "npm run build" antes de "npm start".');
    }
    app.use(express.static(distDir));
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    // Import dinâmico: o Vite só é carregado em desenvolvimento.
    const { createServer } = await import('vite');
    const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`Simulador RTC (não oficial) em http://localhost:${PORT} (${producao ? 'produção' : 'desenvolvimento'})`);
  });
}

iniciar().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
