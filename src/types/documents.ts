/**
 * Document Generation Suite Types
 * Flash Solar Technology Projects Private Limited (OPC)
 *
 * Strictly separated models for:
 *  - Module 1: Invoice Management (`invoices` collection)
 *  - Module 2: Offer Letter Management (`offerLetters` collection)
 *  - Shared Document Numbering & Company Letterhead Settings (`documentSettings` collection)
 */

export type InvoiceType = 'Tax Invoice' | 'Work Invoice' | 'Proforma Invoice';
export type InvoiceDocumentStatus = 'Draft' | 'Finalized';
export type InvoicePaymentStatus = 'Unpaid' | 'Partially Paid' | 'Paid';
export type InvoiceGstMode = 'intra_state' | 'inter_state';
export type InvoiceDiscountType = 'flat' | 'percent';

export type SolarWorkUnit =
  | 'kWp'
  | 'MWp'
  | 'Watt'
  | 'Nos.'
  | 'Days'
  | 'Lump Sum'
  | 'Sq.m'
  | 'Lot'
  | 'Set';

export type PaymentMethod =
  | 'Bank Transfer (NEFT/RTGS)'
  | 'IMPS'
  | 'UPI'
  | 'Cheque'
  | 'Cash'
  | 'Demand Draft';

export interface CompanyLetterheadProfile {
  company_name: string;
  cin: string;
  gstin: string;
  address: string;
  phone: string;
  email: string;
  website?: string;
  logo_url: string;
  signature_url?: string;
  signatory_name: string;
  signatory_designation: string;
  bank_name?: string;
  bank_account_name?: string;
  bank_account_number?: string;
  bank_ifsc?: string;
  bank_branch?: string;
  upi_id?: string;
}

export interface DocumentNumberingConfig {
  invoice_prefix: string;
  invoice_fy: string;
  invoice_format: string; // e.g. "{PREFIX}/{FY}/{SEQ}"
  invoice_padding: number;
  invoice_next_seq: number;

  offer_prefix: string;
  offer_fy: string;
  offer_format: string; // e.g. "{PREFIX}/{FY}/{SEQ}"
  offer_padding: number;
  offer_next_seq: number;

  employee_id_prefix: string;
  employee_id_next_seq: number;
}

export interface DocumentSuiteSettings {
  id: string; // 'default_settings'
  company: CompanyLetterheadProfile;
  numbering: DocumentNumberingConfig;
  default_invoice_payment_terms: string;
  default_invoice_notes: string;
  updated_at: string;
  updated_by?: string;
}

export interface DocumentHistoryEntry {
  id: string;
  action: string;
  actor_name: string;
  actor_email?: string;
  details: string;
  timestamp: string;
}

// =========================================================================
// MODULE 1: INVOICE MANAGEMENT
// =========================================================================

export interface InvoiceClientInfo {
  company_name: string;
  contact_person: string;
  phone: string;
  email: string;
  billing_address: string;
  gstin: string;
  state: string;
}

export interface InvoiceProjectInfo {
  project_name: string;
  project_location: string;
  project_capacity: string;
  total_modules: string;
  work_description: string;
}

export interface InvoiceLineItem {
  id: string;
  serial_no: number;
  description: string;
  quantity: number;
  unit: SolarWorkUnit | string;
  rate: number;
  amount: number;
}

export interface InvoicePaymentEntry {
  id: string;
  payment_date: string;
  amount: number;
  method: PaymentMethod;
  reference: string;
  notes?: string;
  recorded_by: string;
  recorded_at: string;
}

export interface InvoiceCalculations {
  subtotal: number;
  discount_amount: number;
  taxable_amount: number;
  gst_applied: boolean;
  gst_rate: number;
  cgst_rate: number;
  sgst_rate: number;
  igst_rate: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  total_gst_amount: number;
  grand_total: number;
  amount_paid: number;
  balance_due: number;
  payment_status: InvoicePaymentStatus;
  amount_in_words: string;
}

export interface InvoiceRecord {
  id: string;
  invoice_number: string;
  invoice_date: string;
  due_date: string;
  invoice_type: InvoiceType;
  document_status: InvoiceDocumentStatus;
  payment_status: InvoicePaymentStatus;

  // Company letterhead snapshot (pre-filled from settings, editable per invoice)
  company: CompanyLetterheadProfile;

  // GST controls (never applied without explicit administrator confirmation)
  gst_applicable: boolean;
  gst_confirmed_by_admin: boolean;
  gst_mode: InvoiceGstMode;
  gst_rate: number; // 0, 5, 12, 18, 28, or custom
  place_of_supply: string;
  payment_terms: string;

  // Client & Project
  client: InvoiceClientInfo;
  project: InvoiceProjectInfo;

  // Dynamic Work Items
  items: InvoiceLineItem[];

  // Discount
  discount_type: InvoiceDiscountType;
  discount_value: number;

  // Computed Monetary Totals
  subtotal: number;
  discount_amount: number;
  taxable_amount: number;
  cgst_rate: number;
  sgst_rate: number;
  igst_rate: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  total_gst_amount: number;
  grand_total: number;
  amount_paid: number;
  balance_due: number;
  amount_in_words: string;

  // Notes & Payments
  notes: string;
  payments: InvoicePaymentEntry[];
  history: DocumentHistoryEntry[];

  // Audit & Revision metadata
  revision_number: number;
  duplicated_from_number?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  finalized_at?: string;
}

// =========================================================================
// MODULE 2: OFFER LETTER MANAGEMENT
// =========================================================================

export type OfferLetterStatus = 'Draft' | 'Finalized' | 'Sent' | 'Accepted' | 'Rejected';

export type OfferEmploymentType =
  | 'Full-Time'
  | 'Contract'
  | 'Project-Based'
  | 'Probationary'
  | 'Internship';

export interface OfferEmployeeInfo {
  full_name: string;
  father_name: string;
  email: string;
  phone: string;
  residential_address: string;
  employee_id: string;
  designation: string;
  department: string;
  employment_type: OfferEmploymentType;
  reporting_manager: string;
}

export interface OfferEmploymentTerms {
  issue_date: string;
  joining_date: string;
  work_location: string;
  working_hours: string;
  probation_period: string;
  employment_terms: string;
  notice_period: string;
  leave_policy: string;
}

export interface CustomSalaryComponent {
  id: string;
  label: string;
  amount: number;
  type: 'earning' | 'deduction';
}

export interface OfferSalaryDetails {
  monthly_salary: number; // Gross monthly total
  annual_ctc: number;
  basic_salary: number;
  hra: number;
  other_allowances: number;
  incentives: number;
  deductions: number;
  net_salary: number;
  custom_components: CustomSalaryComponent[];
}

export interface OfferLetterSections {
  subject: string;
  salutation: string;
  opening_paragraph: string;
  position_and_duties: string;
  compensation_clause: string;
  terms_and_conditions: string;
  confidentiality_clause: string;
  acceptance_clause: string;
  closing_remarks: string;
}

export interface OfferLetterRecord {
  id: string;
  offer_number: string;
  status: OfferLetterStatus;

  company: CompanyLetterheadProfile;
  employee: OfferEmployeeInfo;
  employment: OfferEmploymentTerms;
  salary: OfferSalaryDetails;
  sections: OfferLetterSections;

  history: DocumentHistoryEntry[];
  revision_number: number;
  duplicated_from_number?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  finalized_at?: string;
  sent_at?: string;
}
