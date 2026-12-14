import { buscarClassificacao, FONTE_CATALOGO } from './classificacao';
import { Decimal, arredondarValor } from './decimal';
import { AVISO_NAO_OFICIAL } from './referencias';
import {
  NAO_INFORMADO,
  type DanfseMetadata,
  type XmlValidationResponse,
  type XmlValidationRuleResult,
} from './types';

/**
 * Leitura simples de XML fiscal por expressões regulares. Não valida o
 * XML contra os esquemas (XSD) oficiais: confere apenas presença de
 * campos, códigos de CST/cClassTrib na tabela oficial e a conta
 * valor = base × alíquota ÷ 100.
 */

const MOTOR_XML = 'Validador simplificado do app (não usa os XSD nem as regras de rejeição oficiais)';
const FONTE_TABELA = `Tabela de cClassTrib/CST da base oficial (${FONTE_CATALOGO.repositorio}, tag ${FONTE_CATALOGO.tag})`;

function tagRegex(tagName: string, flags = 'i'): RegExp {
  return new RegExp(
    `<(?:[a-zA-Z0-9_]+:)?${tagName}\\b[^>]*>([\\s\\S]*?)<\\/(?:[a-zA-Z0-9_]+:)?${tagName}>`,
    flags
  );
}

function extractTag(xml: string, tagName: string): string | undefined {
  const match = xml.match(tagRegex(tagName));
  return match ? match[1].trim() : undefined;
}

function extractAllTags(xml: string, tagName: string): string[] {
  return [...xml.matchAll(tagRegex(tagName, 'gi'))].map((m) => m[1].trim());
}

function extractScopedTag(xml: string, scopeTag: string, tagName: string): string | undefined {
  const scopeContent = extractTag(xml, scopeTag);
  if (!scopeContent) return undefined;
  return extractTag(scopeContent, tagName);
}

/** Número decimal exato a partir do texto do XML (aceita vírgula). */
function parseDecimal(raw: string | undefined): Decimal | null {
  if (raw === undefined) return null;
  const cleaned = raw.replace(/\s/g, '').replace(',', '.');
  try {
    return Decimal.of(cleaned);
  } catch {
    return null;
  }
}

function parseNumber(raw: string | undefined): number | null {
  const d = parseDecimal(raw);
  return d === null ? null : d.toNumber();
}

function brl(valor: Decimal): string {
  return `R$ ${valor.toFixed(2)}`;
}

function conferirValor(
  codigo: string,
  campo: string,
  nome: string,
  vBC: Decimal | null,
  aliquota: Decimal | null,
  valor: Decimal | null,
  fundamentacaoLegal: string,
  ausente: 'erro' | 'alerta'
): XmlValidationRuleResult {
  if (vBC === null || aliquota === null || valor === null) {
    return {
      codigo,
      campo,
      status: ausente,
      mensagem: `Base, alíquota ou valor de ${nome} não encontrados no XML.`,
      valorEncontrado: 'Incompleto',
      valorEsperado: `${campo} preenchidos`,
      fundamentacaoLegal,
    };
  }
  const esperado = arredondarValor(vBC.times(aliquota).movePointLeft(2));
  const diferenca = valor.minus(esperado);
  const absDiferenca = diferenca.isNegative() ? Decimal.ZERO.minus(diferenca) : diferenca;
  if (absDiferenca.isZero()) {
    return {
      codigo,
      campo,
      status: 'conforme',
      mensagem: `${nome}: valor confere com base × alíquota (arredondamento HALF_EVEN).`,
      valorEncontrado: brl(valor),
      valorEsperado: brl(esperado),
      fundamentacaoLegal,
    };
  }
  return {
    codigo,
    campo,
    status: absDiferenca.compare('0.01') <= 0 ? 'alerta' : 'erro',
    mensagem:
      absDiferenca.compare('0.01') <= 0
        ? `${nome}: diferença de R$ 0,01 — pode ser outra regra de arredondamento.`
        : `${nome}: divergência de ${brl(absDiferenca)} entre o valor do XML e base × alíquota.`,
    valorEncontrado: brl(valor),
    valorEsperado: brl(esperado),
    fundamentacaoLegal,
  };
}

function resposta(
  regras: XmlValidationRuleResult[],
  tipoDocumento: string,
  chaveAcesso?: string
): XmlValidationResponse {
  const conformes = regras.filter((r) => r.status === 'conforme').length;
  const alertas = regras.filter((r) => r.status === 'alerta').length;
  const erros = regras.filter((r) => r.status === 'erro').length;
  return {
    meta: { motor: MOTOR_XML, aviso: AVISO_NAO_OFICIAL, timestamp: new Date().toISOString() },
    valido: erros === 0,
    tipoDocumento,
    chaveAcesso,
    resumoContagem: { conformes, alertas, erros },
    regras,
  };
}

export function validarXmlRtc(xmlInput: string): XmlValidationResponse {
  const xml = xmlInput.trim();
  const regras: XmlValidationRuleResult[] = [];

  if (!xml || !xml.startsWith('<')) {
    return resposta(
      [
        {
          codigo: 'XML-001',
          campo: 'Estrutura raiz',
          status: 'erro',
          mensagem: 'O conteúdo fornecido não parece ser um documento XML.',
          fundamentacaoLegal: 'Verificação básica do app',
        },
      ],
      'Desconhecido'
    );
  }

  const isNfe = /<NFe\b|<infNFe\b/i.test(xml);
  const isNfse = /<NFSe\b|<infNFSe\b/i.test(xml);
  const tipoDocumento = isNfe
    ? 'NF-e / NFC-e (grupo IBSCBS)'
    : isNfse
      ? 'NFS-e padrão nacional (grupo IBSCBS)'
      : 'Documento XML genérico';

  const idMatch = xml.match(/Id="(NFe|NFS)([0-9]{44,50})"/i);
  const chaveAcesso = idMatch ? idMatch[2] : extractTag(xml, 'chNFe');

  // Regra 1: grupo IBSCBS
  const blocos = extractAllTags(xml, 'IBSCBS');
  regras.push(
    blocos.length > 0
      ? {
          codigo: 'RTC-001',
          campo: '<IBSCBS>',
          status: 'conforme',
          mensagem: 'Grupo <IBSCBS> presente no documento.',
          valorEncontrado: 'Presente',
          fundamentacaoLegal: 'Leiaute RTC dos documentos fiscais eletrônicos',
        }
      : {
          codigo: 'RTC-001',
          campo: '<IBSCBS>',
          status: 'erro',
          mensagem: 'Grupo <IBSCBS> não encontrado no XML.',
          valorEncontrado: 'Ausente',
          valorEsperado: 'Grupo <IBSCBS> com CST, cClassTrib e valores',
          fundamentacaoLegal: 'Leiaute RTC dos documentos fiscais eletrônicos',
        }
  );

  // Regra 2 e 3: CST e cClassTrib (procurados dentro de IBSCBS, para não pegar o CST do ICMS)
  const blocoClassificacao = blocos.find((b) => /<(?:\w+:)?cClassTrib\b/i.test(b)) ?? '';
  const cst = extractTag(blocoClassificacao, 'CST');
  const cClassTrib = extractTag(blocoClassificacao, 'cClassTrib');
  const classificacao = cClassTrib ? buscarClassificacao(cClassTrib) : undefined;

  if (!cClassTrib) {
    regras.push({
      codigo: 'RTC-003',
      campo: '<cClassTrib>',
      status: 'erro',
      mensagem: 'cClassTrib não encontrado no grupo IBSCBS.',
      valorEncontrado: 'Ausente',
      valorEsperado: 'Código de 6 dígitos da tabela oficial',
      fundamentacaoLegal: FONTE_TABELA,
    });
  } else if (!classificacao) {
    regras.push({
      codigo: 'RTC-003',
      campo: '<cClassTrib>',
      status: 'erro',
      mensagem: `cClassTrib ${cClassTrib} não existe na tabela oficial.`,
      valorEncontrado: cClassTrib,
      valorEsperado: 'Código da tabela oficial',
      fundamentacaoLegal: FONTE_TABELA,
    });
  } else {
    regras.push({
      codigo: 'RTC-003',
      campo: '<cClassTrib>',
      status: 'conforme',
      mensagem: `cClassTrib ${cClassTrib} encontrado: ${classificacao.descricao}`,
      valorEncontrado: cClassTrib,
      fundamentacaoLegal: FONTE_TABELA,
    });
  }

  if (!cst) {
    regras.push({
      codigo: 'RTC-002',
      campo: '<CST>',
      status: 'erro',
      mensagem: 'CST de IBS/CBS não encontrado no grupo IBSCBS.',
      valorEncontrado: 'Ausente',
      valorEsperado: classificacao ? classificacao.cst : 'Código de 3 dígitos',
      fundamentacaoLegal: FONTE_TABELA,
    });
  } else if (classificacao && classificacao.cst !== cst) {
    regras.push({
      codigo: 'RTC-002',
      campo: '<CST>',
      status: 'erro',
      mensagem: `CST ${cst} não corresponde ao cClassTrib ${cClassTrib}; pela tabela oficial o CST é ${classificacao.cst} (${classificacao.cstDescricao}).`,
      valorEncontrado: cst,
      valorEsperado: classificacao.cst,
      fundamentacaoLegal: FONTE_TABELA,
    });
  } else if (!classificacao && !/^\d{3}$/.test(cst)) {
    regras.push({
      codigo: 'RTC-002',
      campo: '<CST>',
      status: 'erro',
      mensagem: `CST "${cst}" inválido (esperado código de 3 dígitos).`,
      valorEncontrado: cst,
      fundamentacaoLegal: FONTE_TABELA,
    });
  } else {
    regras.push({
      codigo: 'RTC-002',
      campo: '<CST>',
      status: classificacao ? 'conforme' : 'alerta',
      mensagem: classificacao
        ? `CST ${cst} coerente com o cClassTrib ${cClassTrib}.`
        : `CST ${cst} não pôde ser conferido (cClassTrib ausente ou inválido).`,
      valorEncontrado: cst,
      fundamentacaoLegal: FONTE_TABELA,
    });
  }

  // Regras 4 a 6: conta valor = base × alíquota ÷ 100
  const blocoValores = blocos.find((b) => /<(?:\w+:)?vBC\b/i.test(b)) ?? '';
  const vBC = parseDecimal(extractTag(blocoValores, 'vBC'));
  regras.push(
    conferirValor('RTC-004', '<vBC> / <pCBS> / <vCBS>', 'CBS', vBC,
      parseDecimal(extractTag(blocoValores, 'pCBS')), parseDecimal(extractTag(blocoValores, 'vCBS')),
      'Valor = base × alíquota ÷ 100, arredondado a 2 casas', 'erro')
  );
  regras.push(
    conferirValor('RTC-005', '<pIBSUF> / <vIBSUF>', 'IBS estadual', vBC,
      parseDecimal(extractTag(blocoValores, 'pIBSUF')), parseDecimal(extractTag(blocoValores, 'vIBSUF')),
      'Valor = base × alíquota ÷ 100, arredondado a 2 casas', 'alerta')
  );
  regras.push(
    conferirValor('RTC-006', '<pIBSMun> / <vIBSMun>', 'IBS municipal', vBC,
      parseDecimal(extractTag(blocoValores, 'pIBSMun')), parseDecimal(extractTag(blocoValores, 'vIBSMun')),
      'Valor = base × alíquota ÷ 100, arredondado a 2 casas', 'alerta')
  );

  const cMun =
    extractTag(xml, 'cMunFGIBS') ?? extractTag(xml, 'cLocalidadeIncid') ?? extractTag(xml, 'cLocPrestacao');
  regras.push(
    cMun && /^[0-9]{7}$/.test(cMun)
      ? {
          codigo: 'RTC-007',
          campo: '<cMunFGIBS>',
          status: 'conforme',
          mensagem: `Código IBGE do município informado (${cMun}).`,
          valorEncontrado: cMun,
          fundamentacaoLegal: 'Código IBGE de 7 dígitos',
        }
      : {
          codigo: 'RTC-007',
          campo: '<cMunFGIBS>',
          status: 'alerta',
          mensagem: 'Código IBGE do município de incidência não encontrado.',
          valorEncontrado: cMun ?? 'Ausente',
          valorEsperado: 'Código IBGE de 7 dígitos',
          fundamentacaoLegal: 'Código IBGE de 7 dígitos',
        }
  );

  return resposta(regras, tipoDocumento, chaveAcesso);
}

export interface DanfseParseResult {
  valido: boolean;
  erros: string[];
  metadata?: DanfseMetadata;
}

/**
 * Lê os dados de uma NFS-e para montar o documento auxiliar. Campos que
 * não existem no XML ficam como "Não informado" (texto) ou null (valores):
 * o app não inventa dados.
 */
export function parseNfseXml(xmlInput: string): DanfseParseResult {
  const xml = xmlInput.trim();
  const erros: string[] = [];

  if (!xml || !xml.startsWith('<')) {
    return { valido: false, erros: ['Arquivo XML vazio ou com sintaxe inválida.'] };
  }
  if (!/<NFSe\b|<infNFSe\b|<CompNfse\b/i.test(xml)) {
    erros.push('Tag raiz de NFS-e (<NFSe> ou <infNFSe>) não encontrada.');
  }

  const numeroNfse = extractTag(xml, 'nNFSe') ?? extractTag(xml, 'Numero');
  if (!numeroNfse) erros.push('Número da NFS-e (<nNFSe>) ausente no XML.');

  const prestadorNome =
    extractScopedTag(xml, 'emit', 'xNome') ?? extractScopedTag(xml, 'prest', 'xNome') ?? extractTag(xml, 'RazaoSocial');
  if (!prestadorNome) erros.push('Nome do prestador (<emit>/<xNome>) ausente no XML.');

  const valorServicos = parseNumber(extractTag(xml, 'vServ') ?? extractTag(xml, 'ValorServicos'));
  if (valorServicos === null || valorServicos <= 0) {
    erros.push('Valor do serviço (<vServ>) ausente ou igual a zero.');
  }

  if (erros.length > 0) return { valido: false, erros };

  const camposAusentes: string[] = [];
  const texto = (valor: string | undefined, campo: string): string => {
    if (valor && valor.trim()) return valor.trim();
    camposAusentes.push(campo);
    return NAO_INFORMADO;
  };
  const numero = (valor: string | undefined, campo: string): number | null => {
    const n = parseNumber(valor);
    if (n === null) camposAusentes.push(campo);
    return n;
  };

  const ibscbs = extractAllTags(xml, 'IBSCBS').find((b) => /<(?:\w+:)?vCBS\b/i.test(b)) ?? xml;
  const pIbsUf = parseDecimal(extractTag(ibscbs, 'pIBSUF'));
  const pIbsMun = parseDecimal(extractTag(ibscbs, 'pIBSMun'));
  const vIbsUf = parseDecimal(extractTag(ibscbs, 'vIBSUF'));
  const vIbsMun = parseDecimal(extractTag(ibscbs, 'vIBSMun'));
  const vIbsTotal =
    parseDecimal(extractTag(ibscbs, 'vIBSTot')) ??
    parseDecimal(extractTag(ibscbs, 'vIBS')) ??
    (vIbsUf !== null && vIbsMun !== null ? vIbsUf.plus(vIbsMun) : null);
  if (pIbsUf === null || pIbsMun === null) camposAusentes.push('Alíquota de IBS (pIBSUF/pIBSMun)');
  if (vIbsTotal === null) camposAusentes.push('Valor do IBS');

  const idMatch = xml.match(/Id="NFS([0-9]{40,52})"/i);
  const tomadorMun = extractScopedTag(xml, 'toma', 'xMun') ?? extractScopedTag(xml, 'toma', 'cMun');

  return {
    valido: true,
    erros: [],
    metadata: {
      numeroNfse: numeroNfse ?? NAO_INFORMADO,
      codigoVerificacao: texto(extractTag(xml, 'cVerif'), 'Código de verificação'),
      chaveAcesso: texto(idMatch?.[1], 'Chave de acesso'),
      dataEmissao: texto(extractTag(xml, 'dhProc') ?? extractTag(xml, 'dhEmi'), 'Data de emissão'),
      competencia: texto(extractTag(xml, 'dCompet'), 'Competência'),
      municipioPrestacao: texto(extractTag(xml, 'xLocPrestacao') ?? extractTag(xml, 'cLocPrestacao'), 'Município de prestação'),
      prestador: {
        razaoSocial: prestadorNome ?? NAO_INFORMADO,
        cnpj: texto(extractScopedTag(xml, 'emit', 'CNPJ') ?? extractScopedTag(xml, 'prest', 'CNPJ') ?? extractScopedTag(xml, 'emit', 'CPF'), 'CNPJ do prestador'),
        inscricaoMunicipal: texto(extractScopedTag(xml, 'emit', 'IM') ?? extractScopedTag(xml, 'prest', 'IM'), 'Inscrição municipal do prestador'),
        municipioUf: texto(extractTag(xml, 'xLocEmi'), 'Município do prestador'),
      },
      tomador: {
        razaoSocial: texto(extractScopedTag(xml, 'toma', 'xNome'), 'Nome do tomador'),
        cpfCnpj: texto(extractScopedTag(xml, 'toma', 'CNPJ') ?? extractScopedTag(xml, 'toma', 'CPF'), 'CPF/CNPJ do tomador'),
        municipioUf: texto(tomadorMun, 'Município do tomador'),
        email: texto(extractScopedTag(xml, 'toma', 'email'), 'E-mail do tomador'),
      },
      servico: {
        codigoTributacaoNacional: texto(extractTag(xml, 'cTribNac'), 'Código de tributação nacional'),
        cClassTrib: texto(extractTag(xml, 'cClassTrib'), 'cClassTrib'),
        discriminacao: texto(extractTag(xml, 'xDescServ'), 'Discriminação do serviço'),
      },
      valores: {
        valorServicos,
        descontoIncondicionado: parseNumber(extractTag(xml, 'vDescIncond')),
        baseCalculo: numero(extractScopedTag(xml, 'valores', 'vBC'), 'Base de cálculo do ISS'),
        aliquotaIss: numero(extractTag(xml, 'pAliqAplic') ?? extractTag(xml, 'pISS'), 'Alíquota do ISS'),
        valorIss: numero(extractTag(xml, 'vISSQN'), 'Valor do ISS'),
        aliquotaCbs: numero(extractTag(ibscbs, 'pCBS'), 'Alíquota da CBS'),
        valorCbs: numero(extractTag(ibscbs, 'vCBS'), 'Valor da CBS'),
        aliquotaIbs: pIbsUf !== null && pIbsMun !== null ? pIbsUf.plus(pIbsMun).toNumber() : null,
        valorIbs: vIbsTotal === null ? null : vIbsTotal.toNumber(),
        valorLiquido: numero(extractTag(xml, 'vLiq'), 'Valor líquido'),
      },
      camposAusentes,
    },
  };
}

/** Exemplos FICTÍCIOS (empresas e números inventados), com as alíquotas de 2026 da base oficial. */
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
              <pIBSUF>0.10</pIBSUF>
              <vIBSUF>10.00</vIBSUF>
            </gIBSUF>
            <gIBSMun>
              <pIBSMun>0.00</pIBSMun>
              <vIBSMun>0.00</vIBSMun>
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
              <pIBSUF>0.10</pIBSUF>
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
<NFSe xmlns="http://www.sped.fazenda.gov.br/nfse" versao="1.01">
  <infNFSe Id="NFS35503082212345678000199000000000048226118945120319">
    <xLocEmi>São Paulo / SP</xLocEmi>
    <xLocPrestacao>São Paulo / SP</xLocPrestacao>
    <nNFSe>20260000482</nNFSe>
    <cVerif>EXEMPLO01</cVerif>
    <dCompet>2026-11-23</dCompet>
    <dhProc>2026-11-23T15:40:00-03:00</dhProc>
    <emit>
      <CNPJ>12.345.678/0001-99</CNPJ>
      <IM>4.829.104-2</IM>
      <xNome>EMPRESA EXEMPLO DE CONSULTORIA LTDA</xNome>
    </emit>
    <toma>
      <CNPJ>45.987.654/0001-12</CNPJ>
      <xNome>TOMADOR EXEMPLO S.A.</xNome>
      <xMun>Brasília / DF</xMun>
      <email>contato@exemplo.com.br</email>
    </toma>
    <serv>
      <cTribNac>010701</cTribNac>
      <xDescServ>Serviços de consultoria (exemplo fictício para demonstração do app).</xDescServ>
    </serv>
    <valores>
      <vServ>18500.00</vServ>
      <vDescIncond>500.00</vDescIncond>
      <vBC>18000.00</vBC>
      <pAliqAplic>2.00</pAliqAplic>
      <vISSQN>360.00</vISSQN>
      <vLiq>18000.00</vLiq>
    </valores>
    <IBSCBS>
      <cLocalidadeIncid>3550308</cLocalidadeIncid>
      <CST>000</CST>
      <cClassTrib>000001</cClassTrib>
      <valores>
        <vBC>18000.00</vBC>
        <uf>
          <pIBSUF>0.10</pIBSUF>
          <vIBSUF>18.00</vIBSUF>
        </uf>
        <mun>
          <pIBSMun>0.00</pIBSMun>
          <vIBSMun>0.00</vIBSMun>
        </mun>
        <fed>
          <pCBS>0.90</pCBS>
          <vCBS>162.00</vCBS>
        </fed>
      </valores>
    </IBSCBS>
  </infNFSe>
</NFSe>`;
