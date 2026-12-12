/**
 * Flash Solar A4 Corporate PDF & Print Generator
 * Flash Solar Technology Projects Private Limited (OPC)
 *
 * Generates real vector A4 PDFs via jsPDF + jspdf-autotable:
 *  1. Flash Solar Corporate Invoice PDF (modeled directly on the Flash Solar Work Invoice PDF branding)
 *  2. Flash Solar Corporate Offer Letter PDF (executive multi-page letterhead with salary schedule & acceptance block)
 *
 * Also supports sandbox-safe hidden-iframe printing (desktop & mobile friendly, no window.open).
 */

import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  CompanyLetterheadProfile,
  InvoiceRecord,
  OfferLetterRecord
} from '../types/documents';
import {
  calculateInvoiceTotals,
  calculateOfferSalary,
  DEFAULT_WORKING_SCHEDULE,
  formatDisplayDate,
  formatOfferPdfINR,
  formatPdfINR,
  normalizeLineItems,
  sanitizeOfferField,
  validateOfferLetterForGeneration
} from './documentMath';

// Brand palette directly matching the Flash Solar Work Invoice PDF
const BRAND_TEAL: [number, number, number] = [50, 142, 159];     // #328E9F top & bottom corporate bar
const BRAND_GREEN: [number, number, number] = [102, 178, 66];    // #66B242 angled solar green swoosh
const BRAND_GREEN_DARK: [number, number, number] = [21, 128, 61]; // #15803D deep solar green
const BRAND_NAVY: [number, number, number] = [15, 23, 42];       // #0F172A primary typography
const BRAND_SLATE: [number, number, number] = [71, 85, 105];     // #475569 muted text
const BORDER_GRAY: [number, number, number] = [203, 213, 225];   // #CBD5E1 crisp hairlines
const LIGHT_BG: [number, number, number] = [248, 250, 252];      // #F8FAFC subtle table fills
const SOFT_GREEN_BG: [number, number, number] = [240, 253, 244]; // #F0FDF4 summary highlight

interface LoadedImageAsset {
  dataUrl: string;
  format: 'PNG' | 'JPEG';
  width: number;
  height: number;
}

const imageAssetCache = new Map<string, LoadedImageAsset | null>();

async function loadImageAsset(src?: string): Promise<LoadedImageAsset | null> {
  const cleanSrc = (src || '').trim();
  if (!cleanSrc) return null;
  if (imageAssetCache.has(cleanSrc)) {
    return imageAssetCache.get(cleanSrc) || null;
  }

  try {
    const result = await new Promise<LoadedImageAsset | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const w = img.naturalWidth || img.width || 200;
          const h = img.naturalHeight || img.height || 100;
          const canvas = document.createElement('canvas');
          const maxDim = 600;
          const scale = Math.min(1, maxDim / Math.max(w, h));
          canvas.width = Math.max(1, Math.round(w * scale));
          canvas.height = Math.max(1, Math.round(h * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(null);
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const isPng = cleanSrc.startsWith('data:image/png') || cleanSrc.toLowerCase().endsWith('.png');
          const format: 'PNG' | 'JPEG' = isPng ? 'PNG' : 'JPEG';
          const dataUrl = canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', 0.92);
          resolve({ dataUrl, format, width: canvas.width, height: canvas.height });
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = cleanSrc;
    });
    imageAssetCache.set(cleanSrc, result);
    return result;
  } catch {
    imageAssetCache.set(cleanSrc, null);
    return null;
  }
}

function drawFittedImage(
  doc: jsPDF,
  asset: LoadedImageAsset,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  align: 'left' | 'center' | 'right' = 'center'
) {
  const ratio = Math.min(boxW / asset.width, boxH / asset.height);
  const drawW = asset.width * ratio;
  const drawH = asset.height * ratio;
  const drawX =
    align === 'left'
      ? boxX
      : align === 'right'
      ? boxX + (boxW - drawW)
      : boxX + (boxW - drawW) / 2;
  const drawY = boxY + (boxH - drawH) / 2;
  doc.addImage(asset.dataUrl, asset.format, drawX, drawY, drawW, drawH);
}

/**
 * Draws the iconic Flash Solar letterhead top banner (Teal CIN/GSTIN bar + angled Green corner accent + Logo + Company Name)
 * Returns the Y coordinate where page body content should start.
 */
function drawFlashSolarHeader(
  doc: jsPDF,
  company: CompanyLetterheadProfile,
  logoAsset: LoadedImageAsset | null,
  documentLabel?: string
): number {
  const pageW = doc.internal.pageSize.getWidth(); // 210mm on A4

  // 1. Top Corporate Teal Strip (CIN left, GSTIN right)
  doc.setFillColor(...BRAND_TEAL);
  doc.rect(0, 0, pageW, 11, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text(`CIN : ${company.cin || 'U35105UP2024OPC212070'}`, 12, 7.2);
  doc.text(`GSTIN : ${company.gstin || '09AAGCF1358P1Z3'}`, pageW - 12, 7.2, { align: 'right' });

  // 2. Angled Solar Green Accent Wedge on Upper Right (matching reference PDF)
  doc.setFillColor(...BRAND_GREEN);
  doc.triangle(pageW - 44, 11, pageW, 11, pageW, 27, 'F');
  doc.triangle(pageW - 44, 11, pageW - 22, 27, pageW, 27, 'F');

  // 3. Company Name & Emblem Area
  const contentStartY = 16;
  const nameMaxWidth = logoAsset ? 116 : 155;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(...BRAND_NAVY);
  const nameLines = doc.splitTextToSize(
    (company.company_name || 'FLASH SOLAR TECHNOLOGY PROJECTS PRIVATE LIMITED (OPC)').toUpperCase(),
    nameMaxWidth
  );
  doc.text(nameLines, 12, contentStartY + 5);

  const afterNameY = contentStartY + 5 + (nameLines.length - 1) * 5.2;

  if (documentLabel) {
    doc.setFillColor(...SOFT_GREEN_BG);
    doc.setDrawColor(...BRAND_GREEN_DARK);
    doc.setLineWidth(0.3);
    const badgeW = Math.max(36, doc.getTextWidth(documentLabel) * 0.65 + 10);
    doc.roundedRect(12, afterNameY + 2.5, badgeW, 6.2, 1, 1, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...BRAND_GREEN_DARK);
    doc.text(documentLabel.toUpperCase(), 12 + badgeW / 2, afterNameY + 6.7, { align: 'center' });
  }

  // Logo cleanly positioned in the upper-right inside white space before green wedge
  if (logoAsset) {
    drawFittedImage(doc, logoAsset, pageW - 76, 13.5, 34, 21, 'center');
  }

  const headerBottomY = Math.max(38, afterNameY + (documentLabel ? 12 : 6));
  doc.setDrawColor(...BORDER_GRAY);
  doc.setLineWidth(0.4);
  doc.line(12, headerBottomY, pageW - 12, headerBottomY);

  return headerBottomY + 4;
}

/**
 * Draws the matching Flash Solar Corporate Footer on every page
 * (Address, Email, Phone + Bottom Green & Teal Bar + Page Number)
 */
function drawFlashSolarFooter(
  doc: jsPDF,
  company: CompanyLetterheadProfile,
  pageNumber: number,
  totalPages: number
) {
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight(); // 297mm on A4

  const footerRuleY = pageH - 27;
  doc.setDrawColor(...BRAND_NAVY);
  doc.setLineWidth(0.35);
  doc.line(12, footerRuleY, pageW - 12, footerRuleY);

  // Left: Address
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...BRAND_NAVY);
  doc.text('Registered Address:', 12, footerRuleY + 4.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...BRAND_SLATE);
  const addrLines = doc.splitTextToSize(company.address || '', 110);
  doc.text(addrLines.slice(0, 2), 12, footerRuleY + 8.5);

  // Right: Contact Email & Phone + Page Count
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...BRAND_NAVY);
  if (company.email) {
    doc.text(`Email: ${company.email}`, pageW - 12, footerRuleY + 5, { align: 'right' });
  }
  if (company.phone) {
    doc.text(`Phone: ${company.phone}`, pageW - 12, footerRuleY + 9.2, { align: 'right' });
  }
  doc.setFontSize(7);
  doc.setTextColor(...BRAND_SLATE);
  doc.text(`Page ${pageNumber} of ${totalPages}`, pageW - 12, footerRuleY + 13.5, { align: 'right' });

  // Bottom Green & Teal Corporate Accent Bar (matching reference PDF)
  doc.setFillColor(...BRAND_TEAL);
  doc.rect(0, pageH - 6.5, pageW, 6.5, 'F');
  doc.setFillColor(...BRAND_GREEN);
  doc.rect(0, pageH - 10, 44, 10, 'F');
}

function getLastTableY(doc: jsPDF, fallbackY: number): number {
  const anyDoc = doc as unknown as { lastAutoTable?: { finalY?: number } };
  return typeof anyDoc.lastAutoTable?.finalY === 'number' ? anyDoc.lastAutoTable.finalY : fallbackY;
}

function safeFileName(prefix: string, docNumber: string): string {
  const cleaned = `${prefix}_${docNumber}`
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80);
  return `${cleaned || prefix}.pdf`;
}

// =========================================================================
// 1. INVOICE PDF GENERATOR
// =========================================================================

export async function buildInvoicePdfDoc(invoice: InvoiceRecord): Promise<jsPDF> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 12;

  const [logoAsset, signatureAsset] = await Promise.all([
    loadImageAsset(invoice.company.logo_url || '/logo.png'),
    loadImageAsset(invoice.company.signature_url)
  ]);

  const items = normalizeLineItems(invoice.items);
  const calc = calculateInvoiceTotals({
    items,
    discount_type: invoice.discount_type,
    discount_value: invoice.discount_value,
    gst_applicable: invoice.gst_applicable,
    gst_confirmed_by_admin: invoice.gst_confirmed_by_admin,
    gst_mode: invoice.gst_mode,
    gst_rate: invoice.gst_rate,
    payments: invoice.payments
  });

  let y = drawFlashSolarHeader(doc, invoice.company, logoAsset, invoice.invoice_type);

  // Project Title Banner (prominent centered bar matching reference PDF)
  const projectHeadline = [invoice.project.project_name, invoice.project.project_location]
    .filter(Boolean)
    .join(' — ');
  if (projectHeadline) {
    doc.setFillColor(...LIGHT_BG);
    doc.setDrawColor(...BORDER_GRAY);
    doc.setLineWidth(0.3);
    doc.rect(margin, y, pageW - margin * 2, 11.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...BRAND_NAVY);
    doc.text(projectHeadline.toUpperCase().slice(0, 76), pageW / 2, y + 5.2, { align: 'center' });

    const subMeta = [
      invoice.project.project_capacity ? `Capacity: ${invoice.project.project_capacity}` : '',
      invoice.project.total_modules ? `Modules: ${invoice.project.total_modules}` : '',
      invoice.project.work_description ? invoice.project.work_description : ''
    ]
      .filter(Boolean)
      .join('  |  ');

    if (subMeta) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(...BRAND_SLATE);
      doc.text(subMeta.slice(0, 105), pageW / 2, y + 9.6, { align: 'center' });
    }
    y += 14.5;
  }

  // Two-column Client Billing Info & Invoice Metadata Box
  const halfW = (pageW - margin * 2 - 4) / 2;
  const metaBoxStartY = y;

  // Left: Bill To (Client)
  const clientLines: string[] = [];
  if (invoice.client.company_name) clientLines.push(invoice.client.company_name);
  if (invoice.client.contact_person) clientLines.push(`Attn: ${invoice.client.contact_person}`);
  if (invoice.client.billing_address) {
    clientLines.push(...doc.splitTextToSize(invoice.client.billing_address, halfW - 6));
  }
  const clientMetaParts = [
    invoice.client.state ? `State: ${invoice.client.state}` : '',
    invoice.client.gstin ? `GSTIN: ${invoice.client.gstin}` : ''
  ].filter(Boolean);
  if (clientMetaParts.length) clientLines.push(clientMetaParts.join('  |  '));
  const clientContactParts = [
    invoice.client.phone ? `Ph: ${invoice.client.phone}` : '',
    invoice.client.email ? `Email: ${invoice.client.email}` : ''
  ].filter(Boolean);
  if (clientContactParts.length) clientLines.push(clientContactParts.join('  |  '));

  // Right: Invoice Details
  const invRows: Array<[string, string]> = [
    ['Invoice No.', invoice.invoice_number],
    ['Invoice Date', formatDisplayDate(invoice.invoice_date)],
    ['Due Date', formatDisplayDate(invoice.due_date)],
    ['Place of Supply', invoice.place_of_supply || invoice.client.state || 'Uttar Pradesh'],
    ['Payment Terms', invoice.payment_terms || 'Standard'],
    ['Status', `${invoice.document_status} · ${calc.payment_status}`]
  ];

  const boxHeight = Math.max(30, Math.max(clientLines.length * 4.3 + 9, invRows.length * 4.5 + 8));

  // Left box
  doc.setDrawColor(...BORDER_GRAY);
  doc.setLineWidth(0.3);
  doc.rect(margin, metaBoxStartY, halfW, boxHeight);
  doc.setFillColor(...BRAND_TEAL);
  doc.rect(margin, metaBoxStartY, halfW, 5.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text('BILL TO / CLIENT DETAILS', margin + 3, metaBoxStartY + 3.9);

  let cy = metaBoxStartY + 9.5;
  clientLines.forEach((line, idx) => {
    doc.setFont('helvetica', idx === 0 ? 'bold' : 'normal');
    doc.setFontSize(idx === 0 ? 8.8 : 7.8);
    doc.setTextColor(...(idx === 0 ? BRAND_NAVY : BRAND_SLATE));
    doc.text(line, margin + 3, cy);
    cy += 4.2;
  });

  // Right box
  const rightBoxX = margin + halfW + 4;
  doc.setDrawColor(...BORDER_GRAY);
  doc.rect(rightBoxX, metaBoxStartY, halfW, boxHeight);
  doc.setFillColor(...BRAND_NAVY);
  doc.rect(rightBoxX, metaBoxStartY, halfW, 5.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text('INVOICE DETAILS', rightBoxX + 3, metaBoxStartY + 3.9);

  let ry = metaBoxStartY + 9.5;
  invRows.forEach(([label, val]) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(...BRAND_SLATE);
    doc.text(`${label}:`, rightBoxX + 3, ry);
    doc.setFont('helvetica', label === 'Invoice No.' ? 'bold' : 'normal');
    doc.setTextColor(...BRAND_NAVY);
    doc.text(String(val || '—').slice(0, 34), rightBoxX + halfW - 3, ry, { align: 'right' });
    ry += 4.3;
  });

  y = metaBoxStartY + boxHeight + 4;

  // Work Items Table (clean bordered structure inspired by reference PDF)
  const tableBody = items.map(item => [
    String(item.serial_no),
    item.description || 'Solar EPC Work Item',
    `${item.quantity} ${item.unit}`,
    formatPdfINR(item.rate),
    formatPdfINR(item.amount)
  ]);

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin, bottom: 32 },
    head: [['S.No.', 'Description of Work', 'Qty / Capacity', 'Rate (Rs.)', 'Amount (Rs.)']],
    body: tableBody.length > 0 ? tableBody : [['1', 'No line items entered', '0', 'Rs. 0.00', 'Rs. 0.00']],
    theme: 'grid',
    headStyles: {
      fillColor: BRAND_NAVY,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
      halign: 'left',
      cellPadding: 2.8
    },
    styles: {
      fontSize: 8.2,
      textColor: BRAND_NAVY,
      lineColor: [148, 163, 184],
      lineWidth: 0.25,
      cellPadding: 2.6,
      valign: 'middle'
    },
    alternateRowStyles: {
      fillColor: [250, 252, 254]
    },
    columnStyles: {
      0: { cellWidth: 13, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 32, halign: 'right' },
      3: { cellWidth: 31, halign: 'right' },
      4: { cellWidth: 34, halign: 'right', fontStyle: 'bold' }
    }
  });

  y = getLastTableY(doc, y + 30) + 4;

  // Check if we need a new page for Summary + Notes + Signatures
  if (y > pageH - 96) {
    doc.addPage();
    y = drawFlashSolarHeader(doc, invoice.company, logoAsset, invoice.invoice_type);
  }

  // Left: Amount in Words + Payment / Bank Info + Notes
  // Right: Tax & Totals Summary Box
  const leftSummaryW = 104;
  const rightSummaryX = margin + leftSummaryW + 4;
  const rightSummaryW = pageW - margin - rightSummaryX;

  const summaryRows: Array<{ label: string; value: string; bold?: boolean; highlight?: boolean }> = [
    { label: 'Subtotal', value: formatPdfINR(calc.subtotal) }
  ];
  if (calc.discount_amount > 0) {
    summaryRows.push({
      label:
        invoice.discount_type === 'percent'
          ? `Discount (${invoice.discount_value}%)`
          : 'Discount',
      value: `- ${formatPdfINR(calc.discount_amount)}`
    });
  }
  summaryRows.push({ label: 'Taxable Amount', value: formatPdfINR(calc.taxable_amount), bold: true });

  if (calc.gst_applied) {
    if (invoice.gst_mode === 'intra_state') {
      summaryRows.push({ label: `CGST (${calc.cgst_rate}%)`, value: formatPdfINR(calc.cgst_amount) });
      summaryRows.push({ label: `SGST (${calc.sgst_rate}%)`, value: formatPdfINR(calc.sgst_amount) });
    } else {
      summaryRows.push({ label: `IGST (${calc.igst_rate}%)`, value: formatPdfINR(calc.igst_amount) });
    }
  } else {
    summaryRows.push({ label: 'GST (Not Applied)', value: 'Rs. 0.00' });
  }

  summaryRows.push({
    label: 'GRAND TOTAL',
    value: formatPdfINR(calc.grand_total),
    bold: true,
    highlight: true
  });
  if (calc.amount_paid > 0) {
    summaryRows.push({ label: 'Amount Paid', value: formatPdfINR(calc.amount_paid) });
    summaryRows.push({ label: 'Balance Due', value: formatPdfINR(calc.balance_due), bold: true });
  }

  const summaryHeight = summaryRows.length * 6.2 + 2;

  // Draw Right Summary Box
  let sy = y;
  doc.setDrawColor(...BORDER_GRAY);
  doc.setLineWidth(0.3);
  summaryRows.forEach(row => {
    if (row.highlight) {
      doc.setFillColor(...BRAND_GREEN_DARK);
      doc.rect(rightSummaryX, sy, rightSummaryW, 6.8, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.8);
      doc.setTextColor(255, 255, 255);
      doc.text(row.label, rightSummaryX + 2.5, sy + 4.6);
      doc.text(row.value, rightSummaryX + rightSummaryW - 2.5, sy + 4.6, { align: 'right' });
      sy += 6.8;
    } else {
      doc.setFillColor(255, 255, 255);
      doc.rect(rightSummaryX, sy, rightSummaryW, 6, 'FD');
      doc.setFont('helvetica', row.bold ? 'bold' : 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...BRAND_NAVY);
      doc.text(row.label, rightSummaryX + 2.5, sy + 4.1);
      doc.text(row.value, rightSummaryX + rightSummaryW - 2.5, sy + 4.1, { align: 'right' });
      sy += 6;
    }
  });

  // Draw Left Amount in Words & Bank Details
  let ly = y;
  doc.setFillColor(...SOFT_GREEN_BG);
  doc.setDrawColor(...BRAND_GREEN);
  doc.setLineWidth(0.3);
  const wordLines = doc.splitTextToSize(calc.amount_in_words, leftSummaryW - 6);
  const wordsBoxH = Math.max(12, wordLines.length * 4.2 + 6);
  doc.rect(margin, ly, leftSummaryW, wordsBoxH, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...BRAND_GREEN_DARK);
  doc.text('AMOUNT IN WORDS', margin + 3, ly + 4);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...BRAND_NAVY);
  doc.text(wordLines, margin + 3, ly + 8.3);
  ly += wordsBoxH + 3;

  // Bank / Payment Details if configured
  const hasBankInfo =
    invoice.company.bank_name ||
    invoice.company.bank_account_number ||
    invoice.company.bank_ifsc ||
    invoice.company.upi_id;
  if (hasBankInfo) {
    const bankLines: string[] = [];
    if (invoice.company.bank_account_name) bankLines.push(`A/C Name: ${invoice.company.bank_account_name}`);
    if (invoice.company.bank_name) {
      bankLines.push(
        `Bank: ${invoice.company.bank_name}${invoice.company.bank_branch ? ` (${invoice.company.bank_branch})` : ''}`
      );
    }
    if (invoice.company.bank_account_number) {
      bankLines.push(
        `A/C No.: ${invoice.company.bank_account_number}${invoice.company.bank_ifsc ? `  |  IFSC: ${invoice.company.bank_ifsc}` : ''}`
      );
    }
    if (invoice.company.upi_id) bankLines.push(`UPI ID: ${invoice.company.upi_id}`);

    const bankBoxH = bankLines.length * 4 + 7;
    doc.setFillColor(...LIGHT_BG);
    doc.setDrawColor(...BORDER_GRAY);
    doc.rect(margin, ly, leftSummaryW, bankBoxH, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...BRAND_TEAL);
    doc.text('PAYMENT / BANK DETAILS', margin + 3, ly + 4);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...BRAND_NAVY);
    bankLines.forEach((bLine, i) => {
      doc.text(bLine.slice(0, 62), margin + 3, ly + 8 + i * 4);
    });
    ly += bankBoxH + 3;
  }

  y = Math.max(ly, y + summaryHeight + 3);

  // Notes Box (matching "Note:-" section of reference PDF)
  if (invoice.notes && invoice.notes.trim()) {
    const noteLines = doc.splitTextToSize(invoice.notes.trim(), pageW - margin * 2 - 28);
    const noteBoxH = Math.max(12, noteLines.length * 4.2 + 5);
    if (y + noteBoxH > pageH - 58) {
      doc.addPage();
      y = drawFlashSolarHeader(doc, invoice.company, logoAsset, invoice.invoice_type);
    }
    doc.setDrawColor(...BORDER_GRAY);
    doc.setLineWidth(0.3);
    doc.rect(margin, y, 22, noteBoxH);
    doc.rect(margin + 22, y, pageW - margin * 2 - 22, noteBoxH);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...BRAND_NAVY);
    doc.text('Note:-', margin + 11, y + noteBoxH / 2 + 1.5, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...BRAND_NAVY);
    doc.text(noteLines, margin + 25, y + 5.2);
    y += noteBoxH + 6;
  } else {
    y += 4;
  }

  // Dual Signature Block (Client left, Flash Solar Director right — matching reference PDF)
  if (y > pageH - 58) {
    doc.addPage();
    y = drawFlashSolarHeader(doc, invoice.company, logoAsset, invoice.invoice_type);
  }

  // Left: Client Signatory
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...BRAND_NAVY);
  doc.text((invoice.client.company_name || 'CLIENT ACKNOWLEDGEMENT').toUpperCase().slice(0, 44), margin, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...BRAND_SLATE);
  let sigLeftY = y + 4.5;
  if (invoice.client.email) {
    doc.text(`Email: ${invoice.client.email}`, margin, sigLeftY);
    sigLeftY += 4;
  }
  if (invoice.client.phone) {
    doc.text(`Contact No.: ${invoice.client.phone}`, margin, sigLeftY);
    sigLeftY += 4;
  }
  doc.setDrawColor(...BORDER_GRAY);
  doc.line(margin, y + 23, margin + 56, y + 23);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(...BRAND_NAVY);
  doc.text('Client Authorised Signatory', margin, y + 27);

  // Right: Flash Solar Authorised Signatory
  const sigRightX = pageW - margin;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...BRAND_NAVY);
  doc.text('For FLASH SOLAR TECHNOLOGY PROJECTS (OPC) PVT. LTD.', sigRightX, y, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...BRAND_SLATE);
  doc.text(`${invoice.company.signatory_designation || 'Director'} Sign:-`, sigRightX, y + 4.8, {
    align: 'right'
  });

  if (signatureAsset) {
    drawFittedImage(doc, signatureAsset, sigRightX - 46, y + 6, 46, 15, 'right');
  } else {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(12);
    doc.setTextColor(...BRAND_NAVY);
    doc.text(invoice.company.signatory_name || 'Authorised Signatory', sigRightX, y + 17, {
      align: 'right'
    });
  }

  doc.setDrawColor(...BORDER_GRAY);
  doc.line(sigRightX - 56, y + 23, sigRightX, y + 23);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(...BRAND_NAVY);
  doc.text(
    `${invoice.company.signatory_name || 'Shamsher Ali'} (${invoice.company.signatory_designation || 'Director'})`,
    sigRightX,
    y + 27,
    { align: 'right' }
  );

  // Apply Footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    drawFlashSolarFooter(doc, invoice.company, p, totalPages);
  }

  return doc;
}

export async function downloadInvoicePdf(invoice: InvoiceRecord): Promise<string> {
  const doc = await buildInvoicePdfDoc(invoice);
  const filename = safeFileName('FlashSolar_Invoice', invoice.invoice_number);
  doc.save(filename);
  return filename;
}

export async function generateInvoicePdfBlob(invoice: InvoiceRecord): Promise<Blob> {
  const doc = await buildInvoicePdfDoc(invoice);
  return doc.output('blob');
}

// =========================================================================
// 2. ONE-PAGE CORPORATE OFFER LETTER PDF GENERATOR (STRICTLY 1 A4 PAGE)
// =========================================================================

interface OfferLayoutTier {
  bodyPt: number;
  tablePt: number;
  smallPt: number;
  lineH: number;
  cellPadY: number;
  gapScale: number;
  sigGap: number;
}

const OFFER_LAYOUT_TIERS: OfferLayoutTier[] = [
  { bodyPt: 9.6, tablePt: 9.0, smallPt: 8.2, lineH: 4.55, cellPadY: 2.35, gapScale: 1.0, sigGap: 17 },
  { bodyPt: 9.1, tablePt: 8.6, smallPt: 7.9, lineH: 4.2, cellPadY: 2.0, gapScale: 0.84, sigGap: 15 },
  { bodyPt: 8.6, tablePt: 8.2, smallPt: 7.6, lineH: 3.9, cellPadY: 1.75, gapScale: 0.72, sigGap: 13 },
  { bodyPt: 8.2, tablePt: 7.8, smallPt: 7.3, lineH: 3.65, cellPadY: 1.5, gapScale: 0.62, sigGap: 11 }
];

function formatCompanyNameForProse(rawName?: string): string {
  const clean = sanitizeOfferField(rawName);
  if (!clean) return 'Flash Solar Technology Projects Private Limited (OPC)';
  if (clean.toUpperCase() === 'FLASH SOLAR TECHNOLOGY PROJECTS PRIVATE LIMITED (OPC)') {
    return 'Flash Solar Technology Projects Private Limited (OPC)';
  }
  return clean;
}

export async function buildOfferLetterPdfDoc(offer: OfferLetterRecord): Promise<jsPDF> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth(); // 210mm
  const pageH = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 18;
  const contentW = pageW - marginX * 2; // 174mm

  const [logoAsset, signatureAsset] = await Promise.all([
    loadImageAsset(offer.company.logo_url || '/logo.png'),
    loadImageAsset(offer.company.signature_url)
  ]);

  const salary = calculateOfferSalary({
    monthly_salary: offer.salary.monthly_salary,
    annual_ctc: offer.salary.annual_ctc,
    basic_salary: offer.salary.basic_salary,
    hra: offer.salary.hra,
    other_allowances: offer.salary.other_allowances,
    incentives: offer.salary.incentives,
    deductions: offer.salary.deductions,
    custom_components: offer.salary.custom_components || []
  });

  // Clean, sanitized values (no placeholders, undefined, null, or Rs. 0.00)
  const companyUpper = (
    sanitizeOfferField(offer.company.company_name) ||
    'FLASH SOLAR TECHNOLOGY PROJECTS PRIVATE LIMITED (OPC)'
  ).toUpperCase();
  const companyProse = formatCompanyNameForProse(offer.company.company_name);
  const companyCin = sanitizeOfferField(offer.company.cin);
  const companyGstin = sanitizeOfferField(offer.company.gstin);
  const companyAddress = sanitizeOfferField(offer.company.address);
  const companyEmail = sanitizeOfferField(offer.company.email);
  const companyPhone = sanitizeOfferField(offer.company.phone);
  const signatoryName = sanitizeOfferField(offer.company.signatory_name) || 'Shamsher Ali';
  const signatoryDesignation = sanitizeOfferField(offer.company.signatory_designation) || 'Director';

  const offerRef = sanitizeOfferField(offer.offer_number);
  const issueDateStr = sanitizeOfferField(offer.employment.issue_date)
    ? formatDisplayDate(offer.employment.issue_date)
    : '';
  const empName = sanitizeOfferField(offer.employee.full_name);
  const empAddress = sanitizeOfferField(offer.employee.residential_address);
  const empId = sanitizeOfferField(offer.employee.employee_id);
  const designation = sanitizeOfferField(offer.employee.designation);
  const department = sanitizeOfferField(offer.employee.department);
  const joiningDateStr = sanitizeOfferField(offer.employment.joining_date)
    ? formatDisplayDate(offer.employment.joining_date)
    : '';
  const empType = sanitizeOfferField(offer.employee.employment_type) || 'Full-Time';
  const workLocation = sanitizeOfferField(offer.employment.work_location);
  const monthlySalaryStr = formatOfferPdfINR(salary.monthly_salary);
  const annualCtcStr = formatOfferPdfINR(salary.annual_ctc);
  const probationPeriod = sanitizeOfferField(offer.employment.probation_period);
  const noticePeriod = sanitizeOfferField(offer.employment.notice_period);
  const workingSchedule =
    sanitizeOfferField(offer.employment.working_hours) || DEFAULT_WORKING_SCHEDULE;

  // Compact two-column Employment Details rows (only non-empty dynamic rows)
  const detailRows: Array<[string, string]> = [];
  if (empId) detailRows.push(['Employee ID', empId]);
  if (designation) detailRows.push(['Designation', designation]);
  if (department) detailRows.push(['Department', department]);
  if (joiningDateStr) detailRows.push(['Date of Joining', joiningDateStr]);
  if (empType) detailRows.push(['Employment Type', empType]);
  if (workLocation) detailRows.push(['Work Location', workLocation]);
  if (monthlySalaryStr) detailRows.push(['Monthly Salary', monthlySalaryStr]);
  if (annualCtcStr) detailRows.push(['Annual CTC', annualCtcStr]);

  // Employment Terms bullets (exact 3-point structure)
  const termBullets: Array<{ label: string; value: string }> = [];
  if (probationPeriod) termBullets.push({ label: 'Probation Period', value: probationPeriod });
  if (noticePeriod) termBullets.push({ label: 'Notice Period', value: noticePeriod });
  termBullets.push({ label: 'Working Schedule', value: workingSchedule });

  const confidentialityStatement =
    'You are expected to perform your responsibilities sincerely and maintain confidentiality regarding company information, client details and project-related records.';
  const offerParagraph = joiningDateStr
    ? `We are pleased to offer you the position of ${designation || 'the offered role'} at ${companyProse}. Your employment will be on a ${empType} basis, commencing from ${joiningDateStr}.`
    : `We are pleased to offer you the position of ${designation || 'the offered role'} at ${companyProse}. Your employment will be on a ${empType} basis.`;

  // Footer geometry (fixed at bottom of single A4 page, no page numbering)
  const footerRuleY = pageH - 22; // 275mm
  const maxBodyBottomY = footerRuleY - 4.5; // 270.5mm

  // Measure and render function (dryRun = true returns bottom Y without painting)
  const runLayoutPass = (tier: OfferLayoutTier, dryRun: boolean): number => {
    const gap = (mm: number) => mm * tier.gapScale;
    let y = 0;

    // -----------------------------------------------------------------------
    // A. COMPANY HEADER (Minimal European Industrial Letterhead)
    // -----------------------------------------------------------------------
    if (!dryRun) {
      // Subtle 1.8mm dual-brand accent bar at very top edge
      doc.setFillColor(...BRAND_TEAL);
      doc.rect(0, 0, pageW * 0.72, 1.8, 'F');
      doc.setFillColor(...BRAND_GREEN_DARK);
      doc.rect(pageW * 0.72, 0, pageW * 0.28, 1.8, 'F');
    }

    const headerTopY = 10;
    const logoBoxW = logoAsset ? 22 : 0;
    const logoGap = logoAsset ? 4.5 : 0;
    const regBlockW = 46;
    const nameBlockX = marginX + logoBoxW + logoGap;
    const nameBlockW = contentW - logoBoxW - logoGap - regBlockW - 4;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    const companyNameLines = doc.splitTextToSize(companyUpper, nameBlockW);
    const nameHeight = companyNameLines.length * 4.7;
    const headerContentH = Math.max(logoAsset ? 16 : 12, nameHeight + 6);

    if (!dryRun) {
      if (logoAsset) {
        drawFittedImage(doc, logoAsset, marginX, headerTopY, logoBoxW, 16, 'left');
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(...BRAND_NAVY);
      doc.text(companyNameLines, nameBlockX, headerTopY + 4.4);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.2);
      doc.setTextColor(...BRAND_GREEN_DARK);
      doc.text('Employment Offer Letter', nameBlockX, headerTopY + 4.4 + nameHeight + 1.4);

      // Small, clean CIN & GSTIN aligned right
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.6);
      doc.setTextColor(...BRAND_SLATE);
      let regY = headerTopY + 4.2;
      if (companyCin) {
        doc.text(`CIN: ${companyCin}`, pageW - marginX, regY, { align: 'right' });
        regY += 3.9;
      }
      if (companyGstin) {
        doc.text(`GSTIN: ${companyGstin}`, pageW - marginX, regY, { align: 'right' });
      }
    }

    const headerBottomY = headerTopY + headerContentH + 3;
    if (!dryRun) {
      doc.setDrawColor(...BRAND_TEAL);
      doc.setLineWidth(0.45);
      doc.line(marginX, headerBottomY, pageW - marginX, headerBottomY);
    }

    y = headerBottomY + gap(7.5);

    // -----------------------------------------------------------------------
    // B. REFERENCE DETAILS (Single horizontal line)
    // -----------------------------------------------------------------------
    if (offerRef || issueDateStr) {
      if (!dryRun) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(tier.bodyPt - 0.3);
        doc.setTextColor(...BRAND_NAVY);
        if (offerRef) {
          doc.text(`Offer Ref: ${offerRef}`, marginX, y);
        }
        if (issueDateStr) {
          doc.text(`Issue Date: ${issueDateStr}`, pageW - marginX, y, { align: 'right' });
        }
      }
      y += gap(7.5);
    }

    // -----------------------------------------------------------------------
    // C. CANDIDATE INFORMATION (Clean, compact)
    // -----------------------------------------------------------------------
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(tier.bodyPt);
    const addrLines = empAddress ? doc.splitTextToSize(empAddress, contentW * 0.68) : [];

    if (!dryRun) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(tier.bodyPt - 0.2);
      doc.setTextColor(...BRAND_SLATE);
      doc.text('To,', marginX, y);
    }
    y += tier.lineH;

    if (empName) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(tier.bodyPt + 0.4);
      const nameWrapped = doc.splitTextToSize(empName, contentW * 0.78);
      if (!dryRun) {
        doc.setTextColor(...BRAND_NAVY);
        doc.text(nameWrapped, marginX, y);
      }
      y += nameWrapped.length * (tier.lineH + 0.1);
    }

    if (addrLines.length > 0) {
      if (!dryRun) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(tier.bodyPt - 0.3);
        doc.setTextColor(...BRAND_SLATE);
        doc.text(addrLines, marginX, y);
      }
      y += addrLines.length * (tier.lineH - 0.2);
    }

    y += gap(5.5);

    // -----------------------------------------------------------------------
    // D. SUBJECT
    // -----------------------------------------------------------------------
    const subjectLine = designation
      ? `Subject: Employment Offer - ${designation}`
      : 'Subject: Employment Offer';
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(tier.bodyPt + 0.2);
    const subjectWrapped = doc.splitTextToSize(subjectLine, contentW);
    if (!dryRun) {
      doc.setTextColor(...BRAND_NAVY);
      doc.text(subjectWrapped, marginX, y);
      const underlineY = y + (subjectWrapped.length - 1) * tier.lineH + 2.2;
      doc.setDrawColor(...BORDER_GRAY);
      doc.setLineWidth(0.25);
      doc.line(marginX, underlineY, pageW - marginX, underlineY);
    }
    y += subjectWrapped.length * tier.lineH + gap(6);

    // -----------------------------------------------------------------------
    // E. OFFER PARAGRAPH
    // -----------------------------------------------------------------------
    const salutationLine = empName ? `Dear ${empName},` : 'Dear Candidate,';
    if (!dryRun) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(tier.bodyPt);
      doc.setTextColor(...BRAND_NAVY);
      doc.text(salutationLine, marginX, y);
    }
    y += tier.lineH + gap(1.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(tier.bodyPt);
    const offerParaLines = doc.splitTextToSize(offerParagraph, contentW);
    if (!dryRun) {
      doc.setTextColor(...BRAND_NAVY);
      doc.text(offerParaLines, marginX, y);
    }
    y += offerParaLines.length * tier.lineH + gap(6);

    // -----------------------------------------------------------------------
    // F. EMPLOYMENT DETAILS (Compact 2-column table: Particulars | Details)
    // -----------------------------------------------------------------------
    if (detailRows.length > 0) {
      const col1W = 58;
      const col2W = contentW - col1W;
      const tableHeaderH = tier.lineH + tier.cellPadY * 1.9;

      if (!dryRun) {
        doc.setFillColor(...BRAND_TEAL);
        doc.setDrawColor(...BRAND_TEAL);
        doc.setLineWidth(0.25);
        doc.rect(marginX, y, contentW, tableHeaderH, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(tier.tablePt);
        doc.setTextColor(255, 255, 255);
        const headerTextY = y + tableHeaderH / 2 + tier.tablePt * 0.12;
        doc.text('Particulars', marginX + 3.2, headerTextY);
        doc.text('Details', marginX + col1W + 3.2, headerTextY);
      }
      y += tableHeaderH;

      const tableLineH = tier.lineH - 0.35;
      detailRows.forEach(([label, value]) => {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(tier.tablePt);
        const valLines = doc.splitTextToSize(value, col2W - 6.4);
        const rowH = Math.max(
          tableLineH + tier.cellPadY * 1.8,
          valLines.length * tableLineH + tier.cellPadY * 1.8
        );

        if (!dryRun) {
          // Subtle label column fill
          doc.setFillColor(...LIGHT_BG);
          doc.setDrawColor(...BORDER_GRAY);
          doc.setLineWidth(0.22);
          doc.rect(marginX, y, col1W, rowH, 'FD');

          // Clean white value cell
          doc.setFillColor(255, 255, 255);
          doc.rect(marginX + col1W, y, col2W, rowH, 'FD');

          const firstBaselineY = y + tier.cellPadY + tableLineH * 0.72;
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(tier.tablePt);
          doc.setTextColor(...BRAND_SLATE);
          doc.text(label, marginX + 3.2, firstBaselineY);

          const isBoldVal =
            label === 'Designation' || label === 'Monthly Salary' || label === 'Annual CTC';
          doc.setFont('helvetica', isBoldVal ? 'bold' : 'normal');
          doc.setTextColor(...BRAND_NAVY);
          doc.text(valLines, marginX + col1W + 3.2, firstBaselineY);
        }
        y += rowH;
      });

      y += gap(7);
    }

    // -----------------------------------------------------------------------
    // G. EMPLOYMENT TERMS (3 concise bullets + short confidentiality sentence)
    // -----------------------------------------------------------------------
    if (!dryRun) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(tier.bodyPt + 0.1);
      doc.setTextColor(...BRAND_NAVY);
      doc.text('Employment Terms', marginX, y);
    }
    y += tier.lineH + gap(1);

    const bulletIndent = 4.5;
    termBullets.forEach(item => {
      const fullText = `${item.label}: ${item.value}`;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(tier.bodyPt - 0.2);
      const lines = doc.splitTextToSize(fullText, contentW - bulletIndent);
      if (!dryRun) {
        doc.setTextColor(...BRAND_GREEN_DARK);
        doc.text('-', marginX + 1.2, y);
        // Bold label inline on first line, normal text for rest
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...BRAND_NAVY);
        const prefix = `${item.label}: `;
        const prefixW = doc.getTextWidth(prefix);
        doc.text(prefix, marginX + bulletIndent, y);

        doc.setFont('helvetica', 'normal');
        const firstLineRest = lines[0].startsWith(prefix)
          ? lines[0].slice(prefix.length)
          : lines[0];
        doc.text(firstLineRest, marginX + bulletIndent + prefixW, y);
        if (lines.length > 1) {
          doc.text(lines.slice(1), marginX + bulletIndent, y + (tier.lineH - 0.2));
        }
      }
      y += lines.length * (tier.lineH - 0.2) + gap(1.1);
    });

    y += gap(1.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(tier.bodyPt - 0.2);
    const confLines = doc.splitTextToSize(confidentialityStatement, contentW);
    if (!dryRun) {
      doc.setTextColor(...BRAND_NAVY);
      doc.text(confLines, marginX, y);
    }
    y += confLines.length * (tier.lineH - 0.15) + gap(5.5);

    // -----------------------------------------------------------------------
    // H. CLOSING STATEMENT
    // -----------------------------------------------------------------------
    const closingLine1 = 'Please sign below as confirmation of your acceptance of this employment offer.';
    const closingLine2 = 'We look forward to welcoming you to our team.';
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(tier.bodyPt - 0.1);
    const close1Lines = doc.splitTextToSize(closingLine1, contentW);
    const close2Lines = doc.splitTextToSize(closingLine2, contentW);

    if (!dryRun) {
      doc.setTextColor(...BRAND_NAVY);
      doc.text(close1Lines, marginX, y);
    }
    y += close1Lines.length * tier.lineH + gap(1.5);
    if (!dryRun) {
      doc.text(close2Lines, marginX, y);
    }
    y += close2Lines.length * tier.lineH + gap(7);

    // -----------------------------------------------------------------------
    // I. AUTHORIZATION AND ACCEPTANCE (Simple 2-column layout, no boxes)
    // -----------------------------------------------------------------------
    const colGap = 14;
    const leftColW = (contentW - colGap) * 0.52;
    const rightColX = marginX + leftColW + colGap;
    const rightColW = contentW - leftColW - colGap;
    const sigStartY = y;

    // Measure left column
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(tier.smallPt);
    const forCompanyLines = doc.splitTextToSize(`For ${companyUpper}`, leftColW);
    const leftBottomY =
      sigStartY +
      forCompanyLines.length * (tier.lineH - 0.5) +
      tier.sigGap +
      4.2 +
      4.2 +
      3.8;

    // Measure right column
    const rightBottomY = sigStartY + 4.4 + 5.2 + 8.5 + 8.5 + 8.0;

    if (!dryRun) {
      // Subtle top rule separating signature block cleanly
      doc.setDrawColor(...BORDER_GRAY);
      doc.setLineWidth(0.2);
      doc.line(marginX, sigStartY - 3.5, pageW - marginX, sigStartY - 3.5);

      // LEFT SIDE: Company Authorization
      let ly = sigStartY;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(tier.smallPt);
      doc.setTextColor(...BRAND_NAVY);
      doc.text(forCompanyLines, marginX, ly);
      ly += forCompanyLines.length * (tier.lineH - 0.5);

      if (signatureAsset) {
        drawFittedImage(doc, signatureAsset, marginX, ly + 1.5, 44, tier.sigGap - 3.5, 'left');
      }

      const sigLineY = ly + tier.sigGap;
      doc.setDrawColor(...BORDER_GRAY);
      doc.setLineWidth(0.3);
      doc.line(marginX, sigLineY, marginX + 58, sigLineY);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(tier.smallPt - 0.2);
      doc.setTextColor(...BRAND_SLATE);
      doc.text('Authorized Signatory', marginX, sigLineY + 4.0);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(tier.bodyPt - 0.4);
      doc.setTextColor(...BRAND_NAVY);
      doc.text(signatoryName, marginX, sigLineY + 8.6);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(tier.smallPt);
      doc.setTextColor(...BRAND_SLATE);
      doc.text(signatoryDesignation, marginX, sigLineY + 12.6);

      // RIGHT SIDE: Employee Acceptance
      let ry = sigStartY;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(tier.smallPt);
      doc.setTextColor(...BRAND_NAVY);
      doc.text('EMPLOYEE ACCEPTANCE', rightColX, ry);
      ry += 4.6;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(tier.smallPt);
      doc.setTextColor(...BRAND_SLATE);
      doc.text('I accept the above employment offer.', rightColX, ry);
      ry += 7.8;

      const drawAcceptanceField = (fieldLabel: string, lineY: number) => {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(tier.smallPt);
        doc.setTextColor(...BRAND_NAVY);
        doc.text(`${fieldLabel}:`, rightColX, lineY);
        const labelW = doc.getTextWidth(`${fieldLabel}: `);
        doc.setDrawColor(148, 163, 184);
        doc.setLineWidth(0.25);
        doc.line(rightColX + labelW + 1, lineY + 0.6, rightColX + rightColW, lineY + 0.6);
      };

      drawAcceptanceField('Employee Name', ry);
      ry += 8.2;
      drawAcceptanceField('Signature', ry);
      ry += 8.2;
      drawAcceptanceField('Date', ry);
    }

    return Math.max(leftBottomY, rightBottomY);
  };

  // Pick the most spacious readable tier that fits strictly on 1 single A4 page
  let selectedTier = OFFER_LAYOUT_TIERS[OFFER_LAYOUT_TIERS.length - 1];
  for (const tier of OFFER_LAYOUT_TIERS) {
    const projectedBottomY = runLayoutPass(tier, true);
    if (projectedBottomY <= maxBodyBottomY) {
      selectedTier = tier;
      break;
    }
  }

  // Render body once on Page 1
  runLayoutPass(selectedTier, false);

  // -------------------------------------------------------------------------
  // J. CLEAN CORPORATE FOOTER (No page numbering)
  // -------------------------------------------------------------------------
  doc.setDrawColor(...BORDER_GRAY);
  doc.setLineWidth(0.3);
  doc.line(marginX, footerRuleY, pageW - marginX, footerRuleY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...BRAND_SLATE);

  let fy = footerRuleY + 4.6;
  if (companyAddress) {
    const addrFooterLines = doc.splitTextToSize(`Registered Office: ${companyAddress}`, contentW);
    doc.text(addrFooterLines.slice(0, 2), pageW / 2, fy, { align: 'center' });
    fy += Math.min(2, addrFooterLines.length) * 3.6 + 0.8;
  }

  const contactLine = [
    companyEmail ? `Email: ${companyEmail}` : '',
    companyPhone ? `Phone: ${companyPhone}` : ''
  ]
    .filter(Boolean)
    .join('   |   ');

  if (contactLine) {
    doc.setTextColor(...BRAND_NAVY);
    doc.text(contactLine, pageW / 2, fy, { align: 'center' });
  }

  // Subtle bottom brand accent line matching top header
  doc.setFillColor(...BRAND_TEAL);
  doc.rect(0, pageH - 1.8, pageW * 0.72, 1.8, 'F');
  doc.setFillColor(...BRAND_GREEN_DARK);
  doc.rect(pageW * 0.72, pageH - 1.8, pageW * 0.28, 1.8, 'F');

  return doc;
}

export async function downloadOfferLetterPdf(offer: OfferLetterRecord): Promise<string> {
  const check = validateOfferLetterForGeneration(offer);
  if (!check.valid) {
    throw new Error(check.message);
  }
  const doc = await buildOfferLetterPdfDoc(offer);
  const filename = safeFileName('FlashSolar_OfferLetter', offer.offer_number);
  doc.save(filename);
  return filename;
}

export async function generateOfferLetterPdfBlob(offer: OfferLetterRecord): Promise<Blob> {
  const check = validateOfferLetterForGeneration(offer);
  if (!check.valid) {
    throw new Error(check.message);
  }
  const doc = await buildOfferLetterPdfDoc(offer);
  return doc.output('blob');
}

// =========================================================================
// 3. SANDBOX-SAFE PRINT UTILITY (Hidden Iframe — Works on Desktop & Mobile)
// =========================================================================

export async function printPdfDocument(pdfDoc: jsPDF, fallbackFilename: string): Promise<void> {
  try {
    const blob = pdfDoc.output('blob');
    const blobUrl = URL.createObjectURL(blob);

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '1px';
    iframe.style.height = '1px';
    iframe.style.border = '0';
    iframe.style.opacity = '0';
    iframe.src = blobUrl;

    document.body.appendChild(iframe);

    iframe.onload = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        pdfDoc.save(fallbackFilename);
      }
      window.setTimeout(() => {
        URL.revokeObjectURL(blobUrl);
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 60_000);
    };
  } catch {
    pdfDoc.save(fallbackFilename);
  }
}

export async function printInvoicePdf(invoice: InvoiceRecord): Promise<void> {
  const doc = await buildInvoicePdfDoc(invoice);
  await printPdfDocument(doc, safeFileName('FlashSolar_Invoice', invoice.invoice_number));
}

export async function printOfferLetterPdf(offer: OfferLetterRecord): Promise<void> {
  const check = validateOfferLetterForGeneration(offer);
  if (!check.valid) {
    throw new Error(check.message);
  }
  const doc = await buildOfferLetterPdfDoc(offer);
  await printPdfDocument(doc, safeFileName('FlashSolar_OfferLetter', offer.offer_number));
}
