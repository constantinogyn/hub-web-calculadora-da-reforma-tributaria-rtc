import { CLASSIFICACOES, FONTE_CATALOGO } from '../src/engines/classificacao';
import { generateDanfsePdf } from '../src/engines/danfsePdf';
import {
  AVISO_NAO_OFICIAL,
  DATA_CONFERENCIA_REFERENCIAS,
  NOME_APP,
  REFERENCIAS_OFICIAIS,
} from '../src/engines/referencias';
import { calcularRegimeRegular } from '../src/engines/regimeRegular';
import { calcularSimplesNacional } from '../src/engines/simplesNacional';
import type { AutotesteMotor, HealthResponse } from '../src/engines/types';
import { SAMPLE_NFE_RTC_VALID, SAMPLE_NFSE_DANFSE_XML, parseNfseXml, validarXmlRtc } from '../src/engines/xmlTools';
import pacote from '../package.json';

/**
 * Autotestes executados a cada chamada de /api/v1/health. Cada um roda um
 * cálculo de conferência com resultado conhecido (exemplos dos repositórios
 * oficiais) e informa se o resultado bateu. Não há outra "verificação":
 * o app não executa nem consulta os motores oficiais.
 */
type Conferencia = Omit<AutotesteMotor, 'status' | 'detalhe'> & {
  executar: () => Promise<string> | string;
};

function exigir(condicao: boolean, mensagem: string): void {
  if (!condicao) throw new Error(mensagem);
}

const CONFERENCIAS: Conferencia[] = [
  {
    id: 'regime-regular',
    nome: 'Regime Regular (CBS, IBS e IS)',
    endpoint: '/api/v1/regime-regular/calcular',
    executar: () => {
      // Exemplo de docs/exemplos.md do repositório oficial (item 200028).
      const r = calcularRegimeRegular({
        anoCompetencia: 2027,
        dataFatoGerador: '2027-01-01',
        tipoOperacao: 'servico',
        ufOrigem: 'RS',
        ufDestino: 'RS',
        municipioDestino: 'Porto Alegre',
        aliquotasNominais: { cbs: 8.8, ibsEstadual: 0.05, ibsMunicipal: 0.05 },
        itens: [
          { id: '1', descricao: 'Educação', ncmNbs: '1.2201', cst: '200', cClassTrib: '200028', quantidade: 1, valorUnitario: 1200, desconto: 0 },
        ],
      });
      exigir(r.resumo.cbs === 42.24 && r.resumo.ibs === 0.48, `esperado CBS 42,24 e IBS 0,48; obtido ${r.resumo.cbs} e ${r.resumo.ibs}`);
      return 'Exemplo oficial (cClassTrib 200028, base 1.200,00) conferido: CBS 42,24 e IBS 0,48.';
    },
  },
  {
    id: 'simples-nacional',
    nome: 'Simples Nacional (estimativa)',
    endpoint: '/api/v1/simples-nacional/calcular',
    executar: () => {
      const r = calcularSimplesNacional({
        anoCompetencia: 2027,
        anexo: 'III',
        rbt12: 600000,
        valorOperacao: 10000,
        modalidade: 'das',
        ufDestino: 'SP',
        cClassTrib: '000001',
        aliquotasSimplesInformadas: { cbs: 1.5, ibs: 0.25 },
      });
      exigir(r.enquadramento.aliquotaEfetivaDasPct === 10.56, 'alíquota efetiva do DAS diferente de 10,56%');
      exigir(r.comparativo.das.valorCbs === 150 && r.comparativo.das.valorIbs === 25, 'fórmula base × pCBSSN/pIBSSN divergente');
      return 'Fórmula com pCBSSN/pIBSSN e alíquota efetiva do DAS conferidas (as tabelas da LC 123 são conferidas com o texto da lei nos testes automatizados, não aqui).';
    },
  },
  {
    id: 'validador-xml',
    nome: 'Validador de XML (simplificado)',
    endpoint: '/api/v1/regime-regular/validar-xml',
    executar: () => {
      const r = validarXmlRtc(SAMPLE_NFE_RTC_VALID);
      exigir(r.valido, 'o XML de exemplo deveria ser aceito');
      return 'XML de exemplo aceito sem erros.';
    },
  },
  {
    id: 'danfse',
    nome: 'Resumo em PDF da NFS-e (não oficial)',
    endpoint: '/api/v1/danfse/gerar',
    executar: async () => {
      const p = parseNfseXml(SAMPLE_NFSE_DANFSE_XML);
      exigir(p.valido && !!p.metadata, 'XML de exemplo não foi lido');
      const pdf = await generateDanfsePdf(p.metadata!);
      exigir(new TextDecoder().decode(pdf.slice(0, 5)) === '%PDF-', 'saída não é um PDF');
      return `PDF de exemplo gerado (${pdf.byteLength} bytes).`;
    },
  },
];

export async function montarHealth(): Promise<HealthResponse> {
  const autotestes: AutotesteMotor[] = [];
  for (const { executar, ...info } of CONFERENCIAS) {
    try {
      autotestes.push({ ...info, status: 'ok', detalhe: await executar() });
    } catch (erro) {
      autotestes.push({
        ...info,
        status: 'falhou',
        detalhe: erro instanceof Error ? erro.message : String(erro),
      });
    }
  }
  return {
    status: autotestes.every((a) => a.status === 'ok') ? 'ok' : 'falhou',
    timestamp: new Date().toISOString(),
    app: { nome: NOME_APP, versao: pacote.version, aviso: AVISO_NAO_OFICIAL },
    dadosOficiais: {
      repositorio: FONTE_CATALOGO.repositorio,
      tag: FONTE_CATALOGO.tag,
      commit: FONTE_CATALOGO.commit,
      ultimaMigracao: FONTE_CATALOGO.ultimaMigracao,
      dataUltimaMigracao: FONTE_CATALOGO.dataUltimaMigracao,
      totalClassificacoes: CLASSIFICACOES.length,
      licenca: FONTE_CATALOGO.licenca,
    },
    referencias: REFERENCIAS_OFICIAIS.map((r) => ({
      id: r.id,
      nome: r.nome,
      repositorio: r.repositorio,
      url: r.url,
      tag: r.tag,
      commit: r.commit,
      usoNoApp: r.usoNoApp,
    })),
    dataConferenciaReferencias: DATA_CONFERENCIA_REFERENCIAS,
    autotestes,
  };
}
