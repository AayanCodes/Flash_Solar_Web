import React, { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  Plus,
  Search,
  Download,
  Printer,
  Edit2,
  Eye,
  Trash2,
  Copy,
  CheckCircle2,
  Clock,
  AlertTriangle,
  IndianRupee,
  Settings,
  X,
  Upload,
  Lock,
  Unlock,
  History,
  Save,
  CreditCard,
  ArrowLeft,
  ShieldCheck
} from 'lucide-react';
import type {
  DocumentSuiteSettings,
  InvoiceDiscountType,
  InvoiceGstMode,
  InvoiceLineItem,
  InvoicePaymentStatus,
  InvoiceRecord,
  InvoiceType,
  PaymentMethod
} from '../../../types/documents';
import {
  calculateInvoiceTotals,
  formatDisplayDate,
  formatINR,
  INDIAN_STATES_AND_UTS,
  SOLAR_WORK_UNITS,
  STANDARD_GST_RATES
} from '../../../services/documentMath';
import { documentService } from '../../../services/documentService';
import {
  downloadInvoicePdf,
  printInvoicePdf
} from '../../../services/documentPdfGenerator';
import { InvoicePreviewSheet } from './InvoicePreviewSheet';
import { ExportButtons } from '../../ui/ExportImportToolbar';
import type { ExportAuthContext, ReportExportOptions } from '../../../services/exportImport';

interface InvoiceManagementModuleProps {
  managerName: string;
  managerEmail: string;
  managerRole: string;
  onToast: (msg: string) => void;
}

const PAYMENT_METHODS: PaymentMethod[] = [
  'Bank Transfer (NEFT/RTGS)',
  'IMPS',
  'UPI',
  'Cheque',
  'Cash',
  'Demand Draft'
];

function createBlankInvoice(settings: DocumentSuiteSettings, actorName: string): InvoiceRecord {
  const today = new Date().toISOString().slice(0, 10);
  const dueDateObj = new Date();
  dueDateObj.setDate(dueDateObj.getDate() + 15);
  const dueDate = dueDateObj.toISOString().slice(0, 10);
  const nextNumber = documentService.generateNextInvoiceNumber();

  return {
    id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    invoice_number: nextNumber,
    invoice_date: today,
    due_date: dueDate,
    invoice_type: 'Work Invoice',
    document_status: 'Draft',
    payment_status: 'Unpaid',
    company: { ...settings.company },
    // GST is OFF by default and requires explicit admin confirmation before applying
    gst_applicable: false,
    gst_confirmed_by_admin: false,
    gst_mode: 'intra_state',
    gst_rate: 18,
    place_of_supply: 'Uttar Pradesh',
    payment_terms: settings.default_invoice_payment_terms || 'Net 15 Days from Invoice Date',
    client: {
      company_name: '',
      contact_person: '',
      phone: '',
      email: '',
      billing_address: '',
      gstin: '',
      state: 'Uttar Pradesh'
    },
    project: {
      project_name: '',
      project_location: '',
      project_capacity: '',
      total_modules: '',
      work_description: ''
    },
    items: [
      {
        id: `item_${Date.now()}_1`,
        serial_no: 1,
        description: '',
        quantity: 1,
        unit: 'kWp',
        rate: 0,
        amount: 0
      }
    ],
    discount_type: 'flat',
    discount_value: 0,
    subtotal: 0,
    discount_amount: 0,
    taxable_amount: 0,
    cgst_rate: 0,
    sgst_rate: 0,
    igst_rate: 0,
    cgst_amount: 0,
    sgst_amount: 0,
    igst_amount: 0,
    total_gst_amount: 0,
    grand_total: 0,
    amount_paid: 0,
    balance_due: 0,
    amount_in_words: 'Rupees Zero Only',
    notes: settings.default_invoice_notes || '',
    payments: [],
    history: [],
    revision_number: 1,
    created_by: actorName,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
}

export const InvoiceManagementModule: React.FC<InvoiceManagementModuleProps> = ({
  managerName,
  managerEmail,
  managerRole,
  onToast
}) => {
  const [refreshTick, setRefreshTick] = useState(0);
  const [viewMode, setViewMode] = useState<'dashboard' | 'editor'>('dashboard');
  const [editorSubView, setEditorSubView] = useState<'split' | 'form' | 'preview'>('split');

  // Dashboard filters
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'All' | InvoicePaymentStatus>('All');
  const [docStatusFilter, setDocStatusFilter] = useState<'All' | 'Draft' | 'Finalized'>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | InvoiceType>('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Editor state
  const [draft, setDraft] = useState<InvoiceRecord | null>(null);
  const [isExistingFinalized, setIsExistingFinalized] = useState(false);
  const [revisionUnlocked, setRevisionUnlocked] = useState(false);
  const [revisionReason, setRevisionReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isBusyPdf, setIsBusyPdf] = useState(false);
  const [uploadingAsset, setUploadingAsset] = useState<'logo' | 'signature' | null>(null);

  // Modals
  const [previewModalInvoice, setPreviewModalInvoice] = useState<InvoiceRecord | null>(null);
  const [paymentModalInvoice, setPaymentModalInvoice] = useState<InvoiceRecord | null>(null);
  const [historyModalInvoice, setHistoryModalInvoice] = useState<InvoiceRecord | null>(null);
  const [deleteConfirmInvoice, setDeleteConfirmInvoice] = useState<InvoiceRecord | null>(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settingsForm, setSettingsForm] = useState<DocumentSuiteSettings>(() =>
    documentService.getSettings()
  );

  // Payment modal inputs
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Bank Transfer (NEFT/RTGS)');
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [payError, setPayError] = useState<string | null>(null);

  useEffect(() => {
    const unsubLocal = documentService.subscribe(() => setRefreshTick(t => t + 1));
    const unsubCloud = documentService.connectManagerCloudSync();
    return () => {
      unsubLocal();
      unsubCloud();
    };
  }, []);

  const invoices = useMemo(() => {
    void refreshTick;
    return documentService.getInvoices();
  }, [refreshTick]);

  const settings = useMemo(() => {
    void refreshTick;
    return documentService.getSettings();
  }, [refreshTick]);

  // Dashboard KPI calculations (100% live from saved invoices)
  const kpis = useMemo(() => {
    const totalInvoices = invoices.length;
    const paidInvoices = invoices.filter(i => i.payment_status === 'Paid').length;
    const unpaidInvoices = invoices.filter(i => i.payment_status === 'Unpaid').length;
    const partialInvoices = invoices.filter(i => i.payment_status === 'Partially Paid').length;
    const totalAmount = invoices.reduce((s, i) => s + (Number(i.grand_total) || 0), 0);
    const pendingAmount = invoices.reduce((s, i) => s + (Number(i.balance_due) || 0), 0);
    return {
      totalInvoices,
      paidInvoices,
      unpaidInvoices,
      partialInvoices,
      totalAmount,
      pendingAmount
    };
  }, [invoices]);

  // Filtered invoices
  const filteredInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return invoices.filter(inv => {
      if (paymentFilter !== 'All' && inv.payment_status !== paymentFilter) return false;
      if (docStatusFilter !== 'All' && inv.document_status !== docStatusFilter) return false;
      if (typeFilter !== 'All' && inv.invoice_type !== typeFilter) return false;
      if (dateFrom && inv.invoice_date < dateFrom) return false;
      if (dateTo && inv.invoice_date > dateTo) return false;
      if (q) {
        const hay = [
          inv.invoice_number,
          inv.client.company_name,
          inv.client.contact_person,
          inv.client.gstin,
          inv.project.project_name,
          inv.project.project_location,
          inv.invoice_type
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [invoices, searchQuery, paymentFilter, docStatusFilter, typeFilter, dateFrom, dateTo]);

  // Live calculation for active draft
  const draftCalc = useMemo(() => {
    if (!draft) return null;
    return calculateInvoiceTotals({
      items: draft.items,
      discount_type: draft.discount_type,
      discount_value: draft.discount_value,
      gst_applicable: draft.gst_applicable,
      gst_confirmed_by_admin: draft.gst_confirmed_by_admin,
      gst_mode: draft.gst_mode,
      gst_rate: draft.gst_rate,
      payments: draft.payments
    });
  }, [draft]);

  const isLockedReadOnly = isExistingFinalized && !revisionUnlocked;

  const openCreateNew = () => {
    const fresh = createBlankInvoice(documentService.getSettings(), managerName);
    setDraft(fresh);
    setIsExistingFinalized(false);
    setRevisionUnlocked(false);
    setRevisionReason('');
    setFormError(null);
    setEditorSubView('split');
    setViewMode('editor');
  };

  const openEditInvoice = (inv: InvoiceRecord) => {
    setDraft(JSON.parse(JSON.stringify(inv)) as InvoiceRecord);
    setIsExistingFinalized(inv.document_status === 'Finalized');
    setRevisionUnlocked(false);
    setRevisionReason('');
    setFormError(null);
    setEditorSubView('split');
    setViewMode('editor');
  };

  const handleSaveDraftOrFinalize = (targetStatus: 'Draft' | 'Finalized') => {
    if (!draft) return;
    setFormError(null);

    if (isExistingFinalized && !revisionUnlocked) {
      setFormError('Unlock revision first before modifying a finalized invoice.');
      return;
    }
    if (isExistingFinalized && revisionUnlocked && !revisionReason.trim()) {
      setFormError('Please enter a brief revision reason for audit history.');
      return;
    }

    const toSave: InvoiceRecord = {
      ...draft,
      document_status: isExistingFinalized ? 'Finalized' : targetStatus
    };

    const res = documentService.saveInvoice(toSave, managerName, managerEmail, {
      allowFinalizedRevision: isExistingFinalized && revisionUnlocked,
      revisionReason: revisionReason.trim()
    });

    if (!res.ok) {
      setFormError(res.error);
      return;
    }

    setDraft(res.record);
    setIsExistingFinalized(res.record.document_status === 'Finalized');
    setRevisionUnlocked(false);
    setRevisionReason('');
    onToast(
      targetStatus === 'Finalized'
        ? `Invoice ${res.record.invoice_number} finalized and saved securely.`
        : `Invoice ${res.record.invoice_number} saved as Draft.`
    );
  };

  const handleDuplicate = (source: InvoiceRecord) => {
    const dup = documentService.duplicateInvoice(source, managerName, managerEmail);
    onToast(`Duplicated ${source.invoice_number} as new Draft ${dup.invoice_number}.`);
    openEditInvoice(dup);
  };

  const handleDownloadPdf = async (inv: InvoiceRecord) => {
    setIsBusyPdf(true);
    try {
      const file = await downloadInvoicePdf(inv);
      onToast(`Downloaded ${file}`);
    } catch (err) {
      onToast(`PDF generation error: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setIsBusyPdf(false);
    }
  };

  const handlePrintPdf = async (inv: InvoiceRecord) => {
    setIsBusyPdf(true);
    try {
      await printInvoicePdf(inv);
    } catch (err) {
      onToast(`Print error: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setIsBusyPdf(false);
    }
  };

  const handleBrandUpload = async (
    file: File | undefined,
    kind: 'logo' | 'signature',
    target: 'draft' | 'settings'
  ) => {
    if (!file) return;
    setUploadingAsset(kind);
    try {
      const url = await documentService.uploadBrandAsset(file, kind);
      if (target === 'draft' && draft) {
        setDraft({
          ...draft,
          company: {
            ...draft.company,
            [kind === 'logo' ? 'logo_url' : 'signature_url']: url
          }
        });
      } else {
        setSettingsForm(prev => ({
          ...prev,
          company: {
            ...prev.company,
            [kind === 'logo' ? 'logo_url' : 'signature_url']: url
          }
        }));
      }
      onToast(`${kind === 'logo' ? 'Company logo' : 'Authorised signature'} uploaded.`);
    } catch (err) {
      onToast(`Upload failed: ${err instanceof Error ? err.message : 'Invalid image'}`);
    } finally {
      setUploadingAsset(null);
    }
  };

  const openPaymentModal = (inv: InvoiceRecord) => {
    setPaymentModalInvoice(inv);
    setPayDate(new Date().toISOString().slice(0, 10));
    setPayAmount(inv.balance_due > 0 ? String(inv.balance_due) : '');
    setPayMethod('Bank Transfer (NEFT/RTGS)');
    setPayRef('');
    setPayNotes('');
    setPayError(null);
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalInvoice) return;
    setPayError(null);
    const res = documentService.recordInvoicePayment(
      paymentModalInvoice.id,
      {
        payment_date: payDate,
        amount: Number(payAmount),
        method: payMethod,
        reference: payRef,
        notes: payNotes
      },
      managerName,
      managerEmail
    );
    if (!res.ok) {
      setPayError(res.error);
      return;
    }
    setPaymentModalInvoice(res.record);
    if (draft && draft.id === res.record.id) {
      setDraft(res.record);
    }
    setPayAmount(res.record.balance_due > 0 ? String(res.record.balance_due) : '');
    setPayRef('');
    setPayNotes('');
    onToast(
      `Payment recorded for ${res.record.invoice_number}. Status: ${res.record.payment_status}.`
    );
  };

  const handleAddLineItem = () => {
    if (!draft || isLockedReadOnly) return;
    const nextItem: InvoiceLineItem = {
      id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      serial_no: draft.items.length + 1,
      description: '',
      quantity: 1,
      unit: 'kWp',
      rate: 0,
      amount: 0
    };
    setDraft({ ...draft, items: [...draft.items, nextItem] });
  };

  const handleUpdateLineItem = (
    idx: number,
    patch: Partial<InvoiceLineItem>
  ) => {
    if (!draft || isLockedReadOnly) return;
    const next = draft.items.map((row, i) => {
      if (i !== idx) return row;
      const merged = { ...row, ...patch };
      const q = Math.max(0, Number(merged.quantity) || 0);
      const r = Math.max(0, Number(merged.rate) || 0);
      return { ...merged, amount: Math.round((q * r + Number.EPSILON) * 100) / 100 };
    });
    setDraft({ ...draft, items: next });
  };

  const handleRemoveLineItem = (idx: number) => {
    if (!draft || isLockedReadOnly || draft.items.length <= 1) return;
    const next = draft.items
      .filter((_, i) => i !== idx)
      .map((row, i) => ({ ...row, serial_no: i + 1 }));
    setDraft({ ...draft, items: next });
  };

  const exportAuth: ExportAuthContext = {
    actorName: managerName,
    actorEmail: managerEmail,
    role: managerRole,
    allowed: true
  };

  const buildInvoiceRegisterReport = (): ReportExportOptions => ({
    filename: 'FlashSolar_Invoice_Register',
    title: 'Corporate Invoice & Receivables Register',
    subtitle: 'Flash Solar Technology Projects Private Limited (OPC)',
    sheetName: 'Invoices',
    filterSummary: `${filteredInvoices.length} invoices (${paymentFilter} · ${typeFilter})`,
    summaryMetrics: [
      { label: 'Invoices', value: String(filteredInvoices.length) },
      {
        label: 'Total Billed',
        value: `INR ${filteredInvoices.reduce((s, i) => s + i.grand_total, 0).toLocaleString('en-IN')}`
      },
      {
        label: 'Pending Balance',
        value: `INR ${filteredInvoices.reduce((s, i) => s + i.balance_due, 0).toLocaleString('en-IN')}`
      }
    ],
    headers: [
      'Invoice No.',
      'Date',
      'Due Date',
      'Type',
      'Client Name',
      'Project Name',
      'Taxable (INR)',
      'GST (INR)',
      'Grand Total (INR)',
      'Paid (INR)',
      'Balance Due (INR)',
      'Doc Status',
      'Payment Status'
    ],
    rows: filteredInvoices.map(i => [
      i.invoice_number,
      i.invoice_date,
      i.due_date,
      i.invoice_type,
      i.client.company_name,
      i.project.project_name,
      i.taxable_amount,
      i.total_gst_amount,
      i.grand_total,
      i.amount_paid,
      i.balance_due,
      i.document_status,
      i.payment_status
    ]),
    auth: exportAuth
  });

  // =========================================================================
  // RENDER: INVOICE EDITOR + LIVE A4 PREVIEW
  // =========================================================================
  if (viewMode === 'editor' && draft && draftCalc) {
    const duplicateNumWarning = documentService.isInvoiceNumberDuplicate(
      draft.invoice_number,
      draft.id
    );

    return (
      <div className="space-y-5">
        {/* Sticky Editor Toolbar */}
        <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setViewMode('dashboard')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Invoices</span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#0F172A] dark:text-white truncate font-mono">
                  {draft.invoice_number || 'New Invoice'}
                </h2>
                <span
                  className={`text-[11px] font-semibold ${
                    draft.document_status === 'Finalized'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  · {draft.document_status}
                </span>
                {draft.revision_number > 1 && (
                  <span className="text-[11px] text-slate-500">· Rev {draft.revision_number}</span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {draft.client.company_name || 'Enter client and work details below'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Layout toggle */}
            <div className="hidden xl:flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-xs">
              {(['form', 'split', 'preview'] as const).map(mode => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setEditorSubView(mode)}
                  className={`px-2.5 py-1.5 rounded-md font-medium capitalize transition-colors cursor-pointer ${
                    editorSubView === mode
                      ? 'bg-white dark:bg-slate-700 text-[#0F172A] dark:text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {mode === 'split' ? 'Split View' : mode}
                </button>
              ))}
            </div>
            <div className="flex xl:hidden items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setEditorSubView('form')}
                className={`px-2.5 py-1.5 rounded-md font-medium cursor-pointer ${
                  editorSubView !== 'preview'
                    ? 'bg-white dark:bg-slate-700 text-[#0F172A] dark:text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Edit Form
              </button>
              <button
                type="button"
                onClick={() => setEditorSubView('preview')}
                className={`px-2.5 py-1.5 rounded-md font-medium cursor-pointer ${
                  editorSubView === 'preview'
                    ? 'bg-white dark:bg-slate-700 text-[#0F172A] dark:text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Live Preview
              </button>
            </div>

            {draft.history.length > 0 && (
              <button
                type="button"
                onClick={() => setHistoryModalInvoice(draft)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <History className="w-3.5 h-3.5" />
                <span>History ({draft.history.length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handlePrintPdf(draft)}
              disabled={isBusyPdf}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>

            <button
              type="button"
              onClick={() => handleDownloadPdf(draft)}
              disabled={isBusyPdf}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#328E9F] hover:bg-[#287887] rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isBusyPdf ? 'Generating...' : 'Download PDF'}</span>
            </button>

            {!isExistingFinalized ? (
              <>
                <button
                  type="button"
                  onClick={() => handleSaveDraftOrFinalize('Draft')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F172A] bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Draft</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveDraftOrFinalize('Finalized')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Finalize Invoice</span>
                </button>
              </>
            ) : revisionUnlocked ? (
              <button
                type="button"
                onClick={() => handleSaveDraftOrFinalize('Finalized')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Audited Revision</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openPaymentModal(draft)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Record Payment</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicate(draft)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Duplicate</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Finalized Invoice Protection Banner */}
        {isExistingFinalized && (
          <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-emerald-900 dark:text-emerald-200">
              {revisionUnlocked ? (
                <Unlock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <Lock className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-bold">
                  {revisionUnlocked
                    ? 'Audited Revision Mode Active — Changes will increment Revision Number and log to History'
                    : 'Finalized Invoice Protected — Read-Only Financial Record'}
                </p>
                <p className="mt-0.5 text-emerald-800/80 dark:text-emerald-300/80">
                  Finalized invoices are never silently overwritten. You can record payments, download PDF, duplicate into a new invoice, or unlock an audited revision.
                </p>
              </div>
            </div>
            {!revisionUnlocked ? (
              <button
                type="button"
                onClick={() => setRevisionUnlocked(true)}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg cursor-pointer"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>Unlock Revision</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <input
                  type="text"
                  value={revisionReason}
                  onChange={e => setRevisionReason(e.target.value)}
                  placeholder="Revision reason (required)..."
                  className="flex-1 sm:w-64 px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-amber-300 rounded-lg text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    setRevisionUnlocked(false);
                    setRevisionReason('');
                  }}
                  className="px-2.5 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        )}

        {formError && (
          <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl p-3.5 flex items-center gap-2 text-xs font-medium text-red-700 dark:text-red-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Main Split Workspace */}
        <div
          className={`grid gap-6 items-start ${
            editorSubView === 'split' ? 'grid-cols-1 xl:grid-cols-12' : 'grid-cols-1'
          }`}
        >
          {/* LEFT: Editable Form */}
          {editorSubView !== 'preview' && (
            <div
              className={`${
                editorSubView === 'split' ? 'xl:col-span-6' : 'max-w-5xl mx-auto w-full'
              } space-y-5`}
            >
              {/* 1. Invoice Information */}
              <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2.5">
                  1. Invoice Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Invoice Number *
                    </label>
                    <input
                      type="text"
                      disabled={isLockedReadOnly}
                      value={draft.invoice_number}
                      onChange={e => setDraft({ ...draft, invoice_number: e.target.value })}
                      className={`w-full px-3 py-2 rounded-lg border bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono ${
                        duplicateNumWarning
                          ? 'border-red-500'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    />
                    {duplicateNumWarning && (
                      <p className="mt-1 text-[11px] text-red-600 font-medium">
                        Duplicate invoice number already exists.
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Invoice Type *
                    </label>
                    <select
                      disabled={isLockedReadOnly}
                      value={draft.invoice_type}
                      onChange={e =>
                        setDraft({ ...draft, invoice_type: e.target.value as InvoiceType })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    >
                      <option value="Work Invoice">Work Invoice</option>
                      <option value="Tax Invoice">Tax Invoice</option>
                      <option value="Proforma Invoice">Proforma Invoice</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Invoice Date *
                    </label>
                    <input
                      type="date"
                      disabled={isLockedReadOnly}
                      value={draft.invoice_date}
                      onChange={e => setDraft({ ...draft, invoice_date: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Due Date
                    </label>
                    <input
                      type="date"
                      disabled={isLockedReadOnly}
                      value={draft.due_date}
                      onChange={e => setDraft({ ...draft, due_date: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Place of Supply
                    </label>
                    <select
                      disabled={isLockedReadOnly}
                      value={draft.place_of_supply}
                      onChange={e => setDraft({ ...draft, place_of_supply: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    >
                      {INDIAN_STATES_AND_UTS.map(st => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Payment Terms
                    </label>
                    <input
                      type="text"
                      disabled={isLockedReadOnly}
                      value={draft.payment_terms}
                      onChange={e => setDraft({ ...draft, payment_terms: e.target.value })}
                      placeholder="e.g., Net 15 Days / Against Milestone"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Company Details (Pre-filled & Editable + Logo/Signature Upload) */}
              <details className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-xl p-5 group">
                <summary className="text-sm font-bold text-[#0F172A] dark:text-white cursor-pointer flex items-center justify-between list-none">
                  <span>2. Company Details, Logo &amp; Authorised Signature (Pre-filled)</span>
                  <span className="text-xs font-medium text-[#15803D]">Expand / Edit</span>
                </summary>
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3.5 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Company Name
                      </label>
                      <input
                        type="text"
                        disabled={isLockedReadOnly}
                        value={draft.company.company_name}
                        onChange={e =>
                          setDraft({
                            ...draft,
                            company: { ...draft.company, company_name: e.target.value }
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">CIN</label>
                      <input
                        type="text"
                        disabled={isLockedReadOnly}
                        value={draft.company.cin}
                        onChange={e =>
                          setDraft({ ...draft, company: { ...draft.company, cin: e.target.value } })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">GSTIN</label>
                      <input
                        type="text"
                        disabled={isLockedReadOnly}
                        value={draft.company.gstin}
                        onChange={e =>
                          setDraft({ ...draft, company: { ...draft.company, gstin: e.target.value } })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Phone</label>
                      <input
                        type="text"
                        disabled={isLockedReadOnly}
                        value={draft.company.phone}
                        onChange={e =>
                          setDraft({ ...draft, company: { ...draft.company, phone: e.target.value } })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Email</label>
                      <input
                        type="email"
                        disabled={isLockedReadOnly}
                        value={draft.company.email}
                        onChange={e =>
                          setDraft({ ...draft, company: { ...draft.company, email: e.target.value } })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Registered Office Address
                      </label>
                      <textarea
                        rows={2}
                        disabled={isLockedReadOnly}
                        value={draft.company.address}
                        onChange={e =>
                          setDraft({ ...draft, company: { ...draft.company, address: e.target.value } })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Authorised Signatory Name
                      </label>
                      <input
                        type="text"
                        disabled={isLockedReadOnly}
                        value={draft.company.signatory_name}
                        onChange={e =>
                          setDraft({
                            ...draft,
                            company: { ...draft.company, signatory_name: e.target.value }
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Signatory Designation
                      </label>
                      <input
                        type="text"
                        disabled={isLockedReadOnly}
                        value={draft.company.signatory_designation}
                        onChange={e =>
                          setDraft({
                            ...draft,
                            company: { ...draft.company, signatory_designation: e.target.value }
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Logo & Signature Uploaders */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <div className="p-3 border border-slate-200 dark:border-slate-700 rounded-lg space-y-2">
                      <p className="font-semibold text-slate-700 dark:text-slate-200">Company Logo</p>
                      {draft.company.logo_url && (
                        <img
                          src={draft.company.logo_url}
                          alt="Logo preview"
                          className="h-10 object-contain"
                        />
                      )}
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-md cursor-pointer font-medium">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingAsset === 'logo' ? 'Uploading...' : 'Upload Logo'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          disabled={isLockedReadOnly}
                          className="hidden"
                          onChange={e => handleBrandUpload(e.target.files?.[0], 'logo', 'draft')}
                        />
                      </label>
                    </div>
                    <div className="p-3 border border-slate-200 dark:border-slate-700 rounded-lg space-y-2">
                      <p className="font-semibold text-slate-700 dark:text-slate-200">Company Signature</p>
                      {draft.company.signature_url ? (
                        <img
                          src={draft.company.signature_url}
                          alt="Signature preview"
                          className="h-10 object-contain"
                        />
                      ) : (
                        <p className="text-[11px] text-slate-400">No signature image uploaded yet</p>
                      )}
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-md cursor-pointer font-medium">
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {uploadingAsset === 'signature' ? 'Uploading...' : 'Upload Signature'}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          disabled={isLockedReadOnly}
                          className="hidden"
                          onChange={e => handleBrandUpload(e.target.files?.[0], 'signature', 'draft')}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </details>

              {/* 3. Client Information */}
              <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-xl p-5 space-y-3.5">
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2.5">
                  3. Client Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Client / Company Name *
                    </label>
                    <input
                      type="text"
                      disabled={isLockedReadOnly}
                      value={draft.client.company_name}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          client: { ...draft.client, company_name: e.target.value }
                        })
                      }
                      placeholder="e.g., ANSCO SYSTEM PVT. LTD."
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Contact Person
                    </label>
                    <input
                      type="text"
                      disabled={isLockedReadOnly}
                      value={draft.client.contact_person}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          client: { ...draft.client, contact_person: e.target.value }
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      disabled={isLockedReadOnly}
                      value={draft.client.phone}
                      onChange={e =>
                        setDraft({ ...draft, client: { ...draft.client, phone: e.target.value } })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      disabled={isLockedReadOnly}
                      value={draft.client.email}
                      onChange={e =>
                        setDraft({ ...draft, client: { ...draft.client, email: e.target.value } })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Client GSTIN
                    </label>
                    <input
                      type="text"
                      disabled={isLockedReadOnly}
                      value={draft.client.gstin}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          client: { ...draft.client, gstin: e.target.value.toUpperCase() }
                        })
                      }
                      placeholder="15-digit GSTIN (optional)"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      State
                    </label>
                    <select
                      disabled={isLockedReadOnly}
                      value={draft.client.state}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          client: { ...draft.client, state: e.target.value },
                          place_of_supply: e.target.value
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    >
                      {INDIAN_STATES_AND_UTS.map(st => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Billing Address
                    </label>
                    <textarea
                      rows={2}
                      disabled={isLockedReadOnly}
                      value={draft.client.billing_address}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          client: { ...draft.client, billing_address: e.target.value }
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              {/* 4. Project Information */}
              <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-xl p-5 space-y-3.5">
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2.5">
                  4. Project Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Project Name
                    </label>
                    <input
                      type="text"
                      disabled={isLockedReadOnly}
                      value={draft.project.project_name}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          project: { ...draft.project, project_name: e.target.value }
                        })
                      }
                      placeholder="e.g., Honda Cars India Ltd Rooftop Solar"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Project Location
                    </label>
                    <input
                      type="text"
                      disabled={isLockedReadOnly}
                      value={draft.project.project_location}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          project: { ...draft.project, project_location: e.target.value }
                        })
                      }
                      placeholder="e.g., Tapukhera, Rajasthan"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Project Capacity
                    </label>
                    <input
                      type="text"
                      disabled={isLockedReadOnly}
                      value={draft.project.project_capacity}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          project: { ...draft.project, project_capacity: e.target.value }
                        })
                      }
                      placeholder="e.g., 1808.82 kWp / 6 MWp"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Total Modules
                    </label>
                    <input
                      type="text"
                      disabled={isLockedReadOnly}
                      value={draft.project.total_modules}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          project: { ...draft.project, total_modules: e.target.value }
                        })
                      }
                      placeholder="e.g., 3,280 Nos."
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Work Description Summary
                    </label>
                    <input
                      type="text"
                      disabled={isLockedReadOnly}
                      value={draft.project.work_description}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          project: { ...draft.project, work_description: e.target.value }
                        })
                      }
                      placeholder="e.g., Module Mounting, Inverter/ACDB, AC/DC Cabling, Earthing & Walkway Installation"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              {/* 5. Dynamic Work Items Table */}
              <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-xl p-5 space-y-3.5">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                  <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                    5. Dynamic Work Items ({draft.items.length})
                  </h3>
                  {!isLockedReadOnly && (
                    <button
                      type="button"
                      onClick={handleAddLineItem}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Item Row</span>
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  {draft.items.map((row, idx) => (
                    <div
                      key={row.id}
                      className="p-3 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-lg space-y-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-slate-500">Item #{idx + 1}</span>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-[#15803D] tabular-nums">
                            {formatINR(row.amount)}
                          </span>
                          {!isLockedReadOnly && draft.items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveLineItem(idx)}
                              aria-label="Remove item row"
                              className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div>
                        <input
                          type="text"
                          disabled={isLockedReadOnly}
                          value={row.description}
                          onChange={e =>
                            handleUpdateLineItem(idx, { description: e.target.value })
                          }
                          placeholder="Description of solar work (e.g., Module & Structure Installation, AC/DC Wiring)"
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                            Capacity / Qty
                          </label>
                          <input
                            type="number"
                            step="any"
                            min="0"
                            disabled={isLockedReadOnly}
                            value={row.quantity}
                            onChange={e =>
                              handleUpdateLineItem(idx, { quantity: Number(e.target.value) })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                            Unit
                          </label>
                          <select
                            disabled={isLockedReadOnly}
                            value={row.unit}
                            onChange={e => handleUpdateLineItem(idx, { unit: e.target.value })}
                            className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                          >
                            {SOLAR_WORK_UNITS.map(u => (
                              <option key={u} value={u}>
                                {u}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                            Rate (₹)
                          </label>
                          <input
                            type="number"
                            step="any"
                            min="0"
                            disabled={isLockedReadOnly}
                            value={row.rate}
                            onChange={e =>
                              handleUpdateLineItem(idx, { rate: Number(e.target.value) })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white tabular-nums"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 6. Discount, GST Controls (Explicit Admin Confirmation) & Notes */}
              <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-xl p-5 space-y-4 text-xs">
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2.5">
                  6. Discount, GST Configuration &amp; Notes
                </h3>

                {/* Discount */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Discount Type
                    </label>
                    <select
                      disabled={isLockedReadOnly}
                      value={draft.discount_type}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          discount_type: e.target.value as InvoiceDiscountType
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    >
                      <option value="flat">Flat Amount (₹)</option>
                      <option value="percent">Percentage (%)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Discount Value
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      disabled={isLockedReadOnly}
                      value={draft.discount_value}
                      onChange={e =>
                        setDraft({ ...draft, discount_value: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>
                </div>

                {/* GST Explicit Admin Confirmation Block */}
                <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 space-y-3">
                  <label className="flex items-center gap-2.5 font-semibold text-[#0F172A] dark:text-white cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={isLockedReadOnly}
                      checked={draft.gst_applicable}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          gst_applicable: e.target.checked,
                          gst_confirmed_by_admin: e.target.checked ? draft.gst_confirmed_by_admin : false
                        })
                      }
                      className="w-4 h-4 accent-[#15803D]"
                    />
                    <span>Enable GST Calculation on this Invoice</span>
                  </label>

                  {draft.gst_applicable && (
                    <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-700">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            Supply Type (Tax Split)
                          </label>
                          <select
                            disabled={isLockedReadOnly}
                            value={draft.gst_mode}
                            onChange={e =>
                              setDraft({ ...draft, gst_mode: e.target.value as InvoiceGstMode })
                            }
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                          >
                            <option value="intra_state">Intra-State (CGST + SGST)</option>
                            <option value="inter_state">Inter-State (IGST)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                            GST Rate (%)
                          </label>
                          <div className="flex items-center gap-1.5">
                            {STANDARD_GST_RATES.map(r => (
                              <button
                                key={r}
                                type="button"
                                disabled={isLockedReadOnly}
                                onClick={() => setDraft({ ...draft, gst_rate: r })}
                                className={`px-2 py-1.5 rounded text-[11px] font-bold border cursor-pointer ${
                                  draft.gst_rate === r
                                    ? 'bg-[#15803D] text-white border-[#15803D]'
                                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                {r}%
                              </button>
                            ))}
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="0.5"
                              disabled={isLockedReadOnly}
                              value={draft.gst_rate}
                              onChange={e =>
                                setDraft({
                                  ...draft,
                                  gst_rate: Math.max(0, Math.min(100, Number(e.target.value) || 0))
                                })
                              }
                              className="w-16 px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white tabular-nums"
                            />
                          </div>
                        </div>
                      </div>

                      <label className="flex items-start gap-2.5 p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={isLockedReadOnly}
                          checked={draft.gst_confirmed_by_admin}
                          onChange={e =>
                            setDraft({ ...draft, gst_confirmed_by_admin: e.target.checked })
                          }
                          className="w-4 h-4 mt-0.5 accent-[#15803D]"
                        />
                        <span className="text-[11.5px] text-amber-950 dark:text-amber-200">
                          <strong>Administrator GST Confirmation Required:</strong> I confirm{' '}
                          {draft.gst_rate}%{' '}
                          {draft.gst_mode === 'intra_state'
                            ? `(CGST ${draft.gst_rate / 2}% + SGST ${draft.gst_rate / 2}%)`
                            : `(IGST ${draft.gst_rate}%)`}{' '}
                          applies to Taxable Amount ({formatINR(draftCalc.taxable_amount)}). GST is not added until checked.
                        </span>
                      </label>
                    </div>
                  )}
                </div>

                {/* Live Summary Box */}
                <div className="p-3.5 rounded-lg bg-[#0F172A] text-white space-y-1.5">
                  <div className="flex justify-between text-slate-300">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatINR(draftCalc.subtotal)}</span>
                  </div>
                  {draftCalc.discount_amount > 0 && (
                    <div className="flex justify-between text-amber-300">
                      <span>Discount</span>
                      <span className="tabular-nums">- {formatINR(draftCalc.discount_amount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-200 font-semibold">
                    <span>Taxable Amount</span>
                    <span className="tabular-nums">{formatINR(draftCalc.taxable_amount)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <span>
                      Total GST{' '}
                      {draftCalc.gst_applied
                        ? draft.gst_mode === 'intra_state'
                          ? `(CGST ${draftCalc.cgst_rate}% + SGST ${draftCalc.sgst_rate}%)`
                          : `(IGST ${draftCalc.igst_rate}%)`
                        : '(Not Applied)'}
                    </span>
                    <span className="tabular-nums">{formatINR(draftCalc.total_gst_amount)}</span>
                  </div>
                  <div className="pt-2 border-t border-slate-700 flex justify-between text-sm font-extrabold">
                    <span>Grand Total</span>
                    <span className="tabular-nums text-[#86EFAC]">{formatINR(draftCalc.grand_total)}</span>
                  </div>
                  <p className="text-[11px] text-slate-300 pt-1">{draftCalc.amount_in_words}</p>
                </div>

                {/* Notes */}
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Invoice Notes / Scope Remarks
                  </label>
                  <textarea
                    rows={3}
                    disabled={isLockedReadOnly}
                    value={draft.notes}
                    onChange={e => setDraft({ ...draft, notes: e.target.value })}
                    placeholder="Add payment terms, scope notes, or site conditions..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* RIGHT: Live A4 Preview */}
          {editorSubView !== 'form' && (
            <div
              className={`${
                editorSubView === 'split' ? 'xl:col-span-6 xl:sticky xl:top-20' : 'max-w-4xl mx-auto w-full'
              }`}
            >
              <div className="mb-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold">Live A4 Invoice Preview (Flash Solar Corporate Template)</span>
                <span className="tabular-nums font-mono">{formatINR(draftCalc.grand_total)}</span>
              </div>
              <InvoicePreviewSheet invoice={draft} />
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // RENDER: INVOICE DASHBOARD
  // =========================================================================
  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">
            Invoice Management
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Create GST-compliant Tax, Work &amp; Proforma invoices, preview corporate A4 PDFs, and track client payments.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExportButtons
            report={buildInvoiceRegisterReport()}
            onToast={onToast}
            size="sm"
          />
          <button
            type="button"
            onClick={() => {
              setSettingsForm(documentService.getSettings());
              setShowSettingsModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Letterhead &amp; Numbering</span>
          </button>
          <button
            type="button"
            onClick={openCreateNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Invoice</span>
          </button>
        </div>
      </div>

      {/* 6 KPI Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Total Invoices</p>
          <p className="mt-1.5 text-2xl font-bold text-[#0F172A] dark:text-white tabular-nums">
            {kpis.totalInvoices}
          </p>
        </div>
        <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Paid Invoices</p>
          <p className="mt-1.5 text-2xl font-bold text-[#15803D] dark:text-emerald-400 tabular-nums">
            {kpis.paidInvoices}
          </p>
        </div>
        <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Unpaid Invoices</p>
          <p className="mt-1.5 text-2xl font-bold text-red-600 dark:text-red-400 tabular-nums">
            {kpis.unpaidInvoices}
          </p>
        </div>
        <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Partially Paid</p>
          <p className="mt-1.5 text-2xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
            {kpis.partialInvoices}
          </p>
        </div>
        <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Total Invoice Amount</p>
          <p className="mt-1.5 text-lg font-bold text-[#0F172A] dark:text-white tabular-nums truncate">
            {formatINR(kpis.totalAmount)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Pending Payment</p>
          <p className="mt-1.5 text-lg font-bold text-amber-700 dark:text-amber-400 tabular-nums truncate">
            {formatINR(kpis.pendingAmount)}
          </p>
        </div>
      </div>

      {/* Search, Filters & Date Range Bar */}
      <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
        <div className="lg:col-span-2 relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search invoice #, client, project, GSTIN..."
            className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
          />
        </div>
        <select
          value={paymentFilter}
          onChange={e => setPaymentFilter(e.target.value as 'All' | InvoicePaymentStatus)}
          className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
        >
          <option value="All">All Payment Status</option>
          <option value="Paid">Paid</option>
          <option value="Partially Paid">Partially Paid</option>
          <option value="Unpaid">Unpaid</option>
        </select>
        <select
          value={typeFilter}
          onChange={e => setTypeFilter(e.target.value as 'All' | InvoiceType)}
          className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
        >
          <option value="All">All Invoice Types</option>
          <option value="Work Invoice">Work Invoice</option>
          <option value="Tax Invoice">Tax Invoice</option>
          <option value="Proforma Invoice">Proforma Invoice</option>
        </select>
        <input
          type="date"
          value={dateFrom}
          onChange={e => setDateFrom(e.target.value)}
          aria-label="Filter from date"
          className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
        />
        <input
          type="date"
          value={dateTo}
          onChange={e => setDateTo(e.target.value)}
          aria-label="Filter to date"
          className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
        />
      </div>

      {/* Invoices Data Table */}
      <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            {(['All', 'Draft', 'Finalized'] as const).map(st => (
              <button
                key={st}
                type="button"
                onClick={() => setDocStatusFilter(st)}
                className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
                  docStatusFilter === st
                    ? 'bg-[#0F172A] text-white dark:bg-[#E9A923] dark:text-[#0F172A]'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <span className="text-slate-500 tabular-nums">
            Showing {filteredInvoices.length} of {invoices.length} invoices
          </span>
        </div>

        {filteredInvoices.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <FileText className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
              {invoices.length === 0 ? 'No invoices created yet' : 'No invoices match current filters'}
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {invoices.length === 0
                ? 'Create your first Flash Solar Tax, Work, or Proforma Invoice with automatic GST calculation, A4 PDF generation, and payment tracking.'
                : 'Try adjusting your search query, status filter, or date range.'}
            </p>
            {invoices.length === 0 && (
              <button
                type="button"
                onClick={openCreateNew}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create First Invoice</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Invoice #</th>
                  <th className="px-4 py-3">Client &amp; Project</th>
                  <th className="px-4 py-3">Date / Due</th>
                  <th className="px-4 py-3 text-right">Grand Total</th>
                  <th className="px-4 py-3 text-right">Balance Due</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredInvoices.map(inv => (
                  <tr
                    key={inv.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditInvoice(inv)}
                        className="font-mono font-bold text-[#0F172A] dark:text-white hover:text-[#15803D] cursor-pointer"
                      >
                        {inv.invoice_number}
                      </button>
                      <div className="text-[11px] text-slate-500 mt-0.5">{inv.invoice_type}</div>
                    </td>
                    <td className="px-4 py-3 max-w-[260px]">
                      <div className="font-semibold text-[#0F172A] dark:text-white truncate">
                        {inv.client.company_name}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {[inv.project.project_name, inv.project.project_location]
                          .filter(Boolean)
                          .join(' · ') || '—'}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap tabular-nums text-slate-600 dark:text-slate-300">
                      <div>{formatDisplayDate(inv.invoice_date)}</div>
                      <div className="text-[11px] text-slate-400">Due {formatDisplayDate(inv.due_date)}</div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap font-bold text-[#0F172A] dark:text-white tabular-nums">
                      {formatINR(inv.grand_total)}
                      {inv.total_gst_amount > 0 && (
                        <div className="text-[10px] font-normal text-slate-500">
                          incl. GST {formatINR(inv.total_gst_amount)}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap font-semibold tabular-nums">
                      <span
                        className={
                          inv.balance_due <= 0.01
                            ? 'text-[#15803D] dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }
                      >
                        {formatINR(inv.balance_due)}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="text-[11px] font-semibold">
                        <span
                          className={
                            inv.payment_status === 'Paid'
                              ? 'text-[#15803D] dark:text-emerald-400'
                              : inv.payment_status === 'Partially Paid'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-red-600 dark:text-red-400'
                          }
                        >
                          {inv.payment_status}
                        </span>
                        <span className="text-slate-400"> · </span>
                        <span className="text-slate-600 dark:text-slate-300">
                          {inv.document_status}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setPreviewModalInvoice(inv)}
                          title="Preview Invoice"
                          className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditInvoice(inv)}
                          title="Open / Edit Invoice"
                          className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openPaymentModal(inv)}
                          title="Record Payment"
                          className="p-1.5 text-[#15803D] hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded cursor-pointer"
                        >
                          <IndianRupee className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadPdf(inv)}
                          title="Download PDF"
                          className="p-1.5 text-[#328E9F] hover:bg-cyan-50 dark:hover:bg-cyan-950/40 rounded cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePrintPdf(inv)}
                          title="Print Invoice"
                          className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(inv)}
                          title="Duplicate Invoice"
                          className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmInvoice(inv)}
                          title="Delete Invoice"
                          className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Preview Modal */}
      {previewModalInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-100 dark:bg-slate-900 rounded-xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 bg-white dark:bg-[#131B2B] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-white font-mono">
                  {previewModalInvoice.invoice_number}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {previewModalInvoice.client.company_name} · {formatINR(previewModalInvoice.grand_total)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePrintPdf(previewModalInvoice)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadPdf(previewModalInvoice)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#15803D] rounded-lg cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewModalInvoice(null)}
                  className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4 sm:p-6 overflow-y-auto">
              <InvoicePreviewSheet invoice={previewModalInvoice} />
            </div>
          </div>
        </div>
      )}

      {/* Payment Recording Modal */}
      {paymentModalInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                  Record Payment · {paymentModalInvoice.invoice_number}
                </h3>
                <p className="text-xs text-slate-500">{paymentModalInvoice.client.company_name}</p>
              </div>
              <button
                type="button"
                onClick={() => setPaymentModalInvoice(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-2.5 bg-slate-50 dark:bg-slate-900/60 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-[10px] text-slate-500 block">Grand Total</span>
                  <strong className="tabular-nums text-[#0F172A] dark:text-white">
                    {formatINR(paymentModalInvoice.grand_total)}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">Paid So Far</span>
                  <strong className="tabular-nums text-[#15803D]">
                    {formatINR(paymentModalInvoice.amount_paid)}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">Balance Due</span>
                  <strong className="tabular-nums text-amber-700 dark:text-amber-400">
                    {formatINR(paymentModalInvoice.balance_due)}
                  </strong>
                </div>
              </div>

              <form onSubmit={handleRecordPayment} className="space-y-3">
                {payError && (
                  <p className="p-2.5 bg-red-50 text-red-700 border border-red-200 rounded-lg font-medium">
                    {payError}
                  </p>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Payment Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={payDate}
                      onChange={e => setPayDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Amount Received (₹) *
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0.01"
                      required
                      value={payAmount}
                      onChange={e => setPayAmount(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Payment Method
                    </label>
                    <select
                      value={payMethod}
                      onChange={e => setPayMethod(e.target.value as PaymentMethod)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      {PAYMENT_METHODS.map(m => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      UTR / Reference No.
                    </label>
                    <input
                      type="text"
                      value={payRef}
                      onChange={e => setPayRef(e.target.value)}
                      placeholder="NEFT / UPI / Cheque #"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Notes (optional)
                  </label>
                  <input
                    type="text"
                    value={payNotes}
                    onChange={e => setPayNotes(e.target.value)}
                    placeholder="e.g., Milestone 1 clearance"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#15803D] hover:bg-[#166534] text-white font-bold rounded-lg cursor-pointer"
                >
                  Record Payment &amp; Update Balance
                </button>
              </form>

              {/* Recorded Payment History */}
              {paymentModalInvoice.payments.length > 0 && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <p className="font-bold text-slate-700 dark:text-slate-200">
                    Payment History ({paymentModalInvoice.payments.length})
                  </p>
                  <div className="space-y-1.5 max-h-44 overflow-y-auto">
                    {paymentModalInvoice.payments.map(p => (
                      <div
                        key={p.id}
                        className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-bold text-[#15803D] tabular-nums">
                            {formatINR(p.amount)}{' '}
                            <span className="font-normal text-slate-500">· {p.method}</span>
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {formatDisplayDate(p.payment_date)}
                            {p.reference ? ` · Ref: ${p.reference}` : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = documentService.deleteInvoicePayment(
                              paymentModalInvoice.id,
                              p.id,
                              managerName,
                              managerEmail
                            );
                            if (updated) {
                              setPaymentModalInvoice(updated);
                              if (draft && draft.id === updated.id) setDraft(updated);
                              onToast('Payment entry removed and balance recalculated.');
                            }
                          }}
                          className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                          title="Remove payment entry"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Invoice Audit History Modal */}
      {historyModalInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full max-h-[85vh] overflow-y-auto shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                Invoice Audit History · {historyModalInvoice.invoice_number}
              </h3>
              <button
                type="button"
                onClick={() => setHistoryModalInvoice(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-2.5 text-xs">
              {historyModalInvoice.history.map(h => (
                <div
                  key={h.id}
                  className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#0F172A] dark:text-white">{h.action}</span>
                    <span className="text-[10px] text-slate-400 tabular-nums">
                      {new Date(h.timestamp).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">{h.details}</p>
                  <p className="mt-0.5 text-[10px] text-slate-400">By {h.actor_name}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-800 rounded-xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                  Delete Invoice {deleteConfirmInvoice.invoice_number}?
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  This permanently deletes the invoice for{' '}
                  <strong>{deleteConfirmInvoice.client.company_name}</strong> (
                  {formatINR(deleteConfirmInvoice.grand_total)}) from database storage.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmInvoice(null)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  documentService.deleteInvoice(deleteConfirmInvoice.id, managerName, managerEmail);
                  onToast(`Deleted invoice ${deleteConfirmInvoice.invoice_number}.`);
                  setDeleteConfirmInvoice(null);
                }}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Letterhead, Bank & Numbering Settings Modal */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131B2B] border border-slate-200 dark:border-slate-800 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                  Invoice Letterhead, Bank Info &amp; Numbering Settings
                </h3>
                <p className="text-[11px] text-slate-500">
                  Defaults applied automatically to all new invoices.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Invoice Prefix
                  </label>
                  <input
                    type="text"
                    value={settingsForm.numbering.invoice_prefix}
                    onChange={e =>
                      setSettingsForm({
                        ...settingsForm,
                        numbering: { ...settingsForm.numbering, invoice_prefix: e.target.value }
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Financial Year
                  </label>
                  <input
                    type="text"
                    value={settingsForm.numbering.invoice_fy}
                    onChange={e =>
                      setSettingsForm({
                        ...settingsForm,
                        numbering: { ...settingsForm.numbering, invoice_fy: e.target.value }
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Numbering Format ({'{PREFIX}'}, {'{FY}'}, {'{SEQ}'})
                  </label>
                  <input
                    type="text"
                    value={settingsForm.numbering.invoice_format}
                    onChange={e =>
                      setSettingsForm({
                        ...settingsForm,
                        numbering: { ...settingsForm.numbering, invoice_format: e.target.value }
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Next Sequential Number
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={settingsForm.numbering.invoice_next_seq}
                    onChange={e =>
                      setSettingsForm({
                        ...settingsForm,
                        numbering: {
                          ...settingsForm.numbering,
                          invoice_next_seq: Math.max(1, Number(e.target.value) || 1)
                        }
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2 font-bold text-[#0F172A] dark:text-white">
                  Bank / Payment Details (Printed on Invoice PDF)
                </div>
                <input
                  type="text"
                  placeholder="Bank Name"
                  value={settingsForm.company.bank_name || ''}
                  onChange={e =>
                    setSettingsForm({
                      ...settingsForm,
                      company: { ...settingsForm.company, bank_name: e.target.value }
                    })
                  }
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <input
                  type="text"
                  placeholder="Branch Name"
                  value={settingsForm.company.bank_branch || ''}
                  onChange={e =>
                    setSettingsForm({
                      ...settingsForm,
                      company: { ...settingsForm.company, bank_branch: e.target.value }
                    })
                  }
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <input
                  type="text"
                  placeholder="Account Number"
                  value={settingsForm.company.bank_account_number || ''}
                  onChange={e =>
                    setSettingsForm({
                      ...settingsForm,
                      company: { ...settingsForm.company, bank_account_number: e.target.value }
                    })
                  }
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
                <input
                  type="text"
                  placeholder="IFSC Code"
                  value={settingsForm.company.bank_ifsc || ''}
                  onChange={e =>
                    setSettingsForm({
                      ...settingsForm,
                      company: { ...settingsForm.company, bank_ifsc: e.target.value.toUpperCase() }
                    })
                  }
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
                <input
                  type="text"
                  placeholder="UPI ID (optional)"
                  value={settingsForm.company.upi_id || ''}
                  onChange={e =>
                    setSettingsForm({
                      ...settingsForm,
                      company: { ...settingsForm.company, upi_id: e.target.value }
                    })
                  }
                  className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <label className="flex items-center justify-center gap-2 py-2.5 border border-dashed border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingAsset === 'logo' ? 'Uploading...' : 'Default Logo'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={e => handleBrandUpload(e.target.files?.[0], 'logo', 'settings')}
                  />
                </label>
                <label className="flex items-center justify-center gap-2 py-2.5 border border-dashed border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingAsset === 'signature' ? 'Uploading...' : 'Default Signature'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={e => handleBrandUpload(e.target.files?.[0], 'signature', 'settings')}
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowSettingsModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    documentService.saveSettings(settingsForm, managerName, managerEmail);
                    setShowSettingsModal(false);
                    onToast('Invoice letterhead & numbering settings saved.');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Save Settings</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
