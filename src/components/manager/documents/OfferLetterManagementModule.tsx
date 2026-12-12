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
  Send,
  XCircle,
  Settings,
  X,
  Upload,
  History,
  Save,
  Mail,
  ArrowLeft,
  UserPlus,
  RotateCcw,
  ShieldCheck,
  Briefcase
} from 'lucide-react';
import type {
  DocumentSuiteSettings,
  OfferEmploymentType,
  OfferLetterRecord,
  OfferLetterStatus
} from '../../../types/documents';
import type {
  Department,
  Designation,
  EmployeeDetails,
  JobApplication
} from '../../../types';
import {
  calculateOfferSalary,
  createEditableOfferSections,
  DEFAULT_WORKING_SCHEDULE,
  formatDisplayDate,
  formatOfferINR,
  interpolateOfferTemplate,
  sanitizeOfferField,
  validateOfferLetterForGeneration
} from '../../../services/documentMath';
import { db } from '../../../services/db';
import { documentService } from '../../../services/documentService';
import {
  downloadOfferLetterPdf,
  printOfferLetterPdf
} from '../../../services/documentPdfGenerator';
import { OfferLetterPreviewSheet } from './OfferLetterPreviewSheet';
import { ExportButtons } from '../../ui/ExportImportToolbar';
import type { ExportAuthContext, ReportExportOptions } from '../../../services/exportImport';

interface OfferLetterManagementModuleProps {
  managerName: string;
  managerEmail: string;
  managerRole: string;
  employees: EmployeeDetails[];
  applications: JobApplication[];
  departments: Department[];
  designations: Designation[];
  onToast: (msg: string) => void;
}

const OFFER_STATUSES: OfferLetterStatus[] = ['Draft', 'Finalized', 'Sent', 'Accepted', 'Rejected'];

const EMPLOYMENT_TYPES: OfferEmploymentType[] = [
  'Full-Time',
  'Contract',
  'Project-Based',
  'Probationary',
  'Internship'
];

function createBlankOfferLetter(
  settings: DocumentSuiteSettings,
  actorName: string
): OfferLetterRecord {
  const today = new Date().toISOString().slice(0, 10);

  return {
    id: `offer_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    offer_number: documentService.generateNextOfferNumber(),
    status: 'Draft',
    company: { ...settings.company },
    employee: {
      full_name: '',
      father_name: '',
      email: '',
      phone: '',
      residential_address: '',
      employee_id: documentService.generateNextOfferEmployeeId(),
      designation: '',
      department: '',
      employment_type: 'Full-Time',
      reporting_manager: settings.company.signatory_name || 'Shamsher Ali'
    },
    employment: {
      issue_date: today,
      joining_date: '',
      work_location: '',
      working_hours: DEFAULT_WORKING_SCHEDULE,
      probation_period: '',
      employment_terms: '',
      notice_period: '',
      leave_policy: ''
    },
    salary: {
      monthly_salary: 0,
      annual_ctc: 0,
      basic_salary: 0,
      hra: 0,
      other_allowances: 0,
      incentives: 0,
      deductions: 0,
      net_salary: 0,
      custom_components: []
    },
    sections: createEditableOfferSections(),
    history: [],
    revision_number: 1,
    created_by: actorName,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
}

function statusBadgeClass(status: OfferLetterStatus): string {
  switch (status) {
    case 'Accepted':
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
    case 'Sent':
      return 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200 dark:border-sky-800';
    case 'Finalized':
      return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800';
    case 'Rejected':
      return 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800';
    default:
      return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800';
  }
}

export const OfferLetterManagementModule: React.FC<OfferLetterManagementModuleProps> = ({
  managerName,
  managerEmail,
  managerRole,
  employees,
  applications,
  departments,
  designations,
  onToast
}) => {
  const [offers, setOffers] = useState<OfferLetterRecord[]>(() => documentService.getOfferLetters());
  const [settings, setSettings] = useState<DocumentSuiteSettings>(() => documentService.getSettings());

  // View State
  const [viewMode, setViewMode] = useState<'dashboard' | 'editor'>('dashboard');
  const [editorPane, setEditorPane] = useState<'split' | 'form' | 'preview'>('split');
  const [draft, setDraft] = useState<OfferLetterRecord | null>(null);
  const [isExistingRecord, setIsExistingRecord] = useState(false);
  const [showCompanyEditor, setShowCompanyEditor] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [deptFilter, setDeptFilter] = useState<string>('All');

  // Modals
  const [previewOffer, setPreviewOffer] = useState<OfferLetterRecord | null>(null);
  const [emailOffer, setEmailOffer] = useState<OfferLetterRecord | null>(null);
  const [historyOffer, setHistoryOffer] = useState<OfferLetterRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OfferLetterRecord | null>(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settingsDraft, setSettingsDraft] = useState<DocumentSuiteSettings>(() =>
    documentService.getSettings()
  );

  // Busy States
  const [pdfBusyId, setPdfBusyId] = useState<string | null>(null);
  const [uploadingAsset, setUploadingAsset] = useState<'logo' | 'signature' | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const unsubStore = documentService.subscribe(() => {
      setOffers(documentService.getOfferLetters());
      setSettings(documentService.getSettings());
    });
    const unsubCloud = documentService.connectManagerCloudSync();
    return () => {
      unsubStore();
      unsubCloud();
    };
  }, []);

  // Dashboard Metrics
  const metrics = useMemo(() => {
    const total = offers.length;
    const draftCount = offers.filter(o => o.status === 'Draft').length;
    const sentCount = offers.filter(o => o.status === 'Sent').length;
    const acceptedCount = offers.filter(o => o.status === 'Accepted').length;
    const rejectedCount = offers.filter(o => o.status === 'Rejected').length;
    return { total, draftCount, sentCount, acceptedCount, rejectedCount };
  }, [offers]);

  const availableDepartments = useMemo(() => {
    const set = new Set<string>();
    departments.forEach(d => d.name && set.add(d.name));
    offers.forEach(o => o.employee.department && set.add(o.employee.department));
    return Array.from(set).sort();
  }, [departments, offers]);

  const filteredOffers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return offers.filter(o => {
      if (statusFilter !== 'All' && o.status !== statusFilter) return false;
      if (deptFilter !== 'All' && o.employee.department !== deptFilter) return false;
      if (q) {
        const hay = [
          o.offer_number,
          o.employee.full_name,
          o.employee.employee_id,
          o.employee.designation,
          o.employee.department,
          o.employee.email,
          o.employee.phone,
          o.employment.work_location
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [offers, searchQuery, statusFilter, deptFilter]);

  const liveSalary = useMemo(() => {
    if (!draft) return null;
    return calculateOfferSalary({
      monthly_salary: draft.salary.monthly_salary,
      annual_ctc: draft.salary.annual_ctc,
      basic_salary: draft.salary.basic_salary,
      hra: draft.salary.hra,
      other_allowances: draft.salary.other_allowances,
      incentives: draft.salary.incentives,
      deductions: draft.salary.deductions,
      custom_components: draft.salary.custom_components || []
    });
  }, [draft]);

  const duplicateOfferNumber = useMemo(() => {
    if (!draft) return false;
    return documentService.isOfferNumberDuplicate(draft.offer_number, draft.id);
  }, [draft, offers]);

  const exportAuth: ExportAuthContext = {
    role: managerRole,
    actorName: managerName,
    actorEmail: managerEmail
  };

  const buildOfferRegisterReport = (): ReportExportOptions => ({
    filename: 'FlashSolar_OfferLetters_Register',
    title: 'Flash Solar Offer Letter Register',
    subtitle: `Generated on ${formatDisplayDate(new Date().toISOString().slice(0, 10))} · ${filteredOffers.length} offer letters`,
    sheetName: 'OfferLetters',
    auth: exportAuth,
    headers: [
      'Offer Ref No.',
      'Issue Date',
      'Employee ID',
      'Candidate Name',
      'Designation',
      'Department',
      'Employment Type',
      'Joining Date',
      'Monthly Gross (INR)',
      'Annual CTC (INR)',
      'Net Monthly (INR)',
      'Status'
    ],
    rows: filteredOffers.map(o => [
      o.offer_number,
      o.employment.issue_date,
      o.employee.employee_id,
      o.employee.full_name,
      o.employee.designation,
      o.employee.department,
      o.employee.employment_type,
      o.employment.joining_date,
      o.salary.monthly_salary,
      o.salary.annual_ctc,
      o.salary.net_salary,
      o.status
    ])
  });

  // Actions
  const openCreateOffer = () => {
    const freshSettings = documentService.getSettings();
    setDraft(createBlankOfferLetter(freshSettings, managerName));
    setIsExistingRecord(false);
    setFormError(null);
    setShowCompanyEditor(false);
    setEditorPane('split');
    setViewMode('editor');
  };

  const openEditOffer = (record: OfferLetterRecord) => {
    setDraft(JSON.parse(JSON.stringify(record)) as OfferLetterRecord);
    setIsExistingRecord(true);
    setFormError(null);
    setShowCompanyEditor(false);
    setEditorPane('split');
    setViewMode('editor');
  };

  const handleSaveOffer = (targetStatus?: OfferLetterStatus) => {
    if (!draft) return;
    setFormError(null);
    const nextStatus = targetStatus ?? draft.status;
    const payload: OfferLetterRecord = {
      ...draft,
      status: nextStatus,
      salary: liveSalary || draft.salary
    };

    if (nextStatus === 'Finalized' || nextStatus === 'Sent') {
      const check = validateOfferLetterForGeneration(payload);
      if (!check.valid) {
        setFormError(check.message);
        onToast(check.message);
        return;
      }
    }

    const res = documentService.saveOfferLetter(payload, managerName, managerEmail);
    if (!res.ok) {
      setFormError(res.error);
      onToast(`Offer Letter Error: ${res.error}`);
      return;
    }
    setDraft(res.record);
    setIsExistingRecord(true);
    onToast(
      targetStatus === 'Finalized'
        ? `Offer Letter ${res.record.offer_number} finalized.`
        : `Offer Letter ${res.record.offer_number} saved (${res.record.status}).`
    );
  };

  const handleStatusChange = (offerId: string, nextStatus: OfferLetterStatus) => {
    const updated = documentService.updateOfferLetterStatus(
      offerId,
      nextStatus,
      managerName,
      managerEmail
    );
    if (updated) {
      if (draft && draft.id === offerId) setDraft(updated);
      if (previewOffer && previewOffer.id === offerId) setPreviewOffer(updated);
      onToast(`Offer ${updated.offer_number} marked as ${nextStatus}.`);
    }
  };

  const handleDuplicateOffer = (source: OfferLetterRecord) => {
    const copy = documentService.duplicateOfferLetter(source, managerName, managerEmail);
    onToast(`Duplicated as new Draft Offer ${copy.offer_number}.`);
    openEditOffer(copy);
  };

  const handleDeleteOffer = () => {
    if (!deleteTarget) return;
    const ok = documentService.deleteOfferLetter(deleteTarget.id, managerName, managerEmail);
    if (ok) {
      onToast(`Offer Letter ${deleteTarget.offer_number} deleted.`);
      if (draft?.id === deleteTarget.id) {
        setDraft(null);
        setViewMode('dashboard');
      }
    }
    setDeleteTarget(null);
  };

  const handleDownloadPdf = async (record: OfferLetterRecord) => {
    const check = validateOfferLetterForGeneration(record);
    if (!check.valid) {
      setFormError(check.message);
      onToast(check.message);
      return;
    }
    setFormError(null);
    setPdfBusyId(record.id);
    try {
      const file = await downloadOfferLetterPdf(record);
      onToast(`Downloaded PDF: ${file}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      setFormError(msg);
      onToast(`PDF generation failed: ${msg}`);
    } finally {
      setPdfBusyId(null);
    }
  };

  const handlePrintPdf = async (record: OfferLetterRecord) => {
    const check = validateOfferLetterForGeneration(record);
    if (!check.valid) {
      setFormError(check.message);
      onToast(check.message);
      return;
    }
    setFormError(null);
    setPdfBusyId(record.id);
    try {
      await printOfferLetterPdf(record);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      setFormError(msg);
      onToast(`Print failed: ${msg}`);
    } finally {
      setPdfBusyId(null);
    }
  };

  const handleUploadBrandAsset = async (
    file: File,
    kind: 'logo' | 'signature',
    target: 'draft' | 'settings'
  ) => {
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
        setSettingsDraft(prev => ({
          ...prev,
          company: {
            ...prev.company,
            [kind === 'logo' ? 'logo_url' : 'signature_url']: url
          }
        }));
      }
      onToast(`Uploaded company ${kind === 'logo' ? 'logo' : 'signature'} successfully.`);
    } catch (err) {
      onToast(`Asset upload failed: ${err instanceof Error ? err.message : 'Invalid image'}`);
    } finally {
      setUploadingAsset(null);
    }
  };

  const prefillFromEmployee = (empId: string) => {
    if (!draft || !empId) return;
    const emp = employees.find(e => e.id === empId);
    if (!emp) return;
    const empDept = departments.find(d => d.id === emp.department_id)?.name || '';
    const empDesig = designations.find(d => d.id === emp.designation_id)?.title || '';

    // Auto-resolve monthly salary from employee record or linked ERP salary structure
    let resolvedMonthly = Number(emp.current_gross_salary) || 0;
    if (resolvedMonthly <= 0 && emp.salary_structure_id) {
      const struct = db.getSalaryStructures().find(s => s.id === emp.salary_structure_id);
      if (struct) {
        resolvedMonthly =
          (Number(struct.basic_salary) || 0) +
          (Number(struct.hra) || 0) +
          (Number(struct.travel_allowance) || 0) +
          (Number(struct.special_allowance) || 0) +
          (Number(struct.other_allowances) || 0);
      }
    }

    const probationText =
      emp.probation_period_months && emp.probation_period_months > 0
        ? `${emp.probation_period_months} ${emp.probation_period_months === 1 ? 'Month' : 'Months'}`
        : draft.employment.probation_period;

    setDraft({
      ...draft,
      employee: {
        ...draft.employee,
        full_name: emp.full_name || draft.employee.full_name,
        father_name: emp.father_name || draft.employee.father_name,
        email: emp.email || draft.employee.email,
        phone: emp.phone || draft.employee.phone,
        residential_address:
          emp.current_address || emp.permanent_address || draft.employee.residential_address,
        employee_id: emp.employee_id || draft.employee.employee_id,
        designation: empDesig || draft.employee.designation,
        department: empDept || draft.employee.department,
        reporting_manager: emp.reporting_manager || draft.employee.reporting_manager
      },
      employment: {
        ...draft.employment,
        joining_date: emp.joining_date || draft.employment.joining_date,
        work_location: emp.work_location || draft.employment.work_location,
        probation_period: probationText
      },
      salary:
        resolvedMonthly > 0
          ? {
              ...draft.salary,
              monthly_salary: resolvedMonthly,
              annual_ctc: Math.round(resolvedMonthly * 12)
            }
          : draft.salary
    });
    setFormError(null);
    onToast(`Populated employee data for ${emp.full_name} from ERP records.`);
  };

  const prefillFromApplicant = (appId: string) => {
    if (!draft || !appId) return;
    const app = applications.find(a => a.id === appId);
    if (!app) return;
    const expectedMonthly = Number(app.expected_salary) || 0;
    setDraft({
      ...draft,
      employee: {
        ...draft.employee,
        full_name: app.full_name || draft.employee.full_name,
        father_name: app.father_name || draft.employee.father_name,
        email: app.email || draft.employee.email,
        phone: app.phone || draft.employee.phone,
        residential_address:
          app.current_address || app.permanent_address || draft.employee.residential_address,
        designation: app.preferred_position || draft.employee.designation
      },
      employment: {
        ...draft.employment,
        work_location: app.current_address || draft.employment.work_location
      },
      salary:
        expectedMonthly > 0
          ? {
              ...draft.salary,
              monthly_salary: expectedMonthly,
              annual_ctc: Math.round(expectedMonthly * 12)
            }
          : draft.salary
    });
    setFormError(null);
    onToast(`Populated applicant data for ${app.full_name} from Recruitment records.`);
  };

  const buildEmailReadyPackage = (offer: OfferLetterRecord) => {
    const sal = calculateOfferSalary({
      monthly_salary: offer.salary.monthly_salary,
      annual_ctc: offer.salary.annual_ctc,
      basic_salary: offer.salary.basic_salary,
      hra: offer.salary.hra,
      other_allowances: offer.salary.other_allowances,
      incentives: offer.salary.incentives,
      deductions: offer.salary.deductions,
      custom_components: offer.salary.custom_components || []
    });
    const subject = interpolateOfferTemplate(
      `Employment Offer (${offer.offer_number}) – {{designation}} | {{company_name}}`,
      {
        company: offer.company,
        employee: offer.employee,
        employment: offer.employment,
        salary: sal,
        offer_number: offer.offer_number
      }
    );
    const monthlyText = formatOfferINR(sal.monthly_salary);
    const annualText = formatOfferINR(sal.annual_ctc);
    const highlightLines = [
      offer.employee.employee_id ? `- Employee ID: ${offer.employee.employee_id}` : '',
      offer.employment.joining_date
        ? `- Date of Joining: ${formatDisplayDate(offer.employment.joining_date)}`
        : '',
      offer.employment.work_location ? `- Work Location: ${offer.employment.work_location}` : '',
      monthlyText
        ? `- Monthly Salary: ${monthlyText}${annualText ? ` (Annual CTC: ${annualText})` : ''}`
        : ''
    ].filter(Boolean);

    const body = [
      `Dear ${sanitizeOfferField(offer.employee.full_name) || 'Candidate'},`,
      '',
      `We are pleased to share your official Employment Offer Letter (Ref: ${offer.offer_number}) for the position of ${sanitizeOfferField(offer.employee.designation) || 'the offered role'} at ${offer.company.company_name}.`,
      ...(highlightLines.length > 0 ? ['', 'Key Offer Details:', ...highlightLines] : []),
      '',
      'Please find the official one-page PDF Offer Letter attached with this email. Kindly review and return a signed copy to confirm your acceptance.',
      '',
      'Regards,',
      `${offer.company.signatory_name || managerName}`,
      `${offer.company.signatory_designation || 'Director'}`,
      `${offer.company.company_name}`,
      `${offer.company.phone}${offer.company.email ? ` | ${offer.company.email}` : ''}`
    ].join('\n');
    return { to: offer.employee.email, subject, body };
  };

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onToast(`${label} copied to clipboard.`);
    } catch {
      onToast(`Unable to access clipboard automatically — please select and copy manually.`);
    }
  };

  const employeeHistoryList = useMemo(() => {
    if (!historyOffer) return [];
    const key =
      historyOffer.employee.employee_id ||
      historyOffer.employee.email ||
      historyOffer.employee.full_name;
    return documentService.getOfferLettersForEmployee(key);
  }, [historyOffer, offers]);

  // =========================================================================
  // RENDER: EDITOR VIEW
  // =========================================================================
  if (viewMode === 'editor' && draft && liveSalary) {
    const liveOfferForPreview: OfferLetterRecord = {
      ...draft,
      salary: liveSalary
    };

    return (
      <div className="space-y-5">
        {/* Sticky Action Bar */}
        <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setViewMode('dashboard')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border border-neutral-200 dark:border-slate-700 text-neutral-700 dark:text-slate-200 hover:bg-neutral-50 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Offers
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-outfit font-bold text-base text-[#0F172A] dark:text-slate-50 truncate">
                  {isExistingRecord ? `Edit Offer Letter · ${draft.offer_number}` : 'Create New Offer Letter'}
                </h2>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded border ${statusBadgeClass(
                    draft.status
                  )}`}
                >
                  {draft.status}
                </span>
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-slate-400">
                Confidential Manager Portal HR Document · Strictly isolated from public website
              </p>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-neutral-200 dark:border-slate-700 p-0.5 bg-neutral-50 dark:bg-slate-900">
              {(['form', 'split', 'preview'] as const).map(mode => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setEditorPane(mode)}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-md capitalize transition-colors ${
                    editorPane === mode
                      ? 'bg-[#0F172A] text-white dark:bg-[#15803D]'
                      : 'text-neutral-600 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  {mode === 'split' ? 'Split' : mode === 'form' ? 'Form' : 'A4 Preview'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => handleSaveOffer('Draft')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-neutral-800 dark:text-slate-100 hover:bg-neutral-50 dark:hover:bg-slate-700"
            >
              <Save className="w-3.5 h-3.5" />
              Save Draft
            </button>

            <button
              type="button"
              onClick={() => handleSaveOffer('Finalized')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-[#15803D] hover:bg-[#166534] text-white shadow-xs"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Finalize Offer
            </button>

            <button
              type="button"
              disabled={pdfBusyId === draft.id}
              onClick={() => handleDownloadPdf(liveOfferForPreview)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-[#0F172A] hover:bg-slate-800 text-white"
            >
              <Download className="w-3.5 h-3.5" />
              {pdfBusyId === draft.id ? 'Generating...' : 'PDF'}
            </button>

            <button
              type="button"
              onClick={() => handlePrintPdf(liveOfferForPreview)}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-bold border border-neutral-300 dark:border-slate-700 text-neutral-700 dark:text-slate-200 hover:bg-neutral-50 dark:hover:bg-slate-800"
              title="Print Offer Letter"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setEmailOffer(liveOfferForPreview)}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-bold border border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 hover:bg-sky-100"
              title="Email-Ready Offer Package"
            >
              <Mail className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Email-Ready</span>
            </button>

            {isExistingRecord && (
              <button
                type="button"
                onClick={() => handleDuplicateOffer(liveOfferForPreview)}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-bold border border-neutral-300 dark:border-slate-700 text-neutral-700 dark:text-slate-200 hover:bg-neutral-50 dark:hover:bg-slate-800"
                title="Duplicate Offer Letter"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {formError && (
          <div className="p-3.5 rounded-xl border border-rose-300 bg-rose-50 dark:bg-rose-950/40 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold flex items-center justify-between gap-2">
            <span>{formError}</span>
            <button type="button" onClick={() => setFormError(null)} className="p-1">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Editor Grid */}
        <div
          className={`grid gap-5 items-start ${
            editorPane === 'split' ? 'grid-cols-1 xl:grid-cols-12' : 'grid-cols-1'
          }`}
        >
          {/* LEFT: STRUCTURED FORM */}
          {editorPane !== 'preview' && (
            <div className={`${editorPane === 'split' ? 'xl:col-span-6' : 'max-w-4xl mx-auto w-full'} space-y-5`}>
              {/* Optional Quick-Fill from Existing Staff / Recruitment Applicants */}
              {(employees.length > 0 || applications.length > 0) && (
                <div className="bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-300 shrink-0">
                    <UserPlus className="w-4 h-4" />
                    <span>Optional Quick-Fill:</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1">
                    <select
                      defaultValue=""
                      onChange={e => {
                        prefillFromEmployee(e.target.value);
                        e.target.value = '';
                      }}
                      className="w-full px-3 py-1.5 rounded-lg text-xs border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#0F172A] text-neutral-800 dark:text-slate-100"
                    >
                      <option value="">Load from Existing Employees ({employees.length})</option>
                      {employees.map(emp => {
                        const desigTitle =
                          designations.find(d => d.id === emp.designation_id)?.title || 'Staff';
                        return (
                          <option key={emp.id} value={emp.id}>
                            {emp.full_name} ({emp.employee_id} · {desigTitle})
                          </option>
                        );
                      })}
                    </select>
                    <select
                      defaultValue=""
                      onChange={e => {
                        prefillFromApplicant(e.target.value);
                        e.target.value = '';
                      }}
                      className="w-full px-3 py-1.5 rounded-lg text-xs border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#0F172A] text-neutral-800 dark:text-slate-100"
                    >
                      <option value="">Load from Job Applicants ({applications.length})</option>
                      {applications.map(app => (
                        <option key={app.id} value={app.id}>
                          {app.full_name} ({app.preferred_position})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* 1. Offer Metadata & Status */}
              <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-neutral-100 dark:border-slate-800 pb-3">
                  <h3 className="font-outfit font-bold text-sm text-[#0F172A] dark:text-slate-100">
                    1. Offer Letter Reference &amp; Status
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowCompanyEditor(!showCompanyEditor)}
                    className="text-xs font-bold text-[#15803D] dark:text-emerald-400 hover:underline"
                  >
                    {showCompanyEditor ? 'Hide Company Letterhead' : 'Edit Company Letterhead / Signature'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-neutral-500 dark:text-slate-400 mb-1">
                      Offer Letter No. *
                    </label>
                    <input
                      type="text"
                      value={draft.offer_number}
                      onChange={e => setDraft({ ...draft, offer_number: e.target.value })}
                      className={`w-full px-3 py-2 rounded-lg text-xs font-mono border bg-white dark:bg-slate-900 text-neutral-900 dark:text-slate-100 ${
                        duplicateOfferNumber
                          ? 'border-rose-500 ring-1 ring-rose-500'
                          : 'border-neutral-300 dark:border-slate-700'
                      }`}
                    />
                    {duplicateOfferNumber && (
                      <p className="text-[10px] text-rose-600 font-semibold mt-1">
                        Duplicate offer number detected.
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase text-neutral-500 dark:text-slate-400 mb-1">
                      Issue Date *
                    </label>
                    <input
                      type="date"
                      value={draft.employment.issue_date}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          employment: { ...draft.employment, issue_date: e.target.value }
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-neutral-900 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase text-neutral-500 dark:text-slate-400 mb-1">
                      Offer Status
                    </label>
                    <select
                      value={draft.status}
                      onChange={e =>
                        setDraft({ ...draft, status: e.target.value as OfferLetterStatus })
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs font-semibold border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-neutral-900 dark:text-slate-100"
                    >
                      {OFFER_STATUSES.map(st => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Collapsible Company Letterhead Editor */}
                {showCompanyEditor && (
                  <div className="pt-4 mt-2 border-t border-neutral-200 dark:border-slate-800 space-y-3 bg-neutral-50/70 dark:bg-slate-900/50 p-4 rounded-xl">
                    <p className="text-xs font-bold text-[#0F172A] dark:text-slate-100">
                      Company Letterhead &amp; Authorised Signatory (Pre-filled for Flash Solar)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-neutral-500 mb-1">
                          Company Legal Name
                        </label>
                        <input
                          type="text"
                          value={draft.company.company_name}
                          onChange={e =>
                            setDraft({
                              ...draft,
                              company: { ...draft.company, company_name: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg text-xs border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-500 mb-1">CIN</label>
                        <input
                          type="text"
                          value={draft.company.cin}
                          onChange={e =>
                            setDraft({
                              ...draft,
                              company: { ...draft.company, cin: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg text-xs font-mono border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-500 mb-1">GSTIN</label>
                        <input
                          type="text"
                          value={draft.company.gstin}
                          onChange={e =>
                            setDraft({
                              ...draft,
                              company: { ...draft.company, gstin: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg text-xs font-mono border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-500 mb-1">
                          Signatory Name
                        </label>
                        <input
                          type="text"
                          value={draft.company.signatory_name}
                          onChange={e =>
                            setDraft({
                              ...draft,
                              company: { ...draft.company, signatory_name: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg text-xs border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-500 mb-1">
                          Signatory Designation
                        </label>
                        <input
                          type="text"
                          value={draft.company.signatory_designation}
                          onChange={e =>
                            setDraft({
                              ...draft,
                              company: { ...draft.company, signatory_designation: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg text-xs border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-500 mb-1">
                          Company Phone
                        </label>
                        <input
                          type="text"
                          value={draft.company.phone}
                          onChange={e =>
                            setDraft({
                              ...draft,
                              company: { ...draft.company, phone: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg text-xs border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-500 mb-1">
                          Company Email
                        </label>
                        <input
                          type="email"
                          value={draft.company.email}
                          onChange={e =>
                            setDraft({
                              ...draft,
                              company: { ...draft.company, email: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg text-xs border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-neutral-500 mb-1">
                          Registered Address
                        </label>
                        <textarea
                          rows={2}
                          value={draft.company.address}
                          onChange={e =>
                            setDraft({
                              ...draft,
                              company: { ...draft.company, address: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg text-xs border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>

                      {/* Logo & Signature Uploaders */}
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-500 mb-1">
                          Company Logo
                        </label>
                        <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold cursor-pointer hover:border-[#15803D]">
                          <Upload className="w-3.5 h-3.5 text-[#15803D]" />
                          <span>{uploadingAsset === 'logo' ? 'Uploading...' : 'Upload Logo'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={e => {
                              const file = e.target.files?.[0];
                              if (file) handleUploadBrandAsset(file, 'logo', 'draft');
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-500 mb-1">
                          Authorised Signature
                        </label>
                        <div className="flex items-center gap-2">
                          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold cursor-pointer hover:border-[#15803D]">
                            <Upload className="w-3.5 h-3.5 text-[#15803D]" />
                            <span>
                              {uploadingAsset === 'signature' ? 'Uploading...' : 'Upload Signature'}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={e => {
                                const file = e.target.files?.[0];
                                if (file) handleUploadBrandAsset(file, 'signature', 'draft');
                                e.target.value = '';
                              }}
                            />
                          </label>
                          {draft.company.signature_url && (
                            <button
                              type="button"
                              onClick={() =>
                                setDraft({
                                  ...draft,
                                  company: { ...draft.company, signature_url: '' }
                                })
                              }
                              className="text-[11px] font-semibold text-rose-600 hover:underline"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Employee Details */}
              <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <h3 className="font-outfit font-bold text-sm text-[#0F172A] dark:text-slate-100 border-b border-neutral-100 dark:border-slate-800 pb-3">
                  2. Candidate &amp; Role Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                      Employee Full Name *
                    </label>
                    <input
                      type="text"
                      placeholder="Full legal name"
                      value={draft.employee.full_name}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          employee: { ...draft.employee, full_name: e.target.value }
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                      Employee ID *
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={draft.employee.employee_id}
                        onChange={e =>
                          setDraft({
                            ...draft,
                            employee: { ...draft.employee, employee_id: e.target.value }
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg text-xs font-mono border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            employee: {
                              ...draft.employee,
                              employee_id: documentService.generateNextOfferEmployeeId()
                            }
                          })
                        }
                        title="Generate next Employee ID"
                        className="px-2.5 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 text-neutral-600 dark:text-slate-300 hover:bg-neutral-50 dark:hover:bg-slate-800"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                      Designation *
                    </label>
                    <input
                      type="text"
                      list="offer-designations-list"
                      placeholder="e.g., Solar Site Engineer"
                      value={draft.employee.designation}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          employee: { ...draft.employee, designation: e.target.value }
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    <datalist id="offer-designations-list">
                      {designations.map(d => (
                        <option key={d.id} value={d.title} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                      Department
                    </label>
                    <input
                      type="text"
                      list="offer-departments-list"
                      placeholder="e.g., Solar EPC Execution"
                      value={draft.employee.department}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          employee: { ...draft.employee, department: e.target.value }
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    <datalist id="offer-departments-list">
                      {departments.map(d => (
                        <option key={d.id} value={d.name} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                      Employment Type
                    </label>
                    <select
                      value={draft.employee.employment_type}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          employee: {
                            ...draft.employee,
                            employment_type: e.target.value as OfferEmploymentType
                          }
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      {EMPLOYMENT_TYPES.map(t => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                      Email Address (For Delivery)
                    </label>
                    <input
                      type="email"
                      placeholder="candidate@example.com"
                      value={draft.employee.email}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          employee: { ...draft.employee, email: e.target.value }
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                      Residential Address
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Street, locality, city, state, PIN code"
                      value={draft.employee.residential_address}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          employee: { ...draft.employee, residential_address: e.target.value }
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Employment Details, Compensation & Terms */}
              <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <h3 className="font-outfit font-bold text-sm text-[#0F172A] dark:text-slate-100 border-b border-neutral-100 dark:border-slate-800 pb-3">
                  3. Joining, Compensation &amp; Employment Terms
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                      Date of Joining *
                    </label>
                    <input
                      type="date"
                      value={draft.employment.joining_date}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          employment: { ...draft.employment, joining_date: e.target.value }
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                      Work Location
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., Bijnor HQ / Assigned Solar Project Site"
                      value={draft.employment.work_location}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          employment: { ...draft.employment, work_location: e.target.value }
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                      Monthly Salary (₹) *
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="500"
                      placeholder="e.g., 45000"
                      value={draft.salary.monthly_salary || ''}
                      onChange={e => {
                        const monthly = Math.max(0, Number(e.target.value) || 0);
                        setDraft({
                          ...draft,
                          salary: {
                            ...draft.salary,
                            monthly_salary: monthly,
                            annual_ctc: Math.round(monthly * 12)
                          }
                        });
                      }}
                      className="w-full px-3 py-2 rounded-lg text-xs font-mono tabular-nums border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                      Annual CTC (₹) *
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="1000"
                      placeholder="Auto-calculated (Monthly × 12)"
                      value={draft.salary.annual_ctc || ''}
                      onChange={e => {
                        const annual = Math.max(0, Number(e.target.value) || 0);
                        setDraft({
                          ...draft,
                          salary: {
                            ...draft.salary,
                            annual_ctc: annual
                          }
                        });
                      }}
                      className="w-full px-3 py-2 rounded-lg text-xs font-mono tabular-nums border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                      Probation Period
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., 3 Months"
                      value={sanitizeOfferField(draft.employment.probation_period)}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          employment: { ...draft.employment, probation_period: e.target.value }
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                      Notice Period
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., 30 Days"
                      value={sanitizeOfferField(draft.employment.notice_period)}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          employment: { ...draft.employment, notice_period: e.target.value }
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                      Working Schedule
                    </label>
                    <input
                      type="text"
                      placeholder={DEFAULT_WORKING_SCHEDULE}
                      value={draft.employment.working_hours}
                      onChange={e =>
                        setDraft({
                          ...draft,
                          employment: { ...draft.employment, working_hours: e.target.value }
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg text-xs border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* RIGHT: LIVE A4 PREVIEW */}
          {editorPane !== 'form' && (
            <div
              className={`${
                editorPane === 'split' ? 'xl:col-span-6 xl:sticky xl:top-20' : 'w-full'
              }`}
            >
              <div className="bg-slate-100 dark:bg-slate-900/80 border border-neutral-200 dark:border-slate-800 rounded-2xl p-3 sm:p-5 overflow-x-auto">
                <div className="flex items-center justify-between mb-3 px-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Live A4 Offer Letter Preview
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">
                    {draft.offer_number}
                  </span>
                </div>
                <OfferLetterPreviewSheet
                  offer={liveOfferForPreview}
                  compact={editorPane === 'split'}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // RENDER: OFFER LETTER DASHBOARD
  // =========================================================================
  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold uppercase tracking-wider text-[#15803D] dark:text-emerald-400">
              <ShieldCheck className="w-3 h-3" /> Manager-Only Confidential HR Suite
            </span>
          </div>
          <h2 className="font-outfit font-extrabold text-xl text-[#0F172A] dark:text-slate-50">
            Offer Letter Management
          </h2>
          <p className="text-xs text-neutral-600 dark:text-slate-400 max-w-2xl">
            Draft, preview, and issue clean one-page A4 Flash Solar corporate Employment Offer
            Letters connected directly to your ERP employee records, company branding, and audit
            history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setSettingsDraft(documentService.getSettings());
              setShowSettingsModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-neutral-300 dark:border-slate-700 text-neutral-700 dark:text-slate-200 hover:bg-neutral-50 dark:hover:bg-slate-800"
          >
            <Settings className="w-3.5 h-3.5" />
            Numbering &amp; Letterhead
          </button>

          {filteredOffers.length > 0 && (
            <ExportButtons report={buildOfferRegisterReport()} onToast={onToast} size="sm" />
          )}

          <button
            type="button"
            onClick={openCreateOffer}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#15803D] hover:bg-[#166534] text-white shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Create Offer Letter
          </button>
        </div>
      </div>

      {/* 5 KPI Dashboard Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-neutral-500 dark:text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Offers</span>
            <FileText className="w-4 h-4 text-[#0F172A] dark:text-slate-300" />
          </div>
          <div className="font-mono font-extrabold text-2xl text-[#0F172A] dark:text-slate-50">
            {metrics.total}
          </div>
        </div>

        <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-neutral-500 dark:text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Draft Offers</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="font-mono font-extrabold text-2xl text-amber-600 dark:text-amber-400">
            {metrics.draftCount}
          </div>
        </div>

        <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-neutral-500 dark:text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Sent Offers</span>
            <Send className="w-4 h-4 text-sky-500" />
          </div>
          <div className="font-mono font-extrabold text-2xl text-sky-600 dark:text-sky-400">
            {metrics.sentCount}
          </div>
        </div>

        <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-neutral-500 dark:text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Accepted</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-mono font-extrabold text-2xl text-emerald-600 dark:text-emerald-400">
            {metrics.acceptedCount}
          </div>
        </div>

        <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-2xl p-4 col-span-2 md:col-span-1">
          <div className="flex items-center justify-between text-neutral-500 dark:text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Rejected</span>
            <XCircle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="font-mono font-extrabold text-2xl text-rose-600 dark:text-rose-400">
            {metrics.rejectedCount}
          </div>
        </div>
      </div>

      {/* Search & Filters Bar */}
      <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by candidate name, Offer No., Employee ID, role, email..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl text-xs border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-neutral-900 dark:text-slate-100"
          />
        </div>

        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl text-xs font-semibold border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-neutral-800 dark:text-slate-100"
        >
          <option value="All">All Statuses</option>
          {OFFER_STATUSES.map(st => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <select
          value={deptFilter}
          onChange={e => setDeptFilter(e.target.value)}
          className="px-3 py-2 rounded-xl text-xs font-semibold border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-neutral-800 dark:text-slate-100"
        >
          <option value="All">All Departments</option>
          {availableDepartments.map(dep => (
            <option key={dep} value={dep}>
              {dep}
            </option>
          ))}
        </select>

        {(searchQuery || statusFilter !== 'All' || deptFilter !== 'All') && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setStatusFilter('All');
              setDeptFilter('All');
            }}
            className="px-3 py-2 rounded-xl text-xs font-bold text-neutral-600 dark:text-slate-300 hover:bg-neutral-100 dark:hover:bg-slate-800"
          >
            Clear
          </button>
        )}
      </div>

      {/* Offer Letters Register Table */}
      <div className="bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        {filteredOffers.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center mx-auto">
              <Briefcase className="w-6 h-6 text-[#15803D]" />
            </div>
            <h3 className="font-outfit font-bold text-base text-[#0F172A] dark:text-slate-100">
              {offers.length === 0 ? 'No Offer Letters Created Yet' : 'No Matching Offer Letters'}
            </h3>
            <p className="text-xs text-neutral-500 dark:text-slate-400 max-w-md mx-auto">
              {offers.length === 0
                ? 'Start by creating your first official Flash Solar corporate Offer Letter. Zero fake or sample records are pre-loaded.'
                : 'Try adjusting your search query or status/department filters.'}
            </p>
            {offers.length === 0 && (
              <button
                type="button"
                onClick={openCreateOffer}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#15803D] hover:bg-[#166534] text-white"
              >
                <Plus className="w-4 h-4" /> Create First Offer Letter
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-neutral-50 dark:bg-slate-900/70 border-b border-neutral-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-neutral-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-bold">Offer Ref &amp; Date</th>
                  <th className="py-3 px-4 font-bold">Candidate / Employee</th>
                  <th className="py-3 px-4 font-bold">Role &amp; Dept</th>
                  <th className="py-3 px-4 font-bold text-right">Compensation</th>
                  <th className="py-3 px-4 font-bold">Joining Date</th>
                  <th className="py-3 px-4 font-bold">Status</th>
                  <th className="py-3 px-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-slate-800">
                {filteredOffers.map(offer => (
                  <tr
                    key={offer.id}
                    className="hover:bg-neutral-50/70 dark:hover:bg-slate-900/40 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold text-[#0F172A] dark:text-slate-100">
                        {offer.offer_number}
                      </div>
                      <div className="text-[11px] text-neutral-500">
                        Issued {formatDisplayDate(offer.employment.issue_date)}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#0F172A] dark:text-slate-100">
                        {offer.employee.full_name}
                      </div>
                      <div className="text-[11px] text-neutral-500 font-mono">
                        {offer.employee.employee_id}
                        {offer.employee.email ? ` · ${offer.employee.email}` : ''}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-neutral-800 dark:text-slate-200">
                        {offer.employee.designation}
                      </div>
                      <div className="text-[11px] text-neutral-500">
                        {[offer.employee.department, offer.employee.employment_type]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                      <div className="font-bold text-[#0F172A] dark:text-slate-100">
                        {formatOfferINR(offer.salary.monthly_salary)
                          ? `${formatOfferINR(offer.salary.monthly_salary)}/mo`
                          : '—'}
                      </div>
                      <div className="text-[11px] text-neutral-500">
                        {formatOfferINR(offer.salary.annual_ctc)
                          ? `CTC ${formatOfferINR(offer.salary.annual_ctc)}`
                          : ''}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-neutral-700 dark:text-slate-300">
                      {formatDisplayDate(offer.employment.joining_date)}
                    </td>

                    <td className="py-3.5 px-4">
                      <select
                        value={offer.status}
                        onChange={e =>
                          handleStatusChange(offer.id, e.target.value as OfferLetterStatus)
                        }
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border cursor-pointer ${statusBadgeClass(
                          offer.status
                        )}`}
                      >
                        {OFFER_STATUSES.map(st => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setPreviewOffer(offer)}
                          title="Preview A4 Offer Letter"
                          className="p-1.5 rounded-lg text-neutral-600 dark:text-slate-300 hover:bg-neutral-100 dark:hover:bg-slate-800"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditOffer(offer)}
                          title="Edit Offer Letter"
                          className="p-1.5 rounded-lg text-neutral-600 dark:text-slate-300 hover:bg-neutral-100 dark:hover:bg-slate-800"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={pdfBusyId === offer.id}
                          onClick={() => handleDownloadPdf(offer)}
                          title="Download PDF"
                          className="p-1.5 rounded-lg text-[#15803D] dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePrintPdf(offer)}
                          title="Print Offer Letter"
                          className="p-1.5 rounded-lg text-neutral-600 dark:text-slate-300 hover:bg-neutral-100 dark:hover:bg-slate-800"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEmailOffer(offer)}
                          title="Email-Ready Export"
                          className="p-1.5 rounded-lg text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40"
                        >
                          <Mail className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicateOffer(offer)}
                          title="Duplicate Offer Letter"
                          className="p-1.5 rounded-lg text-neutral-600 dark:text-slate-300 hover:bg-neutral-100 dark:hover:bg-slate-800"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setHistoryOffer(offer)}
                          title="Employee Offer History & Audit Log"
                          className="p-1.5 rounded-lg text-neutral-600 dark:text-slate-300 hover:bg-neutral-100 dark:hover:bg-slate-800"
                        >
                          <History className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(offer)}
                          title="Delete Offer Letter"
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="w-4 h-4" />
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

      {/* ================================================================= */}
      {/* MODAL: A4 PREVIEW                                                 */}
      {/* ================================================================= */}
      {previewOffer && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-700 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 border-b border-neutral-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-outfit font-bold text-sm text-[#0F172A] dark:text-slate-50">
                  Offer Letter Preview · {previewOffer.offer_number}
                </h3>
                <p className="text-[11px] text-neutral-500">
                  {previewOffer.employee.full_name} · {previewOffer.employee.designation}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadPdf(previewOffer)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#15803D] hover:bg-[#166534] text-white"
                >
                  <Download className="w-3.5 h-3.5" /> Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => handlePrintPdf(previewOffer)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-neutral-300 dark:border-slate-700"
                >
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = previewOffer;
                    setPreviewOffer(null);
                    openEditOffer(target);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#0F172A] text-white"
                >
                  <Edit2 className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewOffer(null)}
                  className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-5 overflow-y-auto bg-slate-100 dark:bg-slate-900">
              <OfferLetterPreviewSheet offer={previewOffer} />
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL: EMAIL-READY EXPORT PACKAGE                                 */}
      {/* ================================================================= */}
      {emailOffer && (() => {
        const pkg = buildEmailReadyPackage(emailOffer);
        return (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-700 w-full max-w-2xl overflow-hidden shadow-2xl">
              <div className="px-5 py-4 border-b border-neutral-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h3 className="font-outfit font-bold text-base text-[#0F172A] dark:text-slate-50">
                    Email-Ready Offer Package
                  </h3>
                  <p className="text-[11px] text-neutral-500">
                    Download the PDF attachment and copy the ready-to-send email message below.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEmailOffer(null)}
                  className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-3.5 text-xs">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                    Recipient Email
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={pkg.to || '(No candidate email entered)'}
                      className="flex-1 px-3 py-2 rounded-lg border border-neutral-200 dark:border-slate-700 bg-neutral-50 dark:bg-slate-900 font-mono"
                    />
                    {pkg.to && (
                      <button
                        type="button"
                        onClick={() => copyToClipboard(pkg.to, 'Recipient email')}
                        className="px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 font-bold"
                      >
                        Copy
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                    Email Subject
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={pkg.subject}
                      className="flex-1 px-3 py-2 rounded-lg border border-neutral-200 dark:border-slate-700 bg-neutral-50 dark:bg-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => copyToClipboard(pkg.subject, 'Email subject')}
                      className="px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 font-bold"
                    >
                      Copy
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                    Email Body
                  </label>
                  <textarea
                    rows={10}
                    readOnly
                    value={pkg.body}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-slate-700 bg-neutral-50 dark:bg-slate-900 font-sans leading-relaxed"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => handleDownloadPdf(emailOffer)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#15803D] hover:bg-[#166534] text-white"
                  >
                    <Download className="w-3.5 h-3.5" /> Download PDF Attachment
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyToClipboard(pkg.body, 'Email body')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-neutral-300 dark:border-slate-700"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy Email Text
                    </button>
                    {emailOffer.status !== 'Sent' && (
                      <button
                        type="button"
                        onClick={() => {
                          handleStatusChange(emailOffer.id, 'Sent');
                          setEmailOffer(null);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white"
                      >
                        <Send className="w-3.5 h-3.5" /> Mark as Sent
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ================================================================= */}
      {/* MODAL: EMPLOYEE OFFER HISTORY & AUDIT LOG                         */}
      {/* ================================================================= */}
      {historyOffer && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-700 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-neutral-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-outfit font-bold text-base text-[#0F172A] dark:text-slate-50">
                  Offer History · {historyOffer.employee.full_name}
                </h3>
                <p className="text-[11px] text-neutral-500">
                  {historyOffer.offer_number} · Employee ID {historyOffer.employee.employee_id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryOffer(null)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-5 text-xs">
              {/* All Offers for this Employee */}
              <div className="space-y-2">
                <h4 className="font-bold uppercase text-[11px] text-neutral-500 tracking-wider">
                  All Offer Letters for This Candidate / Employee ({employeeHistoryList.length})
                </h4>
                <div className="space-y-2">
                  {employeeHistoryList.map(item => (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl border border-neutral-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <span className="font-mono font-bold text-[#0F172A] dark:text-slate-100">
                          {item.offer_number}
                        </span>
                        <span className="mx-2 text-neutral-400">·</span>
                        <span>{item.employee.designation}</span>
                        <div className="text-[11px] text-neutral-500">
                          Issued {formatDisplayDate(item.employment.issue_date)} · CTC{' '}
                          {formatOfferINR(item.salary.annual_ctc) || '—'}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border ${statusBadgeClass(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Document Audit Log */}
              <div className="space-y-2">
                <h4 className="font-bold uppercase text-[11px] text-neutral-500 tracking-wider">
                  Audit Trail for {historyOffer.offer_number}
                </h4>
                {historyOffer.history.length === 0 ? (
                  <p className="text-neutral-500">No history entries recorded yet.</p>
                ) : (
                  <div className="space-y-2">
                    {historyOffer.history.map(h => (
                      <div
                        key={h.id}
                        className="p-3 rounded-xl bg-neutral-50 dark:bg-slate-900 border border-neutral-200 dark:border-slate-800"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#0F172A] dark:text-slate-100">
                            {h.action}
                          </span>
                          <span className="text-[10px] font-mono text-neutral-500">
                            {new Date(h.timestamp).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <p className="text-neutral-600 dark:text-slate-400 mt-0.5">{h.details}</p>
                        <p className="text-[10px] text-neutral-400 mt-1">By {h.actor_name}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL: OFFER NUMBERING & LETTERHEAD SETTINGS                      */}
      {/* ================================================================= */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-700 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-neutral-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-outfit font-bold text-base text-[#0F172A] dark:text-slate-50">
                  Offer Letter Numbering &amp; Default Letterhead
                </h3>
                <p className="text-[11px] text-neutral-500">
                  Configure sequential Offer Letter IDs, Employee IDs, and default Flash Solar branding.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                    Offer Prefix
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.numbering.offer_prefix}
                    onChange={e =>
                      setSettingsDraft({
                        ...settingsDraft,
                        numbering: { ...settingsDraft.numbering, offer_prefix: e.target.value }
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg font-mono border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                    Financial Year
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.numbering.offer_fy}
                    onChange={e =>
                      setSettingsDraft({
                        ...settingsDraft,
                        numbering: { ...settingsDraft.numbering, offer_fy: e.target.value }
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg font-mono border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                    Next Sequence #
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={settingsDraft.numbering.offer_next_seq}
                    onChange={e =>
                      setSettingsDraft({
                        ...settingsDraft,
                        numbering: {
                          ...settingsDraft.numbering,
                          offer_next_seq: Math.max(1, Number(e.target.value) || 1)
                        }
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg font-mono border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                    Format Pattern
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.numbering.offer_format}
                    onChange={e =>
                      setSettingsDraft({
                        ...settingsDraft,
                        numbering: { ...settingsDraft.numbering, offer_format: e.target.value }
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg font-mono border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                    Employee ID Prefix
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.numbering.employee_id_prefix}
                    onChange={e =>
                      setSettingsDraft({
                        ...settingsDraft,
                        numbering: {
                          ...settingsDraft.numbering,
                          employee_id_prefix: e.target.value
                        }
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg font-mono border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                    Next Emp Sequence
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={settingsDraft.numbering.employee_id_next_seq}
                    onChange={e =>
                      setSettingsDraft({
                        ...settingsDraft,
                        numbering: {
                          ...settingsDraft.numbering,
                          employee_id_next_seq: Math.max(1, Number(e.target.value) || 1)
                        }
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg font-mono border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-neutral-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                    Default Signatory Name
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.company.signatory_name}
                    onChange={e =>
                      setSettingsDraft({
                        ...settingsDraft,
                        company: { ...settingsDraft.company, signatory_name: e.target.value }
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                    Default Signatory Designation
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.company.signatory_designation}
                    onChange={e =>
                      setSettingsDraft({
                        ...settingsDraft,
                        company: {
                          ...settingsDraft.company,
                          signatory_designation: e.target.value
                        }
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                    Default Company Logo
                  </label>
                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-neutral-300 dark:border-slate-700 cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>{uploadingAsset === 'logo' ? 'Uploading...' : 'Upload Logo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={e => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadBrandAsset(file, 'logo', 'settings');
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-neutral-500 mb-1">
                    Default Authorised Signature
                  </label>
                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-neutral-300 dark:border-slate-700 cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>
                      {uploadingAsset === 'signature' ? 'Uploading...' : 'Upload Signature'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={e => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadBrandAsset(file, 'signature', 'settings');
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-neutral-200 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold border border-neutral-300 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const saved = documentService.saveSettings(
                    settingsDraft,
                    managerName,
                    managerEmail
                  );
                  setSettings(saved);
                  setShowSettingsModal(false);
                  onToast('Offer letter numbering & letterhead settings saved.');
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#15803D] hover:bg-[#166534] text-white"
              >
                Save Settings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL: DELETE CONFIRMATION                                        */}
      {/* ================================================================= */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-700 w-full max-w-md p-6 space-y-4 shadow-2xl">
            <h3 className="font-outfit font-bold text-base text-[#0F172A] dark:text-slate-50">
              Delete Offer Letter?
            </h3>
            <p className="text-xs text-neutral-600 dark:text-slate-400">
              Are you sure you want to permanently delete Offer Letter{' '}
              <strong className="font-mono text-neutral-900 dark:text-white">
                {deleteTarget.offer_number}
              </strong>{' '}
              for <strong>{deleteTarget.employee.full_name}</strong>? This action is audited and
              cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold border border-neutral-300 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteOffer}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white"
              >
                Delete Offer Letter
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
