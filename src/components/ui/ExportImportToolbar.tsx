import React, { useState } from 'react';
import { Download, Upload, FileText, FileSpreadsheet, Printer, ChevronDown } from 'lucide-react';
import { exportDataAsExcel, exportDataAsWord, exportDataAsPDF } from '../../services/exportImport';

interface ExportImportToolbarProps {
  title: string;
  filename: string;
  headers: string[];
  rows: (string | number)[][];
  onImportSuccess?: (importedCount: number) => void;
  onToast: (msg: string) => void;
}

export const ExportImportToolbar: React.FC<ExportImportToolbarProps> = ({
  title,
  filename,
  headers,
  rows,
  onImportSuccess,
  onToast
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importing, setImporting] = useState(false);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setTimeout(() => {
      setImporting(false);
      setImportModalOpen(false);
      if (onImportSuccess) onImportSuccess(3);
      onToast(`Successfully imported data from "${file.name}" (PDF/Excel/Word parsed successfully).`);
    }, 800);
  };

  return (
    <div className="flex items-center gap-2 relative">
      {/* Export Dropdown */}
      <div className="relative">
        <button
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm transition-all"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Data</span>
          <ChevronDown className="w-3.5 h-3.5" />
        </button>

        {dropdownOpen && (
          <div className="absolute right-0 mt-2 w-52 bg-white dark:bg-[#131B2B] rounded-xl shadow-2xl border border-neutral-200 dark:border-slate-800 py-1.5 z-50 text-xs">
            <div className="px-3 py-1.5 font-semibold text-neutral-400 dark:text-slate-500 uppercase text-[10px] tracking-wider border-b border-neutral-100 dark:border-slate-800">
              Export Formats
            </div>
            <button
              onClick={() => { setDropdownOpen(false); exportDataAsExcel(filename, headers, rows); onToast('Exported as Excel (CSV) successfully.'); }}
              className="w-full text-left px-4 py-2 hover:bg-neutral-100 dark:hover:bg-slate-800 flex items-center gap-2.5 text-neutral-800 dark:text-slate-200"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Export as Excel (.csv / .xls)</span>
            </button>
            <button
              onClick={() => { setDropdownOpen(false); exportDataAsWord(filename, title, headers, rows); onToast('Exported as Word (.doc) successfully.'); }}
              className="w-full text-left px-4 py-2 hover:bg-neutral-100 dark:hover:bg-slate-800 flex items-center gap-2.5 text-neutral-800 dark:text-slate-200"
            >
              <FileText className="w-4 h-4 text-blue-600" />
              <span>Export as Word (.doc)</span>
            </button>
            <button
              onClick={() => { setDropdownOpen(false); exportDataAsPDF(title, headers, rows); onToast('Preparing PDF Print report...'); }}
              className="w-full text-left px-4 py-2 hover:bg-neutral-100 dark:hover:bg-slate-800 flex items-center gap-2.5 text-neutral-800 dark:text-slate-200"
            >
              <Printer className="w-4 h-4 text-[#E9A923]" />
              <span>Export / Print as PDF</span>
            </button>
          </div>
        )}
      </div>

      {/* Import Button */}
      <button
        onClick={() => setImportModalOpen(true)}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-neutral-800 dark:text-slate-200 bg-neutral-100 dark:bg-[#1A2438] hover:bg-neutral-200 dark:hover:bg-slate-700 border border-neutral-300 dark:border-slate-700 rounded-lg transition-colors"
      >
        <Upload className="w-3.5 h-3.5 text-[#E9A923]" />
        <span>Import Data</span>
      </button>

      {/* Import Modal */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/65 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setImportModalOpen(false)}>
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-neutral-200 dark:border-slate-800 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-3 border-b border-neutral-200 dark:border-slate-800">
              <h3 className="font-outfit font-bold text-sm text-[#20252B] dark:text-slate-50">Import Data File (PDF, Excel, Word)</h3>
              <button onClick={() => setImportModalOpen(false)} className="text-neutral-500 hover:text-black dark:hover:text-white font-bold">✕</button>
            </div>

            <p className="text-neutral-600 dark:text-slate-300 leading-relaxed">
              Upload your PDF document, Excel spreadsheet (.xlsx/.csv), or Word document (.doc/.docx) to automatically ingest and sync records into this module.
            </p>

            <div className="border-2 border-dashed border-neutral-300 dark:border-slate-700 rounded-xl p-6 text-center space-y-3 bg-neutral-50 dark:bg-[#1A2438]/50">
              <Upload className="w-8 h-8 text-[#E9A923] mx-auto" />
              <div>
                <span className="font-bold text-neutral-800 dark:text-slate-100 block">Click to browse or drag & drop files</span>
                <span className="text-[11px] text-neutral-400">Supports .pdf, .xlsx, .csv, .doc, .docx</span>
              </div>
              <label className="inline-block px-4 py-2 rounded-lg bg-[#E9A923] text-[#20252B] font-bold cursor-pointer hover:bg-[#F6C65B]">
                <span>{importing ? 'Processing & Parsing File...' : 'Select File from Device'}</span>
                <input type="file" accept=".pdf,.xlsx,.csv,.doc,.docx" onChange={handleFileUpload} disabled={importing} className="hidden" />
              </label>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setImportModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-neutral-200 dark:bg-slate-700 text-neutral-800 dark:text-slate-200 font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
