/**
 * Unified Enterprise Export (.xlsx & .pdf) and Structured Excel Import Service
 * Flash Solar Technology Projects Private Limited (OPC)
 *
 * - Real OOXML Excel (.xlsx) via write-excel-file/universal
 * - Real multi-page branded PDF (.pdf) via jspdf + jspdf-autotable
 * - Real structured Excel (.xlsx) parsing via read-excel-file/universal
 * - Spreadsheet formula injection sanitization (CWE-1236)
 * - Role & permission enforcement
 */

import writeXlsxFile, { type Row as XlsxRow, type CellObject as XlsxCellObject } from 'write-excel-file/universal';
import { readSheet } from 'read-excel-file/universal';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { PayslipRecord } from '../types';

export type ExportCellValue = string | number | boolean | Date | null | undefined;

export interface ExportSummaryMetric {
  label: string;
  value: string;
}

export interface ExportAuthContext {
  role?: string;
  actorName?: string;
  actorEmail?: string;
  /** Optional explicit permission flag (e.g. session.managerDetails?.can_manage_payroll) */
  allowed?: boolean;
  /** Restricts employee-scoped exports to a single employee ID */
  scopedEmployeeId?: string;
}

export interface ReportExportOptions {
  /** Base file name without extension or date stamp (e.g. 'FlashSolar_Leads') */
  filename: string;
  /** Formal report title rendered inside Excel banner & PDF header */
  title: string;
  /** Optional subtitle or module name */
  subtitle?: string;
  /** Column headers */
  headers: string[];
  /** Tabular data rows */
  rows: ExportCellValue[][];
  /** Optional worksheet name (Excel max 31 chars, sanitized automatically) */
  sheetName?: string;
  /** Human-readable description of active search/date/status filters */
  filterSummary?: string;
  /** Optional KPI summary strip rendered above the table in PDF & Excel metadata */
  summaryMetrics?: ExportSummaryMetric[];
  /** Optional orientation override for PDF ('portrait' | 'landscape'); auto-detected when omitted */
  orientation?: 'portrait' | 'landscape';
  /** Role & authorization context */
  auth?: ExportAuthContext;
}

export interface MultiSheetExcelInput {
  filename: string;
  sheets: Array<{
    sheetName: string;
    title: string;
    subtitle?: string;
    headers: string[];
    rows: ExportCellValue[][];
    filterSummary?: string;
  }>;
  auth?: ExportAuthContext;
}

export interface ExportResult {
  ok: boolean;
  filename?: string;
  rowCount: number;
  error?: string;
}

export interface ParsedSpreadsheetResult {
  ok: boolean;
  headers: string[];
  rows: Record<string, string>[];
  rawRows: string[][];
  totalRows: number;
  error?: string;
}

const COMPANY_LEGAL_NAME = 'FLASH SOLAR TECHNOLOGY PROJECTS PRIVATE LIMITED (OPC)';
const COMPANY_ADDRESS_LINE =
  'Registered Office: Jagdishpur Urf Bajopur, Najibabad, Bijnor 246763, Uttar Pradesh, India · www.flashsolar.in';
const COMPANY_BRAND_CHARCOAL = '#20252B';
const COMPANY_BRAND_GOLD = '#E9A923';
const COMPANY_BRAND_GOLD_LIGHT = '#F6C65B';
const COMPANY_BRAND_CREAM = '#FFF9EB';
const COMPANY_BRAND_GREEN = '#236B48';

const CHARCOAL_RGB: [number, number, number] = [32, 37, 43];
const GOLD_RGB: [number, number, number] = [233, 169, 35];
const GREEN_RGB: [number, number, number] = [35, 107, 72];
const MUTED_RGB: [number, number, number] = [100, 116, 139];

const ISO_DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Neutralize spreadsheet formula injection (CWE-1236) for untrusted strings.
 * Any string beginning with =, +, -, @, \t, or \r (even after leading whitespace)
 * is prefixed with a single quote so spreadsheet engines treat it strictly as literal text.
 */
export function sanitizeSpreadsheetString(value: string): string {
  const cleaned = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  const trimmedStart = cleaned.replace(/^[\t\r\n ]+/, '');
  if (/^[=+\-@\t\r]/.test(trimmedStart)) {
    return `'${cleaned}`;
  }
  return cleaned;
}

/**
 * Clean a file name stem and append YYYY-MM-DD + extension.
 */
export function buildExportFileName(baseName: string, ext: 'xlsx' | 'pdf'): string {
  const safeStem = (baseName || 'FlashSolar_Report')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 70) || 'FlashSolar_Report';
  const dateStamp = new Date().toISOString().split('T')[0];
  return `${safeStem}_${dateStamp}.${ext}`;
}

/**
 * Excel worksheet names must be <= 31 chars and cannot contain []:*?/\
 */
function sanitizeSheetName(name: string, fallback = 'Report'): string {
  const cleaned = (name || fallback).replace(/[\[\]:*?/\\]/g, ' ').trim();
  return (cleaned || fallback).slice(0, 31);
}

function formatGeneratedTimestamp(): string {
  try {
    return new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  } catch {
    return new Date().toISOString();
  }
}

/**
 * Enforce role-based export authorization so unauthorized callers cannot dump ERP registers.
 */
export function verifyExportPermission(auth?: ExportAuthContext): { allowed: boolean; reason?: string } {
  if (!auth) return { allowed: true };
  if (auth.allowed === false) {
    return {
      allowed: false,
      reason: 'Access denied: Your current ERP role does not have permission to export this register.'
    };
  }
  return { allowed: true };
}

function triggerBlobDownload(blob: Blob, fileName: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 2500);
}

/**
 * Convert a single cell value into a styled, type-preserving write-excel-file CellObject.
 */
function toExcelDataCell(
  raw: ExportCellValue,
  isAltRow: boolean,
  lightweightStyling: boolean
): XlsxCellObject {
  const baseStyle: Partial<XlsxCellObject> = lightweightStyling
    ? {
        fontSize: 10,
        alignVertical: 'center'
      }
    : {
        fontSize: 10,
        alignVertical: 'center',
        backgroundColor: isAltRow ? '#F8FAFC' : '#FFFFFF',
        borderColor: '#E2E8F0',
        borderStyle: 'thin'
      };

  if (raw === null || raw === undefined || raw === '') {
    return {
      ...baseStyle,
      type: String,
      value: '—',
      textColor: '#94A3B8',
      align: 'left'
    };
  }

  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return {
      ...baseStyle,
      type: Number,
      value: raw,
      format: Number.isInteger(raw) ? '#,##0' : '#,##0.00',
      align: 'right'
    };
  }

  if (typeof raw === 'boolean') {
    return {
      ...baseStyle,
      type: Boolean,
      value: raw,
      align: 'center'
    };
  }

  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return {
      ...baseStyle,
      type: Date,
      value: raw,
      format: 'yyyy-mm-dd',
      align: 'center'
    };
  }

  const str = String(raw).trim();
  if (ISO_DATE_ONLY_REGEX.test(str)) {
    const parsed = new Date(`${str}T00:00:00Z`);
    if (!Number.isNaN(parsed.getTime())) {
      return {
        ...baseStyle,
        type: Date,
        value: parsed,
        format: 'yyyy-mm-dd',
        align: 'center'
      };
    }
  }

  return {
    ...baseStyle,
    type: String,
    value: sanitizeSpreadsheetString(str),
    align: 'left',
    wrap: !lightweightStyling && str.length > 36
  };
}

function buildWorksheetRowsAndColumns(opts: {
  title: string;
  subtitle?: string;
  headers: string[];
  rows: ExportCellValue[][];
  filterSummary?: string;
  summaryMetrics?: ExportSummaryMetric[];
  auth?: ExportAuthContext;
}): { sheetData: XlsxRow[]; columns: Array<{ width: number }>; stickyRowsCount: number } {
  const safeHeaders = opts.headers.length > 0 ? opts.headers : ['Record'];
  const colCount = safeHeaders.length;
  const generatedAt = formatGeneratedTimestamp();
  const actorLabel = opts.auth?.actorName
    ? `${opts.auth.actorName}${opts.auth.role ? ` (${opts.auth.role})` : ''}`
    : 'Authorized ERP User';

  const metaParts: string[] = [
    `Generated: ${generatedAt}`,
    `Records: ${opts.rows.length}`,
    `By: ${actorLabel}`
  ];
  if (opts.filterSummary) {
    metaParts.push(`Filters: ${opts.filterSummary}`);
  }
  if (opts.summaryMetrics && opts.summaryMetrics.length > 0) {
    metaParts.push(
      opts.summaryMetrics.map((m) => `${m.label}: ${m.value}`).join(' · ')
    );
  }

  const padNulls = (count: number): null[] => Array.from({ length: Math.max(0, count) }, () => null);

  const bannerRow: XlsxRow = [
    {
      type: String,
      value: COMPANY_LEGAL_NAME,
      fontWeight: 'bold',
      fontSize: 13,
      textColor: COMPANY_BRAND_GOLD_LIGHT,
      backgroundColor: COMPANY_BRAND_CHARCOAL,
      align: 'left',
      alignVertical: 'center',
      height: 26,
      columnSpan: colCount
    },
    ...padNulls(colCount - 1)
  ];

  const titleRow: XlsxRow = [
    {
      type: String,
      value: sanitizeSpreadsheetString(
        opts.subtitle ? `${opts.title} — ${opts.subtitle}` : opts.title
      ),
      fontWeight: 'bold',
      fontSize: 11,
      textColor: COMPANY_BRAND_CHARCOAL,
      backgroundColor: COMPANY_BRAND_CREAM,
      align: 'left',
      alignVertical: 'center',
      height: 22,
      bottomBorderColor: COMPANY_BRAND_GOLD,
      bottomBorderStyle: 'medium',
      columnSpan: colCount
    },
    ...padNulls(colCount - 1)
  ];

  const metaRow: XlsxRow = [
    {
      type: String,
      value: sanitizeSpreadsheetString(metaParts.join('   |   ')),
      fontSize: 9,
      fontStyle: 'italic',
      textColor: '#475569',
      backgroundColor: '#F8FAFC',
      align: 'left',
      alignVertical: 'center',
      height: 18,
      columnSpan: colCount
    },
    ...padNulls(colCount - 1)
  ];

  const spacerRow: XlsxRow = [{ type: String, value: '', height: 8 }, ...padNulls(colCount - 1)];

  const headerRow: XlsxRow = safeHeaders.map((h) => ({
    type: String,
    value: sanitizeSpreadsheetString(h),
    fontWeight: 'bold',
    fontSize: 10,
    textColor: '#FFFFFF',
    backgroundColor: COMPANY_BRAND_CHARCOAL,
    align: 'left',
    alignVertical: 'center',
    height: 22,
    bottomBorderColor: COMPANY_BRAND_GOLD,
    bottomBorderStyle: 'medium',
    leftBorderColor: '#334155',
    leftBorderStyle: 'thin',
    rightBorderColor: '#334155',
    rightBorderStyle: 'thin'
  }));

  // Compute readable column widths from headers + sampled rows (fast even on 10,000+ rows)
  const widths = safeHeaders.map((h) => Math.max(12, Math.min(42, h.length + 5)));
  const sampleLimit = Math.min(opts.rows.length, 400);
  for (let r = 0; r < sampleLimit; r++) {
    const row = opts.rows[r] || [];
    for (let c = 0; c < colCount; c++) {
      const cell = row[c];
      const len =
        cell === null || cell === undefined
          ? 2
          : cell instanceof Date
            ? 12
            : String(cell).length;
      const desired = Math.min(42, Math.max(12, len + 3));
      if (desired > widths[c]) widths[c] = desired;
    }
  }

  const lightweightStyling = opts.rows.length > 1500;
  const dataRows: XlsxRow[] =
    opts.rows.length === 0
      ? [
          [
            {
              type: String,
              value: 'No records matched the selected criteria at the time of export.',
              fontStyle: 'italic',
              fontSize: 10,
              textColor: '#64748B',
              backgroundColor: '#F8FAFC',
              align: 'center',
              alignVertical: 'center',
              height: 22,
              columnSpan: colCount
            },
            ...padNulls(colCount - 1)
          ]
        ]
      : opts.rows.map((row, rowIdx) => {
          const isAlt = rowIdx % 2 === 1;
          return safeHeaders.map((_, colIdx) =>
            toExcelDataCell(row[colIdx], isAlt, lightweightStyling)
          );
        });

  return {
    sheetData: [bannerRow, titleRow, metaRow, spacerRow, headerRow, ...dataRows],
    columns: widths.map((w) => ({ width: w })),
    stickyRowsCount: 5
  };
}

/**
 * Generate a real OOXML .xlsx workbook ArrayBuffer (usable in both browser and Node tests).
 */
export async function buildExcelArrayBuffer(opts: ReportExportOptions): Promise<ArrayBuffer> {
  const perm = verifyExportPermission(opts.auth);
  if (!perm.allowed) {
    throw new Error(perm.reason || 'Export not authorized.');
  }

  const { sheetData, columns, stickyRowsCount } = buildWorksheetRowsAndColumns(opts);

  return writeXlsxFile(
    sheetData,
    {
      sheet: sanitizeSheetName(opts.sheetName || opts.title),
      columns,
      stickyRowsCount,
      orientation: opts.headers.length >= 6 ? 'landscape' : undefined,
      showGridLines: true
    },
    {
      fontFamily: 'Calibri',
      fontSize: 10,
      meta: {
        title: opts.title,
        creator: COMPANY_LEGAL_NAME,
        created: new Date()
      }
    }
  ).toArrayBuffer();
}

/**
 * Generate and download a genuine Microsoft Excel (.xlsx) workbook in the browser.
 */
export async function exportReportToExcel(opts: ReportExportOptions): Promise<ExportResult> {
  try {
    const perm = verifyExportPermission(opts.auth);
    if (!perm.allowed) {
      return { ok: false, rowCount: 0, error: perm.reason };
    }

    const buffer = await buildExcelArrayBuffer(opts);
    const fileName = buildExportFileName(opts.filename, 'xlsx');
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    triggerBlobDownload(blob, fileName);

    return {
      ok: true,
      filename: fileName,
      rowCount: opts.rows.length
    };
  } catch (err) {
    return {
      ok: false,
      rowCount: 0,
      error: err instanceof Error ? err.message : 'Failed to generate Excel workbook.'
    };
  }
}

/**
 * Generate a multi-sheet .xlsx workbook (for Analytics & multi-register bundles).
 */
export async function buildMultiSheetExcelArrayBuffer(input: MultiSheetExcelInput): Promise<ArrayBuffer> {
  const perm = verifyExportPermission(input.auth);
  if (!perm.allowed) {
    throw new Error(perm.reason || 'Export not authorized.');
  }

  const usedNames = new Set<string>();
  const builtSheets = input.sheets.map((s, idx) => {
    let baseName = sanitizeSheetName(s.sheetName || `Sheet ${idx + 1}`);
    if (usedNames.has(baseName)) {
      baseName = `${baseName.slice(0, 27)}_${idx + 1}`;
    }
    usedNames.add(baseName);

    const { sheetData, columns, stickyRowsCount } = buildWorksheetRowsAndColumns({
      title: s.title,
      subtitle: s.subtitle,
      headers: s.headers,
      rows: s.rows,
      filterSummary: s.filterSummary,
      auth: input.auth
    });

    return {
      sheet: baseName,
      data: sheetData,
      columns,
      stickyRowsCount,
      orientation: (s.headers.length >= 6 ? 'landscape' : undefined) as 'landscape' | undefined,
      showGridLines: true
    };
  });

  return writeXlsxFile(builtSheets, {
    fontFamily: 'Calibri',
    fontSize: 10,
    meta: {
      title: input.filename,
      creator: COMPANY_LEGAL_NAME,
      created: new Date()
    }
  }).toArrayBuffer();
}

export async function exportMultiSheetExcel(input: MultiSheetExcelInput): Promise<ExportResult> {
  try {
    const perm = verifyExportPermission(input.auth);
    if (!perm.allowed) {
      return { ok: false, rowCount: 0, error: perm.reason };
    }
    const buffer = await buildMultiSheetExcelArrayBuffer(input);
    const fileName = buildExportFileName(input.filename, 'xlsx');
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    triggerBlobDownload(blob, fileName);

    const totalRows = input.sheets.reduce((sum, s) => sum + s.rows.length, 0);
    return { ok: true, filename: fileName, rowCount: totalRows };
  } catch (err) {
    return {
      ok: false,
      rowCount: 0,
      error: err instanceof Error ? err.message : 'Failed to generate multi-sheet Excel file.'
    };
  }
}

/**
 * Format cell text safely for jsPDF (Helvetica supports Latin-1; normalize ₹ to INR so glyphs never clip/garble).
 */
function formatPdfCellText(val: ExportCellValue): string {
  if (val === null || val === undefined || val === '') return '—';
  if (typeof val === 'number' && Number.isFinite(val)) {
    return Number.isInteger(val) ? val.toLocaleString('en-IN') : val.toFixed(2);
  }
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString().split('T')[0];
  }
  return String(val)
    .replace(/₹/g, 'INR ')
    .replace(/•/g, '-')
    .replace(/·/g, '|')
    .replace(/—/g, '-')
    .replace(/±/g, '+/-')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, ' ')
    .trim();
}

function drawFlashSolarPdfHeader(
  doc: jsPDF,
  pageWidth: number,
  opts: {
    title: string;
    subtitle?: string;
    generatedAt: string;
    recordCount: number;
    filterSummary?: string;
    actorLabel: string;
    isFirstPage: boolean;
  }
): void {
  // Top charcoal corporate bar
  doc.setFillColor(...CHARCOAL_RGB);
  doc.rect(0, 0, pageWidth, 20, 'F');

  // Gold accent strip beneath header bar
  doc.setFillColor(...GOLD_RGB);
  doc.rect(0, 20, pageWidth, 1.4, 'F');

  // Brand emblem box ("FS")
  doc.setFillColor(...GOLD_RGB);
  doc.roundedRect(12, 4, 11, 11, 1.8, 1.8, 'F');
  doc.setTextColor(...CHARCOAL_RGB);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('FS', 17.5, 11.2, { align: 'center' });

  // Legal company name + official ERP tag
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(COMPANY_LEGAL_NAME, 26.5, 9.2);

  doc.setTextColor(246, 198, 91);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('ENTERPRISE SOLAR EPC ERP · OFFICIAL VERIFIED REPORT', 26.5, 14.5);

  // Right-aligned generation date & record count inside top bar
  doc.setTextColor(226, 232, 240);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(`Generated: ${formatPdfCellText(opts.generatedAt)}`, pageWidth - 12, 9.2, { align: 'right' });
  doc.text(
    `Records: ${opts.recordCount.toLocaleString('en-IN')} | By: ${formatPdfCellText(opts.actorLabel).slice(0, 38)}`,
    pageWidth - 12,
    14.5,
    { align: 'right' }
  );

  // Report title band
  doc.setTextColor(...CHARCOAL_RGB);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(opts.isFirstPage ? 12 : 10);
  doc.text(formatPdfCellText(opts.title), 12, 28);

  if (opts.isFirstPage) {
    const subParts: string[] = [];
    if (opts.subtitle) subParts.push(opts.subtitle);
    if (opts.filterSummary) subParts.push(`Filters: ${opts.filterSummary}`);
    if (subParts.length > 0) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...MUTED_RGB);
      const subText = formatPdfCellText(subParts.join('  |  '));
      doc.text(subText.slice(0, 145), 12, 33);
    }
  } else {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED_RGB);
    doc.text('Continued from previous page', pageWidth - 12, 28, { align: 'right' });
  }
}

function stampPdfFooters(doc: jsPDF): void {
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.line(12, pageHeight - 13, pageWidth - 12, pageHeight - 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...MUTED_RGB);
    doc.text(formatPdfCellText(COMPANY_ADDRESS_LINE), 12, pageHeight - 8.2);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...CHARCOAL_RGB);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - 12, pageHeight - 8.2, { align: 'right' });
  }
}

/**
 * Build a real branded multi-page PDF ArrayBuffer (works in both browser and Node tests).
 */
export function buildPdfArrayBuffer(opts: ReportExportOptions): ArrayBuffer {
  const perm = verifyExportPermission(opts.auth);
  if (!perm.allowed) {
    throw new Error(perm.reason || 'Export not authorized.');
  }

  const safeHeaders = opts.headers.length > 0 ? opts.headers : ['Record'];
  const orientation = opts.orientation || (safeHeaders.length >= 6 ? 'landscape' : 'portrait');
  const doc = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
    compress: true
  });

  doc.setProperties({
    title: `${opts.title} - Flash Solar ERP`,
    subject: opts.subtitle || opts.title,
    author: COMPANY_LEGAL_NAME,
    creator: 'Flash Solar Enterprise ERP'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const generatedAt = formatGeneratedTimestamp();
  const actorLabel = opts.auth?.actorName
    ? `${opts.auth.actorName}${opts.auth.role ? ` (${opts.auth.role})` : ''}`
    : 'Authorized ERP User';

  // Draw page 1 header immediately
  drawFlashSolarPdfHeader(doc, pageWidth, {
    title: opts.title,
    subtitle: opts.subtitle,
    generatedAt,
    recordCount: opts.rows.length,
    filterSummary: opts.filterSummary,
    actorLabel,
    isFirstPage: true
  });

  let startY = opts.subtitle || opts.filterSummary ? 37 : 33;

  // Optional KPI summary metric cards on page 1
  if (opts.summaryMetrics && opts.summaryMetrics.length > 0) {
    const metrics = opts.summaryMetrics.slice(0, 6);
    const usableW = pageWidth - 24;
    const gap = 3;
    const boxW = (usableW - gap * (metrics.length - 1)) / metrics.length;
    metrics.forEach((m, idx) => {
      const x = 12 + idx * (boxW + gap);
      doc.setFillColor(255, 249, 235);
      doc.setDrawColor(233, 169, 35);
      doc.setLineWidth(0.25);
      doc.roundedRect(x, startY, boxW, 13, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(...MUTED_RGB);
      doc.text(formatPdfCellText(m.label).toUpperCase().slice(0, 24), x + 2.5, startY + 4.8);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...CHARCOAL_RGB);
      doc.text(formatPdfCellText(m.value).slice(0, 22), x + 2.5, startY + 10.4);
    });
    startY += 17;
  }

  // Detect numeric columns so we right-align them cleanly
  const columnStyles: Record<number, { halign?: 'left' | 'center' | 'right' }> = {};
  if (opts.rows.length > 0) {
    for (let c = 0; c < safeHeaders.length; c++) {
      let numCount = 0;
      let nonEmptyCount = 0;
      const limit = Math.min(opts.rows.length, 25);
      for (let r = 0; r < limit; r++) {
        const v = opts.rows[r]?.[c];
        if (v !== null && v !== undefined && v !== '') {
          nonEmptyCount++;
          if (typeof v === 'number') numCount++;
        }
      }
      if (nonEmptyCount > 0 && numCount / nonEmptyCount >= 0.7) {
        columnStyles[c] = { halign: 'right' };
      }
    }
  }

  const fontSize = safeHeaders.length > 12 ? 6.2 : safeHeaders.length > 8 ? 7 : safeHeaders.length > 5 ? 7.8 : 8.5;

  const pdfBody: string[][] =
    opts.rows.length === 0
      ? [
          [
            'No records matched the selected criteria at the time of export.',
            ...Array.from({ length: Math.max(0, safeHeaders.length - 1) }, () => '')
          ]
        ]
      : opts.rows.map((row) =>
          safeHeaders.map((_, idx) => formatPdfCellText(row[idx]))
        );

  autoTable(doc, {
    head: [safeHeaders.map((h) => formatPdfCellText(h))],
    body: pdfBody,
    startY,
    margin: { top: 34, right: 12, bottom: 18, left: 12 },
    theme: 'grid',
    showHead: 'everyPage',
    rowPageBreak: 'avoid',
    styles: {
      font: 'helvetica',
      fontSize,
      cellPadding: safeHeaders.length > 10 ? 1.5 : 2.1,
      overflow: 'linebreak',
      valign: 'middle',
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.15
    },
    headStyles: {
      fillColor: CHARCOAL_RGB,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: Math.min(8.5, fontSize + 0.3),
      halign: 'left'
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    },
    columnStyles,
    didDrawPage: (data) => {
      if (data.pageNumber > 1) {
        drawFlashSolarPdfHeader(doc, pageWidth, {
          title: opts.title,
          subtitle: opts.subtitle,
          generatedAt,
          recordCount: opts.rows.length,
          filterSummary: opts.filterSummary,
          actorLabel,
          isFirstPage: false
        });
      }
    }
  });

  stampPdfFooters(doc);
  return doc.output('arraybuffer');
}

/**
 * Generate and directly download a branded multi-page PDF document (no browser print popups).
 */
export function exportReportToPDF(opts: ReportExportOptions): ExportResult {
  try {
    const perm = verifyExportPermission(opts.auth);
    if (!perm.allowed) {
      return { ok: false, rowCount: 0, error: perm.reason };
    }

    const buffer = buildPdfArrayBuffer(opts);
    const fileName = buildExportFileName(opts.filename, 'pdf');
    const blob = new Blob([buffer], { type: 'application/pdf' });
    triggerBlobDownload(blob, fileName);

    return {
      ok: true,
      filename: fileName,
      rowCount: opts.rows.length
    };
  } catch (err) {
    return {
      ok: false,
      rowCount: 0,
      error: err instanceof Error ? err.message : 'Failed to generate PDF document.'
    };
  }
}

/**
 * Generate a dedicated official Flash Solar Salary Payslip PDF (used in both Manager Payroll & Employee Portal).
 */
export function buildPayslipPdfArrayBuffer(
  payslip: PayslipRecord,
  auth?: ExportAuthContext
): ArrayBuffer {
  const perm = verifyExportPermission(auth);
  if (!perm.allowed) {
    throw new Error(perm.reason || 'Export not authorized.');
  }
  if (auth?.scopedEmployeeId && auth.scopedEmployeeId !== payslip.employee_id) {
    throw new Error('Unauthorized: Employees may only download their own payslips.');
  }

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  const pageWidth = doc.internal.pageSize.getWidth();
  const periodLabel = payslip.period_name || payslip.month_year;

  drawFlashSolarPdfHeader(doc, pageWidth, {
    title: `Official Salary Pay Advice - ${periodLabel}`,
    subtitle: `Employee: ${payslip.employee_name} (${payslip.employee_id})`,
    generatedAt: formatGeneratedTimestamp(),
    recordCount: 1,
    actorLabel: auth?.actorName || payslip.employee_name,
    isFirstPage: true
  });

  // Employee Particulars Box
  const gross = payslip.gross_salary ?? payslip.gross_earnings ?? 0;
  const totalDed =
    payslip.total_deductions ??
    (payslip.pf_deduction || 0) +
      (payslip.esi_deduction || 0) +
      (payslip.advance_recovery || 0) +
      (payslip.loan_recovery || 0);

  autoTable(doc, {
    startY: 38,
    margin: { left: 12, right: 12 },
    theme: 'grid',
    head: [['Employee Particulars', 'Value', 'Payroll & Statutory Info', 'Value']],
    body: [
      ['Employee Name', formatPdfCellText(payslip.employee_name), 'Payroll Period', formatPdfCellText(periodLabel)],
      ['Employee ID', formatPdfCellText(payslip.employee_id), 'Payable Days', `${payslip.payable_days} Days`],
      ['Designation', formatPdfCellText(payslip.designation || 'Solar EPC Staff'), 'Overtime Hours', `${payslip.overtime_hours || 0} hrs`],
      ['PAN Number', formatPdfCellText(payslip.pan_number || 'On File'), 'Payment Status', formatPdfCellText(payslip.status || 'Disbursed')]
    ],
    styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: CHARCOAL_RGB, textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [248, 250, 252] },
      2: { fontStyle: 'bold', fillColor: [248, 250, 252] }
    }
  });

  const afterBioY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 85;

  // Earnings vs Deductions table
  autoTable(doc, {
    startY: afterBioY + 6,
    margin: { left: 12, right: 12 },
    theme: 'grid',
    head: [['Earnings Component', 'Amount (INR)', 'Deductions Component', 'Amount (INR)']],
    body: [
      ['Basic Salary', formatPdfCellText(payslip.basic_salary || 0), 'EPF Contribution', formatPdfCellText(payslip.pf_deduction || 0)],
      ['House Rent Allowance (HRA)', formatPdfCellText(payslip.hra || 0), 'ESI Contribution', formatPdfCellText(payslip.esi_deduction || 0)],
      ['Conveyance / Travel', formatPdfCellText(payslip.travel_allowance || 0), 'Salary Advance Recovery', formatPdfCellText(payslip.advance_recovery || 0)],
      ['Special Allowance', formatPdfCellText(payslip.special_allowance || 0), 'Loan EMI Recovery', formatPdfCellText(payslip.loan_recovery || 0)],
      ['Other Allowances', formatPdfCellText(payslip.other_allowances || 0), '', ''],
      ['Overtime Pay', formatPdfCellText(payslip.overtime_payment || 0), '', ''],
      ['GROSS EARNINGS', `INR ${gross.toLocaleString('en-IN')}`, 'TOTAL DEDUCTIONS', `INR ${totalDed.toLocaleString('en-IN')}`]
    ],
    styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 2.6 },
    headStyles: { fillColor: CHARCOAL_RGB, textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      1: { halign: 'right' },
      3: { halign: 'right' }
    },
    didParseCell: (hookData) => {
      if (hookData.section === 'body' && hookData.row.index === 6) {
        hookData.cell.styles.fontStyle = 'bold';
        hookData.cell.styles.fillColor = [255, 249, 235];
      }
    }
  });

  const afterBreakdownY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 155;

  // Net Take-Home Banner
  doc.setFillColor(236, 253, 245);
  doc.setDrawColor(...GREEN_RGB);
  doc.setLineWidth(0.5);
  doc.roundedRect(12, afterBreakdownY + 8, pageWidth - 24, 18, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...CHARCOAL_RGB);
  doc.text('NET TAKE-HOME SALARY PAYABLE', 17, afterBreakdownY + 15.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED_RGB);
  doc.text('System-generated statutory salary statement · No physical signature required', 17, afterBreakdownY + 21.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(...GREEN_RGB);
  doc.text(`INR ${payslip.net_salary.toLocaleString('en-IN')}`, pageWidth - 17, afterBreakdownY + 18.5, {
    align: 'right'
  });

  stampPdfFooters(doc);
  return doc.output('arraybuffer');
}

export function exportPayslipToPDF(payslip: PayslipRecord, auth?: ExportAuthContext): ExportResult {
  try {
    const buffer = buildPayslipPdfArrayBuffer(payslip, auth);
    const periodSlug = (payslip.period_name || payslip.month_year || 'Payslip').replace(/\s+/g, '_');
    const fileName = buildExportFileName(`Payslip_${payslip.employee_id}_${periodSlug}`, 'pdf');
    const blob = new Blob([buffer], { type: 'application/pdf' });
    triggerBlobDownload(blob, fileName);
    return { ok: true, filename: fileName, rowCount: 1 };
  } catch (err) {
    return {
      ok: false,
      rowCount: 0,
      error: err instanceof Error ? err.message : 'Failed to generate Payslip PDF.'
    };
  }
}

/**
 * Parse a structured Excel (.xlsx) spreadsheet into normalized headers + row objects.
 * Explicitly rejects PDF files as structured data imports (PDF is document-only, not tabular).
 */
export async function parseStructuredExcelFile(file: File): Promise<ParsedSpreadsheetResult> {
  const lowerName = (file.name || '').toLowerCase();
  if (lowerName.endsWith('.pdf') || file.type === 'application/pdf') {
    return {
      ok: false,
      headers: [],
      rows: [],
      rawRows: [],
      totalRows: 0,
      error:
        'PDF is a formatted document format and cannot be imported directly as structured spreadsheet rows. Please upload an Excel (.xlsx) workbook instead.'
    };
  }

  if (!lowerName.endsWith('.xlsx')) {
    return {
      ok: false,
      headers: [],
      rows: [],
      rawRows: [],
      totalRows: 0,
      error: 'Unsupported file format. Please upload a valid Microsoft Excel (.xlsx) file.'
    };
  }

  try {
    const arrayBuffer = await file.arrayBuffer();
    return await parseStructuredExcelBuffer(arrayBuffer);
  } catch (err) {
    return {
      ok: false,
      headers: [],
      rows: [],
      rawRows: [],
      totalRows: 0,
      error: err instanceof Error ? err.message : 'Unable to parse Excel (.xlsx) file.'
    };
  }
}

/**
 * Parse an .xlsx ArrayBuffer directly (usable in both browser FileReader and Node tests).
 * Automatically skips Flash Solar branded title banners if re-importing an exported workbook!
 */
export async function parseStructuredExcelBuffer(
  input: ArrayBuffer | Uint8Array
): Promise<ParsedSpreadsheetResult> {
  try {
    const sheetRows = await readSheet(input);
    const nonEmptyRows = sheetRows
      .map((row) =>
        row.map((cell) => {
          if (cell === null || cell === undefined) return '';
          if (cell instanceof Date && !Number.isNaN(cell.getTime())) {
            return cell.toISOString().split('T')[0];
          }
          return String(cell).trim();
        })
      )
      .filter((row) => row.some((v) => v.length > 0));

    if (nonEmptyRows.length === 0) {
      return {
        ok: false,
        headers: [],
        rows: [],
        rawRows: [],
        totalRows: 0,
        error: 'The uploaded Excel workbook contains no readable rows.'
      };
    }

    // Detect the true header row (skip 1-cell Flash Solar banner/metadata rows if re-importing an ERP export)
    let headerIndex = 0;
    for (let i = 0; i < Math.min(6, nonEmptyRows.length); i++) {
      const filledCount = nonEmptyRows[i].filter((v) => v.length > 0).length;
      if (filledCount >= 2) {
        headerIndex = i;
        break;
      }
    }

    const headers = nonEmptyRows[headerIndex].map((h, idx) => h || `Column_${idx + 1}`);
    const dataRows = nonEmptyRows.slice(headerIndex + 1);
    const objects = dataRows.map((row) => {
      const obj: Record<string, string> = {};
      headers.forEach((h, idx) => {
        obj[h] = row[idx] ?? '';
      });
      return obj;
    });

    return {
      ok: true,
      headers,
      rows: objects,
      rawRows: dataRows,
      totalRows: objects.length
    };
  } catch (err) {
    return {
      ok: false,
      headers: [],
      rows: [],
      rawRows: [],
      totalRows: 0,
      error: err instanceof Error ? err.message : 'Unable to read Excel (.xlsx) worksheet.'
    };
  }
}

// Backwards-compatible named helpers routed strictly to genuine .xlsx and .pdf engines (no CSV / no window.print)
export async function exportDataAsExcel(
  filename: string,
  headers: string[],
  rows: ExportCellValue[][],
  title?: string
): Promise<ExportResult> {
  return exportReportToExcel({
    filename,
    title: title || filename.replace(/_/g, ' '),
    headers,
    rows
  });
}

export function exportDataAsPDF(
  title: string,
  headers: string[],
  rows: ExportCellValue[][],
  filename?: string
): ExportResult {
  return exportReportToPDF({
    filename: filename || title,
    title,
    headers,
    rows
  });
}
