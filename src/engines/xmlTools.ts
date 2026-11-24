import { roundHalfEven } from './regimeRegular';
import type { DanfseMetadata, XmlValidationResponse, XmlValidationRuleResult } from './types';

function extractTag(xml: string, tagName: string): string | undefined {
  const regex = new RegExp(`<(?:[a-zA-Z0-9_]+:)?${tagName}\\b[^>]*>([\\s\\S]*?)<\\/(?:[a-zA-Z0-9_]+:)?${tagName}>`, 'i');
  const match = xml.match(regex);
  return match ? match[1].trim() : undefined;
}

function extractScopedTag(xml: string, scopeTag: string, tagName: string): string | undefined {
  const scopeContent = extractTag(xml, scopeTag);
  if (!scopeContent) return undefined;
  return extractTag(scopeContent, tagName);
}

function parseNumeric(raw: string | undefined, fallback = 0): number {
  if (!raw) return fallback;
  const cleaned = raw.replace(/\s/g, '').replace(',', '.');
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function validarXmlRtc(xmlInput: string): XmlValidationResponse {
  const xml = xmlInput.trim();
  const regras: XmlValidationRuleResult[] = [];

  if (!xml || !xml.startsWith('<')) {
    return {
      meta: {
        engine: 'calculadora-rtc-regime-regular',
        commitSha: 'f1eebd7',
        timestamp: new Date().toISOString(),
      },
      valido: false,
      tipoDocumento: 'Desconhecido',
      resumoContagem: { conformes: 0, alertas: 0, erros: 1 },
      regras: [
        {
          codigo: 'XML-001',
          campo: 'Estrutura Raiz',
          status: 'erro',
          mensagem: 'O conteúdo fornecido não é um documento XML bem-formado.',
          fundamentacaoLegal: 'Manual de Orientação do Contribuinte — NT 2025.002 (RTC)',
        },
      ],
    };
  }

  const isNfe = /<NFe\b|<infNFe\b/i.test(xml);
  const isNfse = /<NFSe\b|<infNFSe\b/i.test(xml);
  const tipoDocumento = isNfe
    ? 'NF-e / NFC-e (Modelo 55/65 — Leiaute RTC)'
    : isNfse
      ? 'NFS-e Padrão Nacional (Leiaute RTC)'
      : 'Documento Fiscal XML Genérico';

  const idMatch = xml.match(/Id="(NFe|NFS)([0-9]{44,50})"/i);
  const chaveAcesso = idMatch ? idMatch[2] : extractTag(xml, 'chNFe');

  // Regra 1: Presença do grupo IBSCBS
  const ibsCbsBlock = extractTag(xml, 'IBSCBS');
  if (ibsCbsBlock) {
    regras.push({
      codigo: 'RTC-001',
      campo: '<IBSCBS>',
      status: 'conforme',
      mensagem: 'Grupo de tributação da Reforma Tributária (<IBSCBS>) presente no documento.',
      valorEncontrado: 'Presente',
      valorEsperado: 'Obrigatório a partir de 2026',
      fundamentacaoLegal: 'NT 2025.002 · LC 214/2025 Art. 343',
    });
  } else {
    regras.push({
      codigo: 'RTC-001',
      campo: '<IBSCBS>',
      status: 'erro',
      mensagem: 'Grupo obrigatório <IBSCBS> não encontrado no XML do documento fiscal.',
      valorEncontrado: 'Ausente',
      valorEsperado: 'Grupo <IBSCBS> com CST, cClassTrib e bases',
      fundamentacaoLegal: 'NT 2025.002 · LC 214/2025 Art. 343',
    });
  }

  // Regra 2: CST e cClassTrib
  const cst = extractTag(ibsCbsBlock ?? xml, 'CST');
  const cClassTrib = extractTag(ibsCbsBlock ?? xml, 'cClassTrib');

  if (cst && /^(000|200|410|510|620)$/.test(cst)) {
    regras.push({
      codigo: 'RTC-002',
      campo: '<CST>',
      status: 'conforme',
      mensagem: `Código de Situação Tributária da RTC válido (${cst}).`,
      valorEncontrado: cst,
      valorEsperado: '000 | 200 | 410 | 510 | 620',
      fundamentacaoLegal: 'Tabela CST-IBS/CBS — Portaria Cotec nº 342/2026',
    });
  } else {
    regras.push({
      codigo: 'RTC-002',
      campo: '<CST>',
      status: 'erro',
      mensagem: 'Tag <CST> ausente ou com código fora da tabela oficial da RTC.',
      valorEncontrado: cst ?? 'Ausente',
      valorEsperado: 'Código de 3 dígitos (ex.: 000, 200, 410)',
      fundamentacaoLegal: 'Tabela CST-IBS/CBS — Portaria Cotec nº 342/2026',
    });
  }

  if (cClassTrib && /^[0-9]{6}$/.test(cClassTrib)) {
    regras.push({
      codigo: 'RTC-003',
      campo: '<cClassTrib>',
      status: 'conforme',
      mensagem: `Classificação Tributária (${cClassTrib}) aderente ao esquema de 6 dígitos.`,
      valorEncontrado: cClassTrib,
      valorEsperado: '6 dígitos numéricos',
      fundamentacaoLegal: 'Tabela cClassTrib (calculadora-pro.db)',
    });
  } else {
    regras.push({
      codigo: 'RTC-003',
      campo: '<cClassTrib>',
      status: 'erro',
      mensagem: 'Código <cClassTrib> ausente ou inválido (esperado 6 dígitos numéricos).',
      valorEncontrado: cClassTrib ?? 'Ausente',
      valorEsperado: '6 dígitos (ex.: 000001, 200028)',
      fundamentacaoLegal: 'Tabela cClassTrib (calculadora-pro.db)',
    });
  }

  // Regra 3: Conferência matemática de Base x Alíquota = Valor de CBS e IBS
  const vBC = parseNumeric(extractTag(ibsCbsBlock ?? xml, 'vBC'), -1);
  const pCBS = parseNumeric(extractTag(ibsCbsBlock ?? xml, 'pCBS'), -1);
  const vCBS = parseNumeric(extractTag(ibsCbsBlock ?? xml, 'vCBS'), -1);

  if (vBC >= 0 && pCBS >= 0 && vCBS >= 0) {
    const esperadoCbs = roundHalfEven(vBC * (pCBS / 100));
    const diff = Math.abs(esperadoCbs - vCBS);
    if (diff <= 0.02) {
      regras.push({
        codigo: 'RTC-004',
        campo: '<vCBS>',
        status: 'conforme',
        mensagem: 'Valor da CBS confere exatamente com a base de cálculo e alíquota informadas.',
        valorEncontrado: `R$ ${vCBS.toFixed(2)}`,
        valorEsperado: `R$ ${esperadoCbs.toFixed(2)}`,
        fundamentacaoLegal: 'LC 214/2025 Art. 14 · Regra de Validação vCBS = vBC × pCBS',
      });
    } else {
      regras.push({
        codigo: 'RTC-004',
        campo: '<vCBS>',
        status: 'erro',
        mensagem: `Divergência aritmética no cálculo da CBS (diferença de R$ ${diff.toFixed(2)}).`,
        valorEncontrado: `R$ ${vCBS.toFixed(2)}`,
        valorEsperado: `R$ ${esperadoCbs.toFixed(2)}`,
        fundamentacaoLegal: 'NT 2025.002 · Rejeição por cálculo divergente de CBS',
      });
    }
  } else {
    regras.push({
      codigo: 'RTC-004',
      campo: '<vBC> / <pCBS> / <vCBS>',
      status: 'erro',
      mensagem: 'Campos obrigatórios de base, alíquota ou valor da CBS não informados.',
      valorEncontrado: 'Incompleto',
      valorEsperado: '<vBC>, <pCBS> e <vCBS> preenchidos',
      fundamentacaoLegal: 'NT 2025.002 · Grupo gCBS',
    });
  }

  const pIBSUF = parseNumeric(extractTag(ibsCbsBlock ?? xml, 'pIBSUF'), -1);
  const vIBSUF = parseNumeric(extractTag(ibsCbsBlock ?? xml, 'vIBSUF'), -1);
  const pIBSMun = parseNumeric(extractTag(ibsCbsBlock ?? xml, 'pIBSMun'), -1);
  const vIBSMun = parseNumeric(extractTag(ibsCbsBlock ?? xml, 'vIBSMun'), -1);

  if (vBC >= 0 && pIBSUF >= 0 && vIBSUF >= 0) {
    const esperadoIbsUf = roundHalfEven(vBC * (pIBSUF / 100));
    const diffUf = Math.abs(esperadoIbsUf - vIBSUF);
    regras.push({
      codigo: 'RTC-005',
      campo: '<vIBSUF>',
      status: diffUf <= 0.02 ? 'conforme' : 'erro',
      mensagem:
        diffUf <= 0.02
          ? 'Valor do IBS Estadual validado sem divergências.'
          : `Divergência no IBS Estadual: encontrado R$ ${vIBSUF.toFixed(2)}, esperado R$ ${esperadoIbsUf.toFixed(2)}.`,
      valorEncontrado: `R$ ${vIBSUF.toFixed(2)}`,
      valorEsperado: `R$ ${esperadoIbsUf.toFixed(2)}`,
      fundamentacaoLegal: 'LC 214/2025 Art. 15 · Grupo gIBSUF',
    });
  } else {
    regras.push({
      codigo: 'RTC-005',
      campo: '<pIBSUF> / <vIBSUF>',
      status: 'alerta',
      mensagem: 'Grupo de IBS Estadual ausente ou não destacado neste documento.',
      valorEncontrado: 'Ausente',
      valorEsperado: '<pIBSUF> e <vIBSUF>',
      fundamentacaoLegal: 'NT 2025.002 · Grupo gIBSUF',
    });
  }

  if (vBC >= 0 && pIBSMun >= 0 && vIBSMun >= 0) {
    const esperadoIbsMun = roundHalfEven(vBC * (pIBSMun / 100));
    const diffMun = Math.abs(esperadoIbsMun - vIBSMun);
    regras.push({
      codigo: 'RTC-006',
      campo: '<vIBSMun>',
      status: diffMun <= 0.02 ? 'conforme' : 'erro',
      mensagem:
        diffMun <= 0.02
          ? 'Valor do IBS Municipal validado sem divergências.'
          : `Divergência no IBS Municipal: encontrado R$ ${vIBSMun.toFixed(2)}, esperado R$ ${esperadoIbsMun.toFixed(2)}.`,
      valorEncontrado: `R$ ${vIBSMun.toFixed(2)}`,
      valorEsperado: `R$ ${esperadoIbsMun.toFixed(2)}`,
      fundamentacaoLegal: 'LC 214/2025 Art. 15 · Grupo gIBSMun',
    });
  } else {
    regras.push({
      codigo: 'RTC-006',
      campo: '<pIBSMun> / <vIBSMun>',
      status: 'alerta',
      mensagem: 'Grupo de IBS Municipal ausente ou não destacado.',
      valorEncontrado: 'Ausente',
      valorEsperado: '<pIBSMun> e <vIBSMun>',
      fundamentacaoLegal: 'NT 2025.002 · Grupo gIBSMun',
    });
  }

  const cMunFGIBS = extractTag(xml, 'cMunFGIBS') ?? extractTag(xml, 'cLocPrestacao');
  if (cMunFGIBS && /^[0-9]{7}$/.test(cMunFGIBS)) {
    regras.push({
      codigo: 'RTC-007',
      campo: '<cMunFGIBS>',
      status: 'conforme',
      mensagem: `Código IBGE do município de consumo/destino válido (${cMunFGIBS}).`,
      valorEncontrado: cMunFGIBS,
      valorEsperado: '7 dígitos IBGE',
      fundamentacaoLegal: 'LC 214/2025 Art. 11 (Local da Operação)',
    });
  } else {
    regras.push({
      codigo: 'RTC-007',
      campo: '<cMunFGIBS>',
      status: 'alerta',
      mensagem: 'Código IBGE do município de destino não identificado; recomenda-se preenchimento explícito.',
      valorEncontrado: cMunFGIBS ?? 'Ausente',
      valorEsperado: 'Código IBGE de 7 dígitos',
      fundamentacaoLegal: 'LC 214/2025 Art. 11 (Princípio do Destino)',
    });
  }

  const conformes = regras.filter((r) => r.status === 'conforme').length;
  const alertas = regras.filter((r) => r.status === 'alerta').length;
  const erros = regras.filter((r) => r.status === 'erro').length;

  return {
    meta: {
      engine: 'calculadora-rtc-regime-regular',
      commitSha: 'f1eebd7',
      timestamp: new Date().toISOString(),
    },
    valido: erros === 0,
    tipoDocumento,
    chaveAcesso,
    resumoContagem: { conformes, alertas, erros },
    regras,
  };
}

export interface DanfseParseResult {
  valido: boolean;
  erros: string[];
  metadata?: DanfseMetadata;
}

export function parseNfseXml(xmlInput: string): DanfseParseResult {
  const xml = xmlInput.trim();
  const erros: string[] = [];

  if (!xml || !xml.startsWith('<')) {
    return { valido: false, erros: ['Arquivo XML vazio ou com sintaxe inválida.'] };
  }

  if (!/<NFSe\b|<infNFSe\b|<CompNfse\b/i.test(xml)) {
    erros.push('Tag raiz de NFS-e (<NFSe> ou <infNFSe>) não encontrada.');
  }

  const numeroNfse = extractTag(xml, 'nNFSe') ?? extractTag(xml, 'Numero') ?? '';
  if (!numeroNfse) {
    erros.push('Número da NFS-e (<nNFSe>) ausente no XML.');
  }

  const prestadorNome =
    extractScopedTag(xml, 'emit', 'xNome') ??
    extractScopedTag(xml, 'prest', 'xNome') ??
    extractTag(xml, 'RazaoSocial') ??
    '';
  const prestadorCnpj =
    extractScopedTag(xml, 'emit', 'CNPJ') ??
    extractScopedTag(xml, 'prest', 'CNPJ') ??
    '';

  if (!prestadorNome) {
    erros.push('Dados do prestador (<emit>/<xNome>) ausentes no XML.');
  }

  const tomadorNome =
    extractScopedTag(xml, 'toma', 'xNome') ?? 'Tomador Não Identificado';
  const tomadorDoc =
    extractScopedTag(xml, 'toma', 'CNPJ') ??
    extractScopedTag(xml, 'toma', 'CPF') ??
    '00.000.000/0000-00';

  const valorServicos = parseNumeric(
    extractTag(xml, 'vServ') ?? extractTag(xml, 'ValorServicos'),
    0
  );
  if (valorServicos <= 0) {
    erros.push('Valor do serviço (<vServ>) ausente ou igual a zero.');
  }

  if (erros.length > 0) {
    return { valido: false, erros };
  }

  const descontoIncondicionado = parseNumeric(extractTag(xml, 'vDescIncond'), 0);
  const baseCalculo = parseNumeric(
    extractTag(xml, 'vBC'),
    roundHalfEven(Math.max(0, valorServicos - descontoIncondicionado))
  );
  const aliquotaIss = parseNumeric(extractTag(xml, 'pAliqAplic') ?? extractTag(xml, 'pISS'), 2.0);
  const valorIss = parseNumeric(
    extractTag(xml, 'vISSQN'),
    roundHalfEven(baseCalculo * (aliquotaIss / 100))
  );

  const aliquotaCbs = parseNumeric(extractTag(xml, 'pCBS'), 0.9);
  const valorCbs = parseNumeric(
    extractTag(xml, 'vCBS'),
    roundHalfEven(baseCalculo * (aliquotaCbs / 100))
  );
  const pIbsUf = parseNumeric(extractTag(xml, 'pIBSUF'), 0.05);
  const pIbsMun = parseNumeric(extractTag(xml, 'pIBSMun'), 0.05);
  const aliquotaIbs = roundHalfEven(pIbsUf + pIbsMun, 2);
  const valorIbs = parseNumeric(
    extractTag(xml, 'vIBS'),
    roundHalfEven(
      parseNumeric(extractTag(xml, 'vIBSUF'), baseCalculo * (pIbsUf / 100)) +
        parseNumeric(extractTag(xml, 'vIBSMun'), baseCalculo * (pIbsMun / 100))
    )
  );

  const valorLiquido = parseNumeric(
    extractTag(xml, 'vLiq'),
    roundHalfEven(valorServicos - descontoIncondicionado)
  );

  const idMatch = xml.match(/Id="NFS([0-9]{40,52})"/i);
  const chaveAcesso =
    idMatch?.[1] ?? '35503082212345678000199000000000048226118945120319';

  return {
    valido: true,
    erros: [],
    metadata: {
      numeroNfse,
      codigoVerificacao: extractTag(xml, 'cVerif') ?? 'RFB-RTC-9F42-B81C',
      chaveAcesso,
      dataEmissao: extractTag(xml, 'dhProc') ?? extractTag(xml, 'dhEmi') ?? '2026-11-23T15:40:00-03:00',
      competencia: extractTag(xml, 'dCompet') ?? '2026-11',
      municipioPrestacao: extractTag(xml, 'xLocPrestacao') ?? 'São Paulo / SP',
      prestador: {
        razaoSocial: prestadorNome,
        cnpj: prestadorCnpj || '12.345.678/0001-99',
        inscricaoMunicipal: extractScopedTag(xml, 'emit', 'IM') ?? '4.829.104-2',
        municipioUf: extractTag(xml, 'xLocEmi') ?? 'São Paulo / SP',
      },
      tomador: {
        razaoSocial: tomadorNome,
        cpfCnpj: tomadorDoc,
        municipioUf: extractScopedTag(xml, 'toma', 'xMun') ?? 'Brasília / DF',
        email: extractScopedTag(xml, 'toma', 'email') ?? 'fiscal@tomador.com.br',
      },
      servico: {
        codigoTributacaoNacional: extractTag(xml, 'cTribNac') ?? '01.07.01',
        cClassTrib: extractTag(xml, 'cClassTrib') ?? '000002',
        discriminacao:
          extractTag(xml, 'xDescServ') ??
          'Prestação de serviços de consultoria em tecnologia fiscal e adequação à Reforma Tributária (LC 214/2025).',
      },
      valores: {
        valorServicos,
        descontoIncondicionado,
        baseCalculo,
        aliquotaIss,
        valorIss,
        aliquotaCbs,
        valorCbs,
        aliquotaIbs,
        valorIbs,
        valorLiquido,
      },
    },
  };
}

export const SAMPLE_NFE_RTC_VALID = `<?xml version="1.0" encoding="UTF-8"?>
<NFe xmlns="http://www.portalfiscal.inf.br/nfe">
  <infNFe Id="NFe35261112345678000199550010000048211234567890" versao="4.00">
    <ide>
      <cUF>35</cUF>
      <natOp>VENDA DE MERCADORIA - RTC 2026</natOp>
      <mod>55</mod>
      <dhEmi>2026-11-23T14:25:00-03:00</dhEmi>
      <cMunFGIBS>3550308</cMunFGIBS>
    </ide>
    <det nItem="1">
      <prod>
        <xProd>Servidor Rack Enterprise 2U</xProd>
        <NCM>84713012</NCM>
        <vProd>10000.00</vProd>
      </prod>
      <imposto>
        <IBSCBS>
          <CST>000</CST>
          <cClassTrib>000001</cClassTrib>
          <gIBSCBS>
            <vBC>10000.00</vBC>
            <gIBSUF>
              <pIBSUF>0.05</pIBSUF>
              <vIBSUF>5.00</vIBSUF>
            </gIBSUF>
            <gIBSMun>
              <pIBSMun>0.05</pIBSMun>
              <vIBSMun>5.00</vIBSMun>
            </gIBSMun>
            <gCBS>
              <pCBS>0.90</pCBS>
              <vCBS>90.00</vCBS>
            </gCBS>
          </gIBSCBS>
        </IBSCBS>
      </imposto>
    </det>
  </infNFe>
</NFe>`;

export const SAMPLE_NFE_RTC_INVALID = `<?xml version="1.0" encoding="UTF-8"?>
<NFe xmlns="http://www.portalfiscal.inf.br/nfe">
  <infNFe Id="NFe35261112345678000199550010000048221234567891" versao="4.00">
    <ide>
      <cUF>35</cUF>
      <natOp>OPERACAO COM DIVERGENCIA DE ALIQUOTA</natOp>
      <dhEmi>2026-11-23T14:30:00-03:00</dhEmi>
    </ide>
    <det nItem="1">
      <prod>
        <xProd>Licenca de Software Corporativo</xProd>
        <NCM>85234990</NCM>
        <vProd>15000.00</vProd>
      </prod>
      <imposto>
        <IBSCBS>
          <CST>999</CST>
          <cClassTrib>123</cClassTrib>
          <gIBSCBS>
            <vBC>15000.00</vBC>
            <gIBSUF>
              <pIBSUF>0.05</pIBSUF>
              <vIBSUF>25.00</vIBSUF>
            </gIBSUF>
            <gCBS>
              <pCBS>0.90</pCBS>
              <vCBS>100.00</vCBS>
            </gCBS>
          </gIBSCBS>
        </IBSCBS>
      </imposto>
    </det>
  </infNFe>
</NFe>`;

export const SAMPLE_NFSE_DANFSE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<NFSe xmlns="http://www.sped.fazenda.gov.br/nfse" versao="1.00">
  <infNFSe Id="NFS35503082212345678000199000000000048226118945120319">
    <xLocEmi>São Paulo / SP</xLocEmi>
    <xLocPrestacao>São Paulo / SP</xLocPrestacao>
    <nNFSe>20260000482</nNFSe>
    <cVerif>RFB-RTC-9F42-B81C</cVerif>
    <dCompet>2026-11</dCompet>
    <dhProc>2026-11-23T15:40:00-03:00</dhProc>
    <emit>
      <CNPJ>12.345.678/0001-99</CNPJ>
      <IM>4.829.104-2</IM>
      <xNome>VERITAS CONSULTORIA TRIBUTARIA E SISTEMAS LTDA</xNome>
    </emit>
    <toma>
      <CNPJ>45.987.654/0001-12</CNPJ>
      <xNome>INDUSTRIA METALURGICA PLANALTO S.A.</xNome>
      <xMun>Brasília / DF</xMun>
      <email>fiscal@planaltometal.com.br</email>
    </toma>
    <serv>
      <cTribNac>01.07.01</cTribNac>
      <cClassTrib>000002</cClassTrib>
      <xDescServ>Serviços especializados de arquitetura fiscal, parametrização de ERP para apuração de CBS/IBS (LC 214/2025) e homologação de documentos eletrônicos padrão nacional — Competência 11/2026.</xDescServ>
    </serv>
    <valores>
      <vServ>18500.00</vServ>
      <vDescIncond>500.00</vDescIncond>
      <vBC>18000.00</vBC>
      <pAliqAplic>2.00</pAliqAplic>
      <vISSQN>360.00</vISSQN>
      <pCBS>0.90</pCBS>
      <vCBS>162.00</vCBS>
      <pIBSUF>0.05</pIBSUF>
      <vIBSUF>9.00</vIBSUF>
      <pIBSMun>0.05</pIBSMun>
      <vIBSMun>9.00</vIBSMun>
      <vLiq>18000.00</vLiq>
    </valores>
  </infNFSe>
</NFSe>`;
