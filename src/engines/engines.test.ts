import test from 'node:test';
import assert from 'node:assert/strict';
import { calcularRegimeRegular, roundHalfEven } from './regimeRegular';
import { calcularSimplesNacional } from './simplesNacional';
import {
  SAMPLE_NFE_RTC_INVALID,
  SAMPLE_NFE_RTC_VALID,
  SAMPLE_NFSE_DANFSE_XML,
  parseNfseXml,
  validarXmlRtc,
} from './xmlTools';
import { generateDanfsePdf } from './danfsePdf';

test('roundHalfEven follows ABNT NBR 5891 banker rounding', () => {
  assert.equal(roundHalfEven(2.345), 2.34);
  assert.equal(roundHalfEven(2.355), 2.36);
  assert.equal(roundHalfEven(10.005), 10.0);
  assert.equal(roundHalfEven(10.015), 10.02);
});

test('Regime Regular 2026 transition rates match official blueprint example (1.00% total)', () => {
  const result = calcularRegimeRegular({
    anoCompetencia: 2026,
    dataFatoGerador: '2026-11-23',
    tipoOperacao: 'venda',
    ufOrigem: 'SP',
    ufDestino: 'SP',
    municipioDestino: 'São Paulo',
    itens: [
      {
        id: '1',
        descricao: 'Servidor Rack 2U',
        ncmNbs: '8471.30.12',
        cst: '000',
        cClassTrib: '000001',
        quantidade: 1,
        valorUnitario: 10000,
        desconto: 0,
      },
    ],
  });

  assert.equal(result.resumo.valorOperacao, 10000);
  assert.equal(result.resumo.cbs.valor, 90);
  assert.equal(result.resumo.ibsEstadual.valor, 5);
  assert.equal(result.resumo.ibsMunicipal.valor, 5);
  assert.equal(result.resumo.impostoSeletivo.valor, 0);
  assert.equal(result.resumo.totalTributos, 100);
  assert.equal(result.resumo.cargaEfetivaPercentual, 1);
});

test('Regime Regular applies 100% reduction for Cesta Básica (200003) and 60% reduction for Saúde (200028) in 2033', () => {
  const result = calcularRegimeRegular({
    anoCompetencia: 2033,
    dataFatoGerador: '2033-05-10',
    tipoOperacao: 'servico',
    ufOrigem: 'SP',
    ufDestino: 'RJ',
    municipioDestino: 'Rio de Janeiro',
    itens: [
      {
        id: '1',
        descricao: 'Arroz Cesta Básica',
        ncmNbs: '1006.30.21',
        cst: '200',
        cClassTrib: '200003',
        quantidade: 10,
        valorUnitario: 100,
        desconto: 0,
      },
      {
        id: '2',
        descricao: 'Consulta Médica',
        ncmNbs: '1.2301.11.00',
        cst: '200',
        cClassTrib: '200028',
        quantidade: 1,
        valorUnitario: 1000,
        desconto: 0,
      },
    ],
  });

  // Item 1 (Cesta Básica) = 0 tax
  assert.equal(result.itens[0].totalTributos, 0);
  // Item 2 (Saúde 60% red in 2033): CBS = 8.8% * 0.4 = 3.52% (35.20), IBS UF = 14.2% * 0.4 = 5.68% (56.80), IBS Mun = 3.5% * 0.4 = 1.40% (14.00)
  assert.equal(result.itens[1].cbs.valor, 35.2);
  assert.equal(result.itens[1].ibsEstadual.valor, 56.8);
  assert.equal(result.itens[1].ibsMunicipal.valor, 14.0);
  assert.equal(result.resumo.totalTributos, 106.0);
});

test('Regime Regular includes Imposto Seletivo in CBS/IBS base from 2027 onwards', () => {
  const result = calcularRegimeRegular({
    anoCompetencia: 2027,
    dataFatoGerador: '2027-03-15',
    tipoOperacao: 'venda',
    ufOrigem: 'SP',
    ufDestino: 'MG',
    municipioDestino: 'Belo Horizonte',
    itens: [
      {
        id: '1',
        descricao: 'Bebida Açucarada',
        ncmNbs: '2202.10.00',
        cst: '000',
        cClassTrib: '000095', // 12% IS
        quantidade: 1,
        valorUnitario: 1000,
        desconto: 0,
      },
    ],
  });

  // IS = 12% of 1000 = 120; CBS/IBS base = 1120; CBS 2027 = 8.8% of 1120 = 98.56
  assert.equal(result.resumo.impostoSeletivo.valor, 120);
  assert.equal(result.resumo.cbs.valor, 98.56);
});

test('Simples Nacional computes exact bracket effective rate and B2B credit transfer delta', () => {
  const result = calcularSimplesNacional({
    anoCompetencia: 2033,
    anexo: 'III',
    rbt12: 600000, // Faixa 3: nominal 13.5%, deducao 17640 -> efetiva = (81000 - 17640)/600000 = 10.56%
    valorOperacao: 10000,
    modalidade: 'por_fora',
    ufDestino: 'SP',
    cClassTrib: '000001',
  });

  assert.equal(result.enquadramento.faixa, 3);
  assert.equal(result.enquadramento.aliquotaEfetivaDas, 0.1056);
  // Hybrid transfers full regular CBS (880) + IBS (1770) = 2650
  assert.equal(result.comparativo.porFora.creditoTransferivelAdquirente, 2650);
  assert.ok(result.comparativo.diferencaCreditoB2B > 0);
  assert.equal(result.selecionado.aproveitaCreditoInsumos, true);
});

test('XML Validator validates compliant RTC NF-e and flags divergent values in invalid XML', () => {
  const validResult = validarXmlRtc(SAMPLE_NFE_RTC_VALID);
  assert.equal(validResult.valido, true);
  assert.equal(validResult.resumoContagem.erros, 0);

  const invalidResult = validarXmlRtc(SAMPLE_NFE_RTC_INVALID);
  assert.equal(invalidResult.valido, false);
  assert.ok(invalidResult.resumoContagem.erros >= 3);
});

test('NFS-e XML parser extracts DANFSe metadata and generates valid PDF binary', async () => {
  const parsed = parseNfseXml(SAMPLE_NFSE_DANFSE_XML);
  assert.equal(parsed.valido, true);
  assert.ok(parsed.metadata);
  assert.equal(parsed.metadata.numeroNfse, '20260000482');
  assert.equal(parsed.metadata.valores.valorServicos, 18500);
  assert.equal(parsed.metadata.valores.valorCbs, 162);

  const pdfBytes = await generateDanfsePdf(parsed.metadata);
  assert.ok(pdfBytes.byteLength > 1000);
  // PDF files begin with %PDF-
  const header = new TextDecoder().decode(pdfBytes.slice(0, 5));
  assert.equal(header, '%PDF-');
});
