/**
 * Pure Deterministic Calculation & Formatting Utilities for:
 *  - Invoice GST & Line-Item Calculations (zero GST double-counting)
 *  - Indian Rupee Formatting & Indian Numbering System Words (Crore / Lakh / Thousand)
 *  - Offer Letter Salary Breakdown & Template Placeholder Interpolation
 *  - Sequential Document Numbering
 */

import type {
  CompanyLetterheadProfile,
  CustomSalaryComponent,
  DocumentSuiteSettings,
  InvoiceCalculations,
  InvoiceDiscountType,
  InvoiceGstMode,
  InvoiceLineItem,
  InvoicePaymentEntry,
  InvoicePaymentStatus,
  OfferEmployeeInfo,
  OfferEmploymentTerms,
  OfferLetterSections,
  OfferSalaryDetails
} from '../types/documents';

export const DEFAULT_FLASH_SOLAR_COMPANY: CompanyLetterheadProfile = {
  company_name: 'FLASH SOLAR TECHNOLOGY PROJECTS PRIVATE LIMITED (OPC)',
  cin: 'U35105UP2024OPC212070',
  gstin: '09AAGCF1358P1Z3',
  address: 'C/O Majeedan, Jameer Ahmad, Jagdishpur, Post Najibabad, Bijnor - 246763, Uttar Pradesh, India.',
  phone: '+91 9548833701',
  email: 'alishamsher1975@gmail.com',
  website: 'www.flashsolar.in',
  logo_url: '/logo.png',
  signature_url: '',
  signatory_name: 'Shamsher Ali',
  signatory_designation: 'Director',
  bank_name: '',
  bank_account_name: 'FLASH SOLAR TECHNOLOGY PROJECTS PRIVATE LIMITED (OPC)',
  bank_account_number: '',
  bank_ifsc: '',
  bank_branch: '',
  upi_id: ''
};

export function getCurrentIndianFinancialYear(dateObj: Date = new Date()): string {
  const year = dateObj.getFullYear();
  const month = dateObj.getMonth(); // 0 = Jan, 3 = April
  const startYear = month >= 3 ? year : year - 1;
  const endYearShort = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endYearShort}`;
}

export function createDefaultDocumentSettings(): DocumentSuiteSettings {
  const fy = getCurrentIndianFinancialYear();
  return {
    id: 'default_settings',
    company: { ...DEFAULT_FLASH_SOLAR_COMPANY },
    numbering: {
      invoice_prefix: 'FSTP/INV',
      invoice_fy: fy,
      invoice_format: '{PREFIX}/{FY}/{SEQ}',
      invoice_padding: 3,
      invoice_next_seq: 1,

      offer_prefix: 'FSTP/HR/OL',
      offer_fy: fy,
      offer_format: '{PREFIX}/{FY}/{SEQ}',
      offer_padding: 3,
      offer_next_seq: 1,

      employee_id_prefix: 'FSTP-EMP',
      employee_id_next_seq: 105
    },
    default_invoice_payment_terms: 'Net 15 Days from Invoice Date',
    default_invoice_notes:
      '1. All disputes are subject to Uttar Pradesh jurisdiction.\n2. Please mention the Invoice Number as payment reference during NEFT / RTGS transfer.',
    updated_at: new Date().toISOString()
  };
}

export function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatINR(amount: number, includeSymbol: boolean = true): string {
  const safe = Number.isFinite(amount) ? round2(amount) : 0;
  const formatted = safe.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return includeSymbol ? `₹${formatted}` : formatted;
}

/**
 * ASCII-safe rupee format for jsPDF standard Helvetica fonts (avoids broken Unicode ₹ glyphs).
 */
export function formatPdfINR(amount: number): string {
  return `Rs. ${formatINR(amount, false)}`;
}

export function formatDisplayDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

// =========================================================================
// INDIAN NUMBERING SYSTEM — AMOUNT IN WORDS (Rupees & Paise)
// =========================================================================

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen'
];

const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety'
];

function twoDigitsToWords(n: number): string {
  if (n === 0) return '';
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o > 0 ? `${TENS[t]} ${ONES[o]}` : TENS[t];
}

function threeDigitsToWords(n: number): string {
  if (n === 0) return '';
  const hundreds = Math.floor(n / 100);
  const rem = n % 100;
  const parts: string[] = [];
  if (hundreds > 0) parts.push(`${ONES[hundreds]} Hundred`);
  if (rem > 0) parts.push(twoDigitsToWords(rem));
  return parts.join(' ');
}

function integerToIndianWords(num: number): string {
  if (num === 0) return 'Zero';
  if (num < 0) return `Minus ${integerToIndianWords(Math.abs(num))}`;

  let n = Math.floor(num);
  const parts: string[] = [];

  // Indian scale: Crore (10^7), Lakh (10^5), Thousand (10^3), Hundred (10^2)
  const crores = Math.floor(n / 10_000_000);
  if (crores > 0) {
    parts.push(`${crores >= 100 ? integerToIndianWords(crores) : twoDigitsToWords(crores)} Crore`);
    n %= 10_000_000;
  }

  const lakhs = Math.floor(n / 100_000);
  if (lakhs > 0) {
    parts.push(`${twoDigitsToWords(lakhs)} Lakh`);
    n %= 100_000;
  }

  const thousands = Math.floor(n / 1_000);
  if (thousands > 0) {
    parts.push(`${twoDigitsToWords(thousands)} Thousand`);
    n %= 1_000;
  }

  if (n > 0) {
    parts.push(threeDigitsToWords(n));
  }

  return parts.join(' ').trim();
}

export function amountToIndianWords(amount: number): string {
  const safe = round2(Math.max(0, Number.isFinite(amount) ? amount : 0));
  const rupees = Math.floor(safe);
  const paise = Math.round((safe - rupees) * 100);

  if (rupees === 0 && paise === 0) {
    return 'Rupees Zero Only';
  }

  const rupeeText = rupees > 0 ? `Rupees ${integerToIndianWords(rupees)}` : '';
  const paiseText = paise > 0 ? `${twoDigitsToWords(paise)} Paise` : '';

  if (rupeeText && paiseText) {
    return `${rupeeText} and ${paiseText} Only`;
  }
  if (rupeeText) {
    return `${rupeeText} Only`;
  }
  return `Rupees Zero and ${paiseText} Only`;
}

// =========================================================================
// INVOICE CALCULATION ENGINE (NO DOUBLE-COUNTING GST)
// =========================================================================

export function normalizeLineItems(items: InvoiceLineItem[]): InvoiceLineItem[] {
  return items.map((item, idx) => {
    const qty = Math.max(0, Number.isFinite(Number(item.quantity)) ? Number(item.quantity) : 0);
    const rate = Math.max(0, Number.isFinite(Number(item.rate)) ? Number(item.rate) : 0);
    return {
      ...item,
      serial_no: idx + 1,
      quantity: qty,
      rate,
      amount: round2(qty * rate)
    };
  });
}

export function calculateInvoiceTotals(params: {
  items: InvoiceLineItem[];
  discount_type: InvoiceDiscountType;
  discount_value: number;
  gst_applicable: boolean;
  gst_confirmed_by_admin: boolean;
  gst_mode: InvoiceGstMode;
  gst_rate: number;
  payments: InvoicePaymentEntry[];
}): InvoiceCalculations {
  const normalizedItems = normalizeLineItems(params.items);
  const subtotal = round2(normalizedItems.reduce((sum, row) => sum + row.amount, 0));

  const rawDiscountVal = Math.max(0, Number.isFinite(Number(params.discount_value)) ? Number(params.discount_value) : 0);
  let discount_amount = 0;
  if (params.discount_type === 'percent') {
    const pct = Math.min(100, rawDiscountVal);
    discount_amount = round2((subtotal * pct) / 100);
  } else {
    discount_amount = round2(Math.min(subtotal, rawDiscountVal));
  }

  const taxable_amount = round2(Math.max(0, subtotal - discount_amount));

  // GST is applied ONLY when BOTH gst_applicable AND explicit administrator confirmation are true
  const validRate = Math.max(0, Math.min(100, Number.isFinite(Number(params.gst_rate)) ? Number(params.gst_rate) : 0));
  const gst_applied = Boolean(params.gst_applicable && params.gst_confirmed_by_admin && validRate > 0);

  let cgst_rate = 0;
  let sgst_rate = 0;
  let igst_rate = 0;
  let cgst_amount = 0;
  let sgst_amount = 0;
  let igst_amount = 0;
  let total_gst_amount = 0;

  if (gst_applied) {
    if (params.gst_mode === 'intra_state') {
      cgst_rate = round2(validRate / 2);
      sgst_rate = round2(validRate / 2);
      cgst_amount = round2((taxable_amount * cgst_rate) / 100);
      sgst_amount = round2((taxable_amount * sgst_rate) / 100);
      total_gst_amount = round2(cgst_amount + sgst_amount);
    } else {
      igst_rate = validRate;
      igst_amount = round2((taxable_amount * igst_rate) / 100);
      total_gst_amount = igst_amount;
    }
  }

  const grand_total = round2(taxable_amount + total_gst_amount);

  const amount_paid = round2(
    (Array.isArray(params.payments) ? params.payments : []).reduce(
      (sum, p) => sum + Math.max(0, Number(p.amount) || 0),
      0
    )
  );
  const balance_due = round2(Math.max(0, grand_total - amount_paid));

  let payment_status: InvoicePaymentStatus = 'Unpaid';
  if (grand_total > 0 && amount_paid >= grand_total - 0.01) {
    payment_status = 'Paid';
  } else if (amount_paid > 0) {
    payment_status = 'Partially Paid';
  }

  return {
    subtotal,
    discount_amount,
    taxable_amount,
    gst_applied,
    gst_rate: gst_applied ? validRate : 0,
    cgst_rate,
    sgst_rate,
    igst_rate,
    cgst_amount,
    sgst_amount,
    igst_amount,
    total_gst_amount,
    grand_total,
    amount_paid,
    balance_due,
    payment_status,
    amount_in_words: amountToIndianWords(grand_total)
  };
}

// =========================================================================
// OFFER LETTER SALARY, SANITIZATION, VALIDATION & TEMPLATE ENGINE
// =========================================================================

export const DEFAULT_WORKING_SCHEDULE = 'As per company policy and project requirements.';

/**
 * Strips empty strings, literal 'undefined'/'null', and legacy bracketed placeholders
 * such as "[Specify Probation Period, e.g., 3 Months]" so they never leak into PDFs or previews.
 */
export function sanitizeOfferField(value?: string | null): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  const lower = trimmed.toLowerCase();
  if (lower === 'undefined' || lower === 'null' || lower === 'n/a' || lower === 'na') {
    return '';
  }
  if (/^\[[^\]]+\]$/.test(trimmed)) {
    return '';
  }
  return trimmed;
}

/**
 * Clean INR formatting for Offer Letters (omits .00 for whole rupee values, returns '' for <= 0).
 */
export function formatOfferINR(amount?: number | null): string {
  const safe = Number(amount);
  if (!Number.isFinite(safe) || safe <= 0) return '';
  const rounded = round2(safe);
  const hasPaise = Math.abs(rounded - Math.round(rounded)) > 0.001;
  const formatted = rounded.toLocaleString('en-IN', {
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: hasPaise ? 2 : 0
  });
  return `₹${formatted}`;
}

/**
 * ASCII-safe INR formatting for Offer Letter jsPDF Helvetica output (returns '' for <= 0).
 */
export function formatOfferPdfINR(amount?: number | null): string {
  const safe = Number(amount);
  if (!Number.isFinite(safe) || safe <= 0) return '';
  const rounded = round2(safe);
  const hasPaise = Math.abs(rounded - Math.round(rounded)) > 0.001;
  const formatted = rounded.toLocaleString('en-IN', {
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: hasPaise ? 2 : 0
  });
  return `Rs. ${formatted}`;
}

export function calculateOfferSalary(input: {
  monthly_salary?: number;
  annual_ctc?: number;
  basic_salary?: number;
  hra?: number;
  other_allowances?: number;
  incentives?: number;
  deductions?: number;
  custom_components?: CustomSalaryComponent[];
}): OfferSalaryDetails {
  const basic_salary = round2(Math.max(0, Number(input.basic_salary) || 0));
  const hra = round2(Math.max(0, Number(input.hra) || 0));
  const other_allowances = round2(Math.max(0, Number(input.other_allowances) || 0));
  const incentives = round2(Math.max(0, Number(input.incentives) || 0));
  const deductions = round2(Math.max(0, Number(input.deductions) || 0));

  const custom_components = (input.custom_components || []).map(c => ({
    ...c,
    amount: round2(Math.max(0, Number(c.amount) || 0))
  }));

  const customEarnings = custom_components
    .filter(c => c.type === 'earning')
    .reduce((sum, c) => sum + c.amount, 0);
  const customDeductions = custom_components
    .filter(c => c.type === 'deduction')
    .reduce((sum, c) => sum + c.amount, 0);

  const componentGross = round2(basic_salary + hra + other_allowances + incentives + customEarnings);
  const directMonthly = round2(Math.max(0, Number(input.monthly_salary) || 0));
  const directAnnual = round2(Math.max(0, Number(input.annual_ctc) || 0));

  // Prefer direct monthly_salary when entered; fall back to legacy component sum or annual/12
  let monthly_salary = directMonthly > 0 ? directMonthly : componentGross;
  if (monthly_salary <= 0 && directAnnual > 0) {
    monthly_salary = round2(directAnnual / 12);
  }

  // Prefer explicit annual_ctc if entered; otherwise derive cleanly from monthly * 12
  const annual_ctc = directAnnual > 0 ? directAnnual : round2(monthly_salary * 12);
  const totalDeductions = round2(deductions + customDeductions);
  const net_salary = round2(Math.max(0, monthly_salary - totalDeductions));

  return {
    monthly_salary,
    annual_ctc,
    basic_salary,
    hra,
    other_allowances,
    incentives,
    deductions,
    net_salary,
    custom_components
  };
}

export interface OfferValidationResult {
  valid: boolean;
  missingFields: string[];
  message: string;
}

/**
 * Validates that mandatory employee and offer fields are populated before saving/generating PDF.
 */
export function validateOfferLetterForGeneration(offer: {
  offer_number?: string;
  employee: OfferEmployeeInfo;
  employment: OfferEmploymentTerms;
  salary: OfferSalaryDetails;
}): OfferValidationResult {
  const missingFields: string[] = [];

  if (!sanitizeOfferField(offer.offer_number)) missingFields.push('Offer Reference Number');
  if (!sanitizeOfferField(offer.employment.issue_date)) missingFields.push('Issue Date');
  if (!sanitizeOfferField(offer.employee.full_name)) missingFields.push('Employee Full Name');
  if (!sanitizeOfferField(offer.employee.employee_id)) missingFields.push('Employee ID');
  if (!sanitizeOfferField(offer.employee.designation)) missingFields.push('Designation');
  if (!sanitizeOfferField(offer.employment.joining_date)) missingFields.push('Date of Joining');

  const resolvedSalary = calculateOfferSalary(offer.salary);
  if (resolvedSalary.monthly_salary <= 0 && resolvedSalary.annual_ctc <= 0) {
    missingFields.push('Monthly Salary / Annual CTC');
  }

  return {
    valid: missingFields.length === 0,
    missingFields,
    message:
      missingFields.length > 0
        ? `Please complete required fields before generating the offer letter: ${missingFields.join(', ')}.`
        : ''
  };
}

/**
 * Concise corporate offer letter text defaults aligned with the one-page A4 format.
 */
export function createEditableOfferSections(): OfferLetterSections {
  return {
    subject: 'Employment Offer – {{designation}}',
    salutation: 'Dear {{employee_name}},',
    opening_paragraph:
      'We are pleased to offer you the position of {{designation}} at {{company_name}}. Your employment will be on a {{employment_type}} basis, commencing from {{joining_date}}.',
    position_and_duties: '',
    compensation_clause: '',
    terms_and_conditions:
      'You are expected to perform your responsibilities sincerely and maintain confidentiality regarding company information, client details and project-related records.',
    confidentiality_clause: '',
    acceptance_clause:
      'Please sign below as confirmation of your acceptance of this employment offer.',
    closing_remarks: 'We look forward to welcoming you to our team.'
  };
}

export function interpolateOfferTemplate(
  templateText: string,
  context: {
    company: CompanyLetterheadProfile;
    employee: OfferEmployeeInfo;
    employment: OfferEmploymentTerms;
    salary: OfferSalaryDetails;
    offer_number: string;
    pdfSafeCurrency?: boolean;
  }
): string {
  const money = (val: number) =>
    context.pdfSafeCurrency ? formatOfferPdfINR(val) : formatOfferINR(val);

  const map: Record<string, string> = {
    '{{company_name}}':
      sanitizeOfferField(context.company.company_name) ||
      'Flash Solar Technology Projects Private Limited (OPC)',
    '{{offer_number}}': sanitizeOfferField(context.offer_number),
    '{{issue_date}}': context.employment.issue_date
      ? formatDisplayDate(context.employment.issue_date)
      : '',
    '{{employee_name}}': sanitizeOfferField(context.employee.full_name),
    '{{father_name}}': sanitizeOfferField(context.employee.father_name),
    '{{employee_id}}': sanitizeOfferField(context.employee.employee_id),
    '{{designation}}': sanitizeOfferField(context.employee.designation),
    '{{department}}': sanitizeOfferField(context.employee.department),
    '{{employment_type}}': sanitizeOfferField(context.employee.employment_type) || 'Full-Time',
    '{{reporting_manager}}': sanitizeOfferField(context.employee.reporting_manager),
    '{{joining_date}}': context.employment.joining_date
      ? formatDisplayDate(context.employment.joining_date)
      : '',
    '{{work_location}}': sanitizeOfferField(context.employment.work_location),
    '{{working_hours}}':
      sanitizeOfferField(context.employment.working_hours) || DEFAULT_WORKING_SCHEDULE,
    '{{probation_period}}': sanitizeOfferField(context.employment.probation_period),
    '{{notice_period}}': sanitizeOfferField(context.employment.notice_period),
    '{{leave_policy}}': sanitizeOfferField(context.employment.leave_policy),
    '{{employment_terms}}': sanitizeOfferField(context.employment.employment_terms),
    '{{monthly_salary}}': money(context.salary.monthly_salary),
    '{{annual_ctc}}': money(context.salary.annual_ctc),
    '{{net_salary}}': money(context.salary.net_salary)
  };

  let output = templateText || '';
  for (const [token, replacement] of Object.entries(map)) {
    output = output.split(token).join(replacement);
  }
  return output;
}

// =========================================================================
// DOCUMENT NUMBER FORMATTER
// =========================================================================

export function formatDocumentNumber(
  formatPattern: string,
  prefix: string,
  fy: string,
  seq: number,
  padding: number = 3
): string {
  const safeSeq = Math.max(1, Math.floor(seq || 1));
  const paddedSeq = String(safeSeq).padStart(Math.max(1, Math.min(6, padding)), '0');
  const pattern = (formatPattern || '{PREFIX}/{FY}/{SEQ}').trim();
  return pattern
    .replace(/\{PREFIX\}/gi, (prefix || 'DOC').trim())
    .replace(/\{FY\}/gi, (fy || getCurrentIndianFinancialYear()).trim())
    .replace(/\{SEQ\}/gi, paddedSeq);
}

export const INDIAN_STATES_AND_UTS: string[] = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry'
];

export const SOLAR_WORK_UNITS: string[] = [
  'kWp',
  'MWp',
  'Watt',
  'Nos.',
  'Days',
  'Lump Sum',
  'Sq.m',
  'Lot',
  'Set'
];

export const STANDARD_GST_RATES: number[] = [0, 5, 12, 18, 28];
