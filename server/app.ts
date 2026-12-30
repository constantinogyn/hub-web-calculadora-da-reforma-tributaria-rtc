import express, { type NextFunction, type Request, type Response } from 'express';
import { ZodError } from 'zod';
import { ErroValidacaoCalculo, FONTE_CATALOGO } from '../src/engines/classificacao';
import { generateDanfsePdf } from '../src/engines/danfsePdf';
import { calcularRegimeRegular, searchClassTrib } from '../src/engines/regimeRegular';
import { calcularSimplesNacional } from '../src/engines/simplesNacional';
import { parseNfseXml, validarXmlRtc } from '../src/engines/xmlTools';
import { criarVerificadorAtualizacoes } from './atualizacoes';
import { montarHealth } from './autoteste';

/** Lê o XML enviado como texto (application/xml) ou como JSON { xml }. */
function lerXml(req: Request): string {
  if (typeof req.body === 'string') return req.body;
  if (typeof req.body?.xml === 'string') return req.body.xml;
  return '';
}

/** Envolve uma rota e devolve os erros conhecidos com mensagem clara. */
function rota(
  mensagemErroInterno: string,
  handler: (req: Request, res: Response) => unknown | Promise<unknown>
) {
  return async (req: Request, res: Response, _next: NextFunction) => {
    try {
      await handler(req, res);
    } catch (erro) {
      if (erro instanceof ZodError) {
        res.status(400).json({
          error: 'Dados inválidos.',
          issues: erro.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
        });
        return;
      }
      if (erro instanceof ErroValidacaoCalculo) {
        res.status(422).json({
          error: erro.message,
          codigo: erro.codigo,
          issues: [{ path: erro.campo ?? '', message: erro.message }],
        });
        return;
      }
      console.error(erro);
      res.status(500).json({ error: mensagemErroInterno });
    }
  };
}

interface OpcoesApi {
  /** Substitui o fetch usado para consultar o GitHub (usado nos testes). */
  fetchGithub?: typeof fetch;
}

/** Cria o app Express só com a API (sem servir o front-end). */
export function createApiApp(opcoes: OpcoesApi = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });
  const verificarAtualizacoes = criarVerificadorAtualizacoes(opcoes.fetchGithub ?? fetch);
  app.use(express.json({ limit: '5mb' }));
  app.use(express.text({ type: ['application/xml', 'text/xml'], limit: '5mb' }));

  // Verificação leve de que o servidor está no ar (usada pelo Render).
  app.get('/api/v1/ping', (_req, res) => {
    res.json({ ok: true });
  });

  app.get(
    '/api/v1/health',
    rota('Falha ao executar os autotestes.', async (_req, res) => {
      res.json(await montarHealth());
    })
  );

  // Só informa se há versões novas dos repositórios oficiais; não altera dados.
  app.get(
    '/api/v1/atualizacoes',
    rota('Falha ao verificar atualizações.', async (_req, res) => {
      res.json(await verificarAtualizacoes());
    })
  );

  app.get(
    '/api/v1/tabelas/cclasstrib',
    rota('Falha ao consultar a tabela de cClassTrib.', (req, res) => {
      const query = typeof req.query.q === 'string' ? req.query.q : '';
      res.json({
        fonte: `${FONTE_CATALOGO.repositorio}, tag ${FONTE_CATALOGO.tag} (migrações até ${FONTE_CATALOGO.ultimaMigracao})`,
        itens: searchClassTrib(query),
      });
    })
  );

  app.post(
    '/api/v1/regime-regular/calcular',
    rota('Erro interno no cálculo do Regime Regular.', (req, res) => {
      res.json(calcularRegimeRegular(req.body));
    })
  );

  app.post(
    '/api/v1/regime-regular/validar-xml',
    rota('Erro ao validar o XML.', (req, res) => {
      const xml = lerXml(req);
      if (!xml.trim()) {
        res.status(400).json({ error: 'Informe um documento XML para validação.' });
        return;
      }
      res.json(validarXmlRtc(xml));
    })
  );

  app.post(
    '/api/v1/simples-nacional/calcular',
    rota('Erro interno no cálculo do Simples Nacional.', (req, res) => {
      res.json(calcularSimplesNacional(req.body));
    })
  );

  app.post(
    '/api/v1/danfse/gerar',
    rota('Erro ao gerar o PDF.', async (req, res) => {
      const parsed = parseNfseXml(lerXml(req));
      if (!parsed.valido || !parsed.metadata) {
        res.status(400).json({ error: 'XML de NFS-e inválido para gerar o PDF.', erros: parsed.erros });
        return;
      }
      const pdf = await generateDanfsePdf(parsed.metadata);
      const nome = parsed.metadata.numeroNfse.replace(/[^\w.-]/g, '_').slice(0, 60);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="resumo-nfse-${nome}-nao-oficial.pdf"`);
      res.send(Buffer.from(pdf));
    })
  );

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Rota da API não encontrada.' });
  });

  return app;
}
