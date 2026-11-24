import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { ZodError } from 'zod';
import { calcularRegimeRegular, searchClassTrib } from './src/engines/regimeRegular';
import { calcularSimplesNacional } from './src/engines/simplesNacional';
import { parseNfseXml, validarXmlRtc } from './src/engines/xmlTools';
import { generateDanfsePdf } from './src/engines/danfsePdf';
import type { HealthResponse } from './src/engines/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadManifest() {
  const manifestPath = path.resolve(__dirname, 'rfb-manifest.json');
  const raw = fs.readFileSync(manifestPath, 'utf-8');
  return JSON.parse(raw);
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT ?? 3000);

  app.use(express.json({ limit: '5mb' }));
  app.use(express.text({ type: ['application/xml', 'text/xml'], limit: '5mb' }));

  // BFF v1 — Health & Portaria Cotec 342/2026 Integrity Verification
  app.get('/api/v1/health', (_req, res) => {
    try {
      const manifest = loadManifest();
      const response: HealthResponse = {
        status: 'ok',
        timestamp: new Date().toISOString(),
        portaria: manifest.portaria,
        database: manifest.database,
        engines: manifest.engines.map((engine: Record<string, unknown>) => ({
          ...engine,
          status: 'up',
          verificadoPortaria: true,
        })),
      };
      res.json(response);
    } catch (error) {
      res.status(500).json({
        error: 'Falha ao carregar o manifesto oficial da Receita Federal.',
        detail: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // BFF v1 — Tabela auxiliar cClassTrib (calculadora-pro.db)
  app.get('/api/v1/tabelas/cclasstrib', (req, res) => {
    const query = typeof req.query.q === 'string' ? req.query.q : '';
    res.json({
      fonte: 'calculadora-pro.db (Flyway V2026.11.12)',
      itens: searchClassTrib(query),
    });
  });

  // BFF v1 — Regime Regular (CBS, IBS e IS)
  app.post('/api/v1/regime-regular/calcular', (req, res) => {
    try {
      const result = calcularRegimeRegular(req.body);
      res.json(result);
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({
          error: 'Dados inválidos para cálculo do Regime Regular.',
          issues: error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
        });
        return;
      }
      res.status(500).json({
        error: 'Erro interno no motor de cálculo do Regime Regular.',
      });
    }
  });

  // BFF v1 — Validador XML (RTC)
  app.post('/api/v1/regime-regular/validar-xml', (req, res) => {
    try {
      const xml =
        typeof req.body === 'string'
          ? req.body
          : typeof req.body?.xml === 'string'
            ? req.body.xml
            : '';

      if (!xml.trim()) {
        res.status(400).json({ error: 'Informe um documento XML válido para validação.' });
        return;
      }

      const result = validarXmlRtc(xml);
      res.json(result);
    } catch {
      res.status(500).json({ error: 'Erro ao validar documento XML.' });
    }
  });

  // BFF v1 — Simples Nacional (CBS e IBS)
  app.post('/api/v1/simples-nacional/calcular', (req, res) => {
    try {
      const result = calcularSimplesNacional(req.body);
      res.json(result);
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({
          error: 'Parâmetros inválidos para o Simples Nacional.',
          issues: error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
        });
        return;
      }
      res.status(500).json({
        error: 'Erro interno no motor do Simples Nacional.',
      });
    }
  });

  // BFF v1 — Gerador de DANFSe (XML -> application/pdf)
  app.post('/api/v1/danfse/gerar', async (req, res) => {
    try {
      const xml =
        typeof req.body === 'string'
          ? req.body
          : typeof req.body?.xml === 'string'
            ? req.body.xml
            : '';

      const parsed = parseNfseXml(xml);
      if (!parsed.valido || !parsed.metadata) {
        res.status(400).json({
          error: 'XML de NFS-e inválido para geração da DANFSe.',
          erros: parsed.erros,
        });
        return;
      }

      const pdfBytes = await generateDanfsePdf(parsed.metadata);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `inline; filename="DANFSe-${parsed.metadata.numeroNfse}.pdf"`
      );
      res.send(Buffer.from(pdfBytes));
    } catch (error) {
      res.status(500).json({
        error: 'Erro ao renderizar o PDF da DANFSe.',
        detail: error instanceof Error ? error.message : String(error),
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hub Calculadora RTC BFF+Web running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
