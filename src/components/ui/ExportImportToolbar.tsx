import React, { useState } from 'react';
import {
  Upload,
  FileText,
  FileSpreadsheet,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  X
} from 'lucide-react';
import {
  exportReportToExcel,
  exportReportToPDF,
  parseStructuredExcelFile,
  type ExportAuthContext,
  type ExportCellValue,
  type ExportSummaryMetric,
  type ParsedSpreadsheetResult,
  type ReportExportOptions
} from '../../services/exportImport';

export interface ExportButtonsProps {
  /** Report descriptor to build .xlsx and .pdf directly */
  report?: ReportExportOptions;
  /** Optional custom Excel handler (e.g., for multi-sheet workbooks) */
  onCustomExcel?: () => Promise<void> | void;
  /** Optional custom PDF handler */
  onCustomPdf?: () => Promise<void> | void;
  /** Optional toast callback */
  onToast?: (msg: string) => void;
  /** Visual size variant */
  size?: 'xs' | 'sm' | 'md';
  /** Optional compact full-width layout for report cards */
  fullWidth?: boolean;
  /** Optional labels */
  excelLabel?: string;
  pdfLabel?: string;
  /** Disable both buttons */
  disabled?: boolean;
}

/**
 * Consistent Export Excel (.xlsx) & Export PDF (.pdf) controls for every Flash Solar ERP module.
 */
export const ExportButtons: React.FC<ExportButtonsProps> = ({
  report,
  onCustomExcel,
  onCustomPdf,
  onToast,
  size = 'sm',
  fullWidth = false,
  excelLabel = 'Export Excel',
  pdfLabel = 'Export PDF',
  disabled = false
}) => {
  const [busyFormat, setBusyFormat] = useState<'excel' | 'pdf' | null>(null);

  const handleExcel = async () => {
    if (busyFormat || disabled) return;
    setBusyFormat('excel');
    try {
      if (onCustomExcel) {
        await onCustomExcel();
      } else if (report) {
        const res = await exportReportToExcel(report);
        if (res.ok) {
          onToast?.(`Downloaded Excel workbook (${res.filename}) with ${res.rowCount} record${res.rowCount === 1 ? '' : 's'}.`);
        } else {
          onToast?.(res.error || 'Unable to export Excel workbook.');
        }
      }
    } finally {
      setBusyFormat(null);
    }
  };

  const handlePdf = async () => {
    if (busyFormat || disabled) return;
    setBusyFormat('pdf');
    try {
      if (onCustomPdf) {
        await onCustomPdf();
      } else if (report) {
        const res = exportReportToPDF(report);
        if (res.ok) {
          onToast?.(`Downloaded PDF report (${res.filename}) with ${res.rowCount} record${res.rowCount === 1 ? '' : 's'}.`);
        } else {
          onToast?.(res.error || 'Unable to export PDF report.');
        }
      }
    } finally {
      setBusyFormat(null);
    }
  };

  const padClass =
    size === 'xs'
      ? 'px-2.5 py-1.5 text-[11px] rounded-lg'
      : size === 'md'
        ? 'px-4 py-2 text-xs rounded-xl'
        : 'px-3 py-1.5 text-xs rounded-lg';

  const iconClass = size === 'xs' ? 'w-3 h-3' : 'w-3.5 h-3.5';

  return (
    <div className={`inline-flex items-center gap-2 ${fullWidth ? 'w-full grid grid-cols-2' : 'flex-wrap'}`}>
      <button
        type="button"
        onClick={() => void handleExcel()}
        disabled={disabled || busyFormat !== null}
        title="Download formatted Microsoft Excel (.xlsx) workbook"
        className={`inline-flex items-center justify-center gap-1.5 font-bold bg-[#236B48] hover:bg-[#1b5438] text-white shadow-2xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${padClass}`}
      >
        {busyFormat === 'excel' ? (
          <Loader2 className={`${iconClass} animate-spin`} />
        ) : (
          <FileSpreadsheet className={iconClass} />
        )}
        <span>{busyFormat === 'excel' ? 'Generating...' : excelLabel}</span>
      </button>

      <button
        type="button"
        onClick={() => void handlePdf()}
        disabled={disabled || busyFormat !== null}
        title="Download branded multi-page PDF (.pdf) report"
        className={`inline-flex items-center justify-center gap-1.5 font-bold bg-[#20252B] dark:bg-[#E9A923] hover:bg-[#323a44] dark:hover:bg-[#F6C65B] text-white dark:text-[#20252B] shadow-2xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${padClass}`}
      >
        {busyFormat === 'pdf' ? (
          <Loader2 className={`${iconClass} animate-spin`} />
        ) : (
          <FileText className={iconClass} />
        )}
        <span>{busyFormat === 'pdf' ? 'Generating...' : pdfLabel}</span>
      </button>
    </div>
  );
};

interface ExportImportToolbarProps {
  title: string;
  subtitle?: string;
  filename: string;
  headers: string[];
  rows: ExportCellValue[][];
  filterSummary?: string;
  summaryMetrics?: ExportSummaryMetric[];
  auth?: ExportAuthContext;
  /** Optional handler to receive validated Excel (.xlsx) rows after user confirmation */
  onImportExcelRows?: (parsed: ParsedSpreadsheetResult) => void;
  onToast: (msg: string) => void;
}

/**
 * Full Export (Excel .xlsx + PDF .pdf) & Structured Excel (.xlsx) Import Toolbar with Preview Confirmation.
 */
export const ExportImportToolbar: React.FC<ExportImportToolbarProps> = ({
  title,
  subtitle,
  filename,
  headers,
  rows,
  filterSummary,
  summaryMetrics,
  auth,
  onImportExcelRows,
  onToast
}) => {
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [parsedPreview, setParsedPreview] = useState<{
    fileName: string;
    result: ParsedSpreadsheetResult;
  } | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImportError(null);
    setParsedPreview(null);
    setImporting(true);
    try {
      const parsed = await parseStructuredExcelFile(file);
      if (!parsed.ok) {
        setImportError(parsed.error || 'Could not parse Excel workbook.');
      } else {
        setParsedPreview({ fileName: file.name, result: parsed });
      }
    } finally {
      setImporting(false);
    }
  };

  const handleConfirmImport = () => {
    if (!parsedPreview) return;
    onImportExcelRows?.(parsedPreview.result);
    onToast(
      `Imported ${parsedPreview.result.totalRows} structured row${parsedPreview.result.totalRows === 1 ? '' : 's'} from "${parsedPreview.fileName}".`
    );
    setParsedPreview(null);
    setImportModalOpen(false);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <ExportButtons
        report={{
          filename,
          title,
          subtitle,
          headers,
          rows,
          filterSummary,
          summaryMetrics,
          auth
        }}
        onToast={onToast}
        size="sm"
      />

      {onImportExcelRows && (
        <button
          type="button"
          onClick={() => {
            setImportError(null);
            setParsedPreview(null);
            setImportModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-neutral-800 dark:text-slate-200 bg-neutral-100 dark:bg-[#1A2438] hover:bg-neutral-200 dark:hover:bg-slate-700 border border-neutral-300 dark:border-slate-700 rounded-lg transition-colors cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5 text-[#E9A923]" />
          <span>Import Excel</span>
        </button>
      )}

      {importModalOpen && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setImportModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#131B2B] rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-neutral-200 dark:border-slate-800 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-3 border-b border-neutral-200 dark:border-slate-800">
              <h3 className="font-outfit font-bold text-sm text-[#20252B] dark:text-slate-50">
                Import Structured Excel Workbook (.xlsx)
              </h3>
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="text-neutral-500 hover:text-black dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-neutral-600 dark:text-slate-300 leading-relaxed">
              Upload a structured Microsoft Excel (<strong>.xlsx</strong>) workbook to preview columns and confirm records before importing into this module. PDF files are formatted reports and are not accepted as structured tabular imports.
            </p>

            {importError && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{importError}</span>
              </div>
            )}

            <div className="border-2 border-dashed border-neutral-300 dark:border-slate-700 rounded-xl p-6 text-center space-y-3 bg-neutral-50 dark:bg-[#1A2438]/50">
              <FileSpreadsheet className="w-8 h-8 text-[#236B48] dark:text-emerald-400 mx-auto" />
              <div>
                <span className="font-bold text-neutral-800 dark:text-slate-100 block">
                  Select an Excel (.xlsx) workbook
                </span>
                <span className="text-[11px] text-neutral-500 dark:text-slate-400">
                  Supports Flash Solar ERP Excel exports and standard .xlsx tables
                </span>
              </div>
              <label className="inline-block px-4 py-2 rounded-lg bg-[#E9A923] text-[#20252B] font-bold cursor-pointer hover:bg-[#F6C65B]">
                <span>{importing ? 'Reading Workbook...' : 'Choose .xlsx File'}</span>
                <input
                  type="file"
                  accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  onChange={(e) => void handleFileUpload(e)}
                  disabled={importing}
                  className="hidden"
                />
              </label>
            </div>

            {parsedPreview && (
              <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2">
                <div className="flex items-center gap-2 font-bold text-[#236B48] dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    Verified {parsedPreview.result.totalRows} rows across {parsedPreview.result.headers.length} columns ({parsedPreview.fileName})
                  </span>
                </div>
                <div className="text-[11px] text-neutral-600 dark:text-slate-300">
                  Detected Columns: <span className="font-mono">{parsedPreview.result.headers.slice(0, 8).join(', ')}{parsedPreview.result.headers.length > 8 ? ' ...' : ''}</span>
                </div>
              </div>
            )}

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-neutral-200 dark:bg-slate-700 text-neutral-800 dark:text-slate-200 font-semibold"
              >
                Cancel
              </button>
              {parsedPreview && (
                <button
                  type="button"
                  onClick={handleConfirmImport}
                  className="px-4 py-2 rounded-lg bg-[#236B48] hover:bg-[#1b5438] text-white font-bold"
                >
                  Confirm &amp; Import {parsedPreview.result.totalRows} Rows
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
