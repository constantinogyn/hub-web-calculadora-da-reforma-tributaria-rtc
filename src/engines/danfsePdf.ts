import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { AVISO_PDF_DANFSE, NOME_APP } from './referencias';
import { NAO_INFORMADO, type DanfseMetadata } from './types';

function sanitizeWinAnsi(text: string): string {
  return text
    .replace(/[—–]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/•/g, '-')
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, ' ');
}

function fmtBrl(value: number | null): string {
  if (value === null) return NAO_INFORMADO;
  return `R$ ${value.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function wrapText(text: string, maxChars: number): string[] {
  const words = sanitizeWinAnsi(text).split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if ((current + ' ' + word).trim().length > maxChars) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = (current + ' ' + word).trim();
    }
  }
  if (current) lines.push(current);
  return lines;
}

function fmtPct(value: number | null): string {
  return value === null ? 'n/i' : `${value.toFixed(2)}%`;
}

export async function generateDanfsePdf(original: DanfseMetadata): Promise<Uint8Array> {
  // Uma página só: texto além disso nem aparece, e milhões de caracteres travam o servidor.
  const meta: DanfseMetadata = JSON.parse(JSON.stringify(original), (_k, v) => (typeof v === 'string' ? v.slice(0, 2000) : v));
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Resumo da NFS-e ${meta.numeroNfse} (não oficial)`);
  pdfDoc.setAuthor(NOME_APP);
  pdfDoc.setSubject(AVISO_PDF_DANFSE);

  const page = pdfDoc.addPage([595.28, 841.89]); // A4 portrait
  const { width, height } = page.getSize();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);

  const navy = rgb(0.118, 0.227, 0.541); // #002776
  const slate900 = rgb(0.059, 0.09, 0.165);
  const slate600 = rgb(0.278, 0.333, 0.412);
  const borderGray = rgb(0.82, 0.85, 0.89);
  const bgLight = rgb(0.965, 0.973, 0.988);

  const margin = 36;
  const contentWidth = width - margin * 2;
  let y = height - margin;

  // Header box
  page.drawRectangle({
    x: margin,
    y: y - 74,
    width: contentWidth,
    height: 74,
    borderColor: navy,
    borderWidth: 1.2,
    color: bgLight,
  });

  page.drawText('RESUMO DA NFS-e (DOCUMENTO NÃO OFICIAL)', {
    x: margin + 14,
    y: y - 24,
    size: 13,
    font: fontBold,
    color: navy,
  });

  page.drawText('Leiaute simplificado do simulador · não substitui a DANFSe oficial', {
    x: margin + 14,
    y: y - 40,
    size: 8.5,
    font: fontRegular,
    color: slate600,
  });

  page.drawText(`Chave de Acesso: ${sanitizeWinAnsi(meta.chaveAcesso)}`, {
    x: margin + 14,
    y: y - 58,
    size: 7.5,
    font: fontMono,
    color: slate900,
  });

  // Right header block: NFS-e number & verification code
  page.drawLine({
    start: { x: width - margin - 155, y },
    end: { x: width - margin - 155, y: y - 74 },
    thickness: 1,
    color: borderGray,
  });

  page.drawText('NÚMERO DA NFS-e', {
    x: width - margin - 144,
    y: y - 20,
    size: 7.5,
    font: fontBold,
    color: slate600,
  });
  page.drawText(sanitizeWinAnsi(meta.numeroNfse), {
    x: width - margin - 144,
    y: y - 35,
    size: 12,
    font: fontMono,
    color: slate900,
  });
  page.drawText(`Cód. Verificação: ${sanitizeWinAnsi(meta.codigoVerificacao)}`, {
    x: width - margin - 144,
    y: y - 52,
    size: 7.5,
    font: fontRegular,
    color: slate600,
  });
  page.drawText(`Competência: ${sanitizeWinAnsi(meta.competencia)}`, {
    x: width - margin - 144,
    y: y - 64,
    size: 7.5,
    font: fontRegular,
    color: slate600,
  });

  y -= 90;

  // Helper to draw section header
  const drawSection = (title: string, boxHeight: number) => {
    page.drawRectangle({
      x: margin,
      y: y - 18,
      width: contentWidth,
      height: 18,
      color: navy,
    });
    page.drawText(sanitizeWinAnsi(title), {
      x: margin + 10,
      y: y - 12.5,
      size: 8.5,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
    page.drawRectangle({
      x: margin,
      y: y - 18 - boxHeight,
      width: contentWidth,
      height: boxHeight,
      borderColor: borderGray,
      borderWidth: 1,
    });
    const topContentY = y - 32;
    y -= 18 + boxHeight + 12;
    return topContentY;
  };

  // 1. Prestador
  const prestY = drawSection('1. PRESTADOR DE SERVIÇOS', 56);
  page.drawText(`Razão Social: ${sanitizeWinAnsi(meta.prestador.razaoSocial)}`, {
    x: margin + 10,
    y: prestY,
    size: 9.5,
    font: fontBold,
    color: slate900,
  });
  page.drawText(
    `CNPJ: ${sanitizeWinAnsi(meta.prestador.cnpj)}    |    Inscrição Municipal: ${sanitizeWinAnsi(meta.prestador.inscricaoMunicipal)}`,
    {
      x: margin + 10,
      y: prestY - 16,
      size: 8.5,
      font: fontMono,
      color: slate600,
    }
  );
  page.drawText(
    `Município Emissor: ${sanitizeWinAnsi(meta.prestador.municipioUf)}    |    Local da Prestação: ${sanitizeWinAnsi(meta.municipioPrestacao)}`,
    {
      x: margin + 10,
      y: prestY - 32,
      size: 8.5,
      font: fontRegular,
      color: slate600,
    }
  );

  // 2. Tomador
  const tomaY = drawSection('2. TOMADOR DE SERVIÇOS', 52);
  page.drawText(`Razão Social / Nome: ${sanitizeWinAnsi(meta.tomador.razaoSocial)}`, {
    x: margin + 10,
    y: tomaY,
    size: 9.5,
    font: fontBold,
    color: slate900,
  });
  page.drawText(
    `CPF/CNPJ: ${sanitizeWinAnsi(meta.tomador.cpfCnpj)}    |    Município: ${sanitizeWinAnsi(meta.tomador.municipioUf)}`,
    {
      x: margin + 10,
      y: tomaY - 16,
      size: 8.5,
      font: fontMono,
      color: slate600,
    }
  );
  page.drawText(`E-mail: ${sanitizeWinAnsi(meta.tomador.email)}`, {
    x: margin + 10,
    y: tomaY - 31,
    size: 8.5,
    font: fontRegular,
    color: slate600,
  });

  // 3. Discriminação
  const descLines = wrapText(meta.servico.discriminacao, 84);
  const descBoxHeight = Math.max(76, descLines.length * 13 + 38);
  const descY = drawSection('3. DISCRIMINAÇÃO DOS SERVIÇOS E CLASSIFICAÇÃO TRIBUTÁRIA', descBoxHeight);
  page.drawText(
    `Código Tributação Nacional: ${sanitizeWinAnsi(meta.servico.codigoTributacaoNacional)}    |    cClassTrib (RTC): ${sanitizeWinAnsi(meta.servico.cClassTrib)}`,
    {
      x: margin + 10,
      y: descY,
      size: 8.5,
      font: fontMono,
      color: navy,
    }
  );
  descLines.forEach((line, idx) => {
    page.drawText(line, {
      x: margin + 10,
      y: descY - 18 - idx * 13,
      size: 8.8,
      font: fontRegular,
      color: slate900,
    });
  });

  // 4. Valores e Tributos RTC
  const valY = drawSection('4. VALORES DA OPERAÇÃO E APURAÇÃO RTC (ISSQN / CBS / IBS)', 124);
  const rows: Array<[string, string, string, string]> = [
    ['Valor dos Serviços', fmtBrl(meta.valores.valorServicos), 'Desconto Incondicionado', fmtBrl(meta.valores.descontoIncondicionado)],
    ['Base de Cálculo', fmtBrl(meta.valores.baseCalculo), `ISSQN (${fmtPct(meta.valores.aliquotaIss)})`, fmtBrl(meta.valores.valorIss)],
    [`CBS (${fmtPct(meta.valores.aliquotaCbs)})`, fmtBrl(meta.valores.valorCbs), `IBS (${fmtPct(meta.valores.aliquotaIbs)})`, fmtBrl(meta.valores.valorIbs)],
  ];

  rows.forEach(([l1, v1, l2, v2], index) => {
    const rowY = valY - index * 24;
    page.drawText(sanitizeWinAnsi(l1), { x: margin + 10, y: rowY, size: 8.5, font: fontRegular, color: slate600 });
    page.drawText(sanitizeWinAnsi(v1), { x: margin + 150, y: rowY, size: 9, font: fontMono, color: slate900 });
    page.drawText(sanitizeWinAnsi(l2), { x: margin + 275, y: rowY, size: 8.5, font: fontRegular, color: slate600 });
    page.drawText(sanitizeWinAnsi(v2), { x: margin + 415, y: rowY, size: 9, font: fontMono, color: slate900 });
  });

  // Highlighted net total bar
  const totalBarY = valY - 94;
  page.drawRectangle({
    x: margin + 10,
    y: totalBarY - 6,
    width: contentWidth - 20,
    height: 28,
    color: bgLight,
    borderColor: navy,
    borderWidth: 0.8,
  });
  page.drawText('VALOR LÍQUIDO DA NFS-e', {
    x: margin + 20,
    y: totalBarY + 4,
    size: 9.5,
    font: fontBold,
    color: navy,
  });
  page.drawText(sanitizeWinAnsi(fmtBrl(meta.valores.valorLiquido)), {
    x: width - margin - 135,
    y: totalBarY + 3,
    size: 11.5,
    font: fontBold,
    color: slate900,
  });

  // Footer
  page.drawLine({
    start: { x: margin, y: 64 },
    end: { x: width - margin, y: 64 },
    thickness: 0.8,
    color: borderGray,
  });
  page.drawText(
    sanitizeWinAnsi(AVISO_PDF_DANFSE),
    {
      x: margin,
      y: 48,
      size: 7.5,
      font: fontRegular,
      color: slate600,
    }
  );
  const ausentes = meta.camposAusentes.length
    ? `Campos ausentes no XML: ${meta.camposAusentes.join(', ')}`
    : 'Todos os campos exibidos vieram do XML.';
  wrapText(ausentes, 110).slice(0, 2).forEach((linha, i) => {
    page.drawText(linha, { x: margin, y: 24 - i * 9, size: 6.5, font: fontRegular, color: slate600 });
  });
  page.drawText(`Data/Hora Emissão XML: ${sanitizeWinAnsi(meta.dataEmissao)}`, {
    x: margin,
    y: 36,
    size: 7.5,
    font: fontMono,
    color: slate600,
  });

  return pdfDoc.save();
}
